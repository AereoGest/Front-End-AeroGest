import { DescuentoVuelo } from '../Models/DescuentoVuelo';

export type TipoDescuentoAplicado = 'NINGUNO' | 'PROMOCIONAL' | 'PERSONAL';

export interface ResultadoDescuentoUnitario {
  precioOriginal: number;
  precioFinal: number;
  porcentajeAplicado: number | null;
  tipo: TipoDescuentoAplicado;
  descripcion: string | null;
}

export interface ResultadoDescuentoReserva {
  totalSinDescuento: number;
  totalFinal: number;
  tipo: TipoDescuentoAplicado;
  porcentajePersonal: number;
  montoDescuentoPersonal: number;
  porcentajePromocional: number;
  montoDescuentoPromocional: number;
  descripcionPromocional: string | null;
}

/**
 * Selecciona el único descuento más beneficioso para el precio unitario de un vuelo
 * (sin acumular descuento promocional + beneficio de personal).
 */
export function calcularMejorDescuentoUnitario(
  precioOriginal: number | null | undefined,
  promoVigente: DescuentoVuelo | null | undefined,
  esPersonal: boolean,
  tasaPersonal = 0.4
): ResultadoDescuentoUnitario {
  const base = Number(precioOriginal ?? 0);
  if (!Number.isFinite(base) || base <= 0) {
    return {
      precioOriginal: 0,
      precioFinal: 0,
      porcentajeAplicado: null,
      tipo: 'NINGUNO',
      descripcion: null,
    };
  }

  let pctPromo = 0;
  let precioPromo = base;
  if (promoVigente && promoVigente.vigente && promoVigente.porcentaje > 0) {
    pctPromo = promoVigente.porcentaje;
    precioPromo =
      promoVigente.precioConDescuento != null && promoVigente.precioConDescuento > 0
        ? promoVigente.precioConDescuento
        : Math.round(base * (1 - pctPromo / 100) * 100) / 100;
  }

  const tasaEfectiva = esPersonal ? Math.max(0, Math.min(1, tasaPersonal)) : 0;
  const pctPersonal = esPersonal ? Math.round(tasaEfectiva * 10000) / 100 : 0;
  const precioPersonal =
    esPersonal && tasaEfectiva > 0
      ? Math.round(base * (1 - tasaEfectiva) * 100) / 100
      : base;

  if (pctPromo <= 0 && pctPersonal <= 0) {
    return {
      precioOriginal: base,
      precioFinal: base,
      porcentajeAplicado: null,
      tipo: 'NINGUNO',
      descripcion: null,
    };
  }

  if (pctPromo > 0 && (pctPersonal <= 0 || precioPromo <= precioPersonal)) {
    return {
      precioOriginal: base,
      precioFinal: precioPromo,
      porcentajeAplicado: pctPromo,
      tipo: 'PROMOCIONAL',
      descripcion: promoVigente?.descripcion ?? null,
    };
  }

  return {
    precioOriginal: base,
    precioFinal: precioPersonal,
    porcentajeAplicado: pctPersonal,
    tipo: 'PERSONAL',
    descripcion: null,
  };
}

/**
 * Calcula el total final de una reserva eligiendo el único descuento más favorable
 * (descuento promocional del vuelo vs descuento de personal), idéntico a ReservaService.
 */
export function calcularMejorDescuentoReserva(params: {
  precioOriginalUnitario: number;
  cantidadPasajes: number;
  extras: number;
  tasaImpuesto: number;
  tasaServicio: number;
  promoVigente: DescuentoVuelo | null | undefined;
  esPersonal: boolean;
  tasaPersonal: number;
}): ResultadoDescuentoReserva {
  const {
    precioOriginalUnitario,
    cantidadPasajes,
    extras,
    tasaImpuesto,
    tasaServicio,
    promoVigente,
    esPersonal,
    tasaPersonal,
  } = params;

  const calcTotal = (base: number): number => {
    const impuestos = Math.round(base * tasaImpuesto);
    const subtotal = base + extras + impuestos;
    const servicio = Math.round(subtotal * tasaServicio);
    return subtotal + servicio;
  };

  const baseOriginal = precioOriginalUnitario * cantidadPasajes;
  const totalSinDescuento = calcTotal(baseOriginal);

  const tienePromo = !!(promoVigente && promoVigente.vigente && promoVigente.porcentaje > 0);
  const precioUnitarioPromo = tienePromo
    ? promoVigente!.precioConDescuento ??
      Math.round(precioOriginalUnitario * (1 - promoVigente!.porcentaje / 100) * 100) / 100
    : precioOriginalUnitario;
  const totalConPromo = tienePromo ? calcTotal(precioUnitarioPromo * cantidadPasajes) : totalSinDescuento;

  const tasa = esPersonal ? Math.max(0, Math.min(1, tasaPersonal)) : 0;
  const montoPersonal = esPersonal && tasa > 0 ? Math.round(totalSinDescuento * tasa) : 0;
  const totalConPersonal = Math.max(0, totalSinDescuento - montoPersonal);
  const tienePersonal = esPersonal && montoPersonal > 0;

  if (!tienePromo && !tienePersonal) {
    return {
      totalSinDescuento,
      totalFinal: totalSinDescuento,
      tipo: 'NINGUNO',
      porcentajePersonal: 0,
      montoDescuentoPersonal: 0,
      porcentajePromocional: 0,
      montoDescuentoPromocional: 0,
      descripcionPromocional: null,
    };
  }

  if (tienePromo && (!tienePersonal || totalConPromo <= totalConPersonal)) {
    return {
      totalSinDescuento,
      totalFinal: totalConPromo,
      tipo: 'PROMOCIONAL',
      porcentajePersonal: 0,
      montoDescuentoPersonal: 0,
      porcentajePromocional: promoVigente!.porcentaje,
      montoDescuentoPromocional: Math.max(0, totalSinDescuento - totalConPromo),
      descripcionPromocional: promoVigente!.descripcion ?? null,
    };
  }

  return {
    totalSinDescuento,
    totalFinal: totalConPersonal,
    tipo: 'PERSONAL',
    porcentajePersonal: Math.round(tasa * 100),
    montoDescuentoPersonal: montoPersonal,
    porcentajePromocional: 0,
    montoDescuentoPromocional: 0,
    descripcionPromocional: null,
  };
}
