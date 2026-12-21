import { Injectable, computed, signal } from '@angular/core';
import { Observable, catchError, forkJoin, map, of, switchMap, tap } from 'rxjs';
import { CarritoItem, ClaseVuelo } from '../Models/Carrito';
import { CapacidadCargaVuelo, Vuelo } from '../Models/Vuelo';
import { Equipaje, TipoEquipaje } from '../Models/Equipaje';
import { Asistencia } from '../Models/Asistencia';
import { TipoDocumento } from '../Models/Perfil';
import { ReservaRequest } from '../Models/Reserva';
import { PagoRequest, PagoResponse } from '../Models/Pago';
import { CarritoService } from './carritoService';
import { VueloService } from './vuelo';
import { EquipajeService } from './equipajeService';
import { AsistenciaService } from './asistenciaService';
import { ConfigService, Tarifas } from './config';
import { MercadoPagoService } from './mercadoPagoService';
import { ReservaService } from './reservaService';
import { Asiento, AsientoService as AsientoDataService } from './asiento';
import { Auth } from './auth';
import { DescuentoVuelo } from '../Models/DescuentoVuelo';
import { DescuentoVueloService } from './descuento-vuelo-service';
import { calcularMejorDescuentoReserva } from '../utils/descuentos.util';

// Lo que guarda la página de asientos en sessionStorage.
interface AsientoSeleccionado {
  id: string;
  backendId?: number;
  clase: string;
  categoria?: ClaseVuelo;
  precio: number;
}

// Modelo del formulario de un pasajero.
// Signal Forms no admite null en los campos, por eso asistenciaId es string ('' = sin asistencia).
export interface PasajeroFormulario {
  asiento: string;
  claseAsiento: string;
  categoriaAsiento?: ClaseVuelo;
  precioAsiento: number;
  asientoBackendId?: number | null;
  nombre: string;
  apellido: string;
  tipoDocumento: TipoDocumento;
  documento: string;
  fechaNacimiento: string;
  email: string;
  equipajeIds: number[];
  asistenciaId: string;
}

export interface LineaExtra {
  etiqueta: string;
  precio: number;
}

// Problemas del carrito al cargar. El texto de cada caso está en reserva.html.
export type ErrorCarrito = 'carritoVacio' | 'variosVuelos' | 'itemNoEncontrado' | 'vueloNoDisponible';

const CLAVE_ASIENTOS = 'asientos_seleccionados';

const ETIQUETAS_EQUIPAJE: Record<TipoEquipaje, string> = {
  CABINA: 'Cabina',
  BODEGA: 'Bodega',
  MANO: 'De mano',
};

// Orden en que se muestran los equipajes, del más chico al más grande.
const ORDEN_EQUIPAJE: TipoEquipaje[] = ['MANO', 'CABINA', 'BODEGA'];

export function etiquetaEquipaje(equipaje: Equipaje): string {
  return `${ETIQUETAS_EQUIPAJE[equipaje.tipo] ?? equipaje.tipo} (${equipaje.peso} kg)`;
}

// Estado compartido entre /checkoutReserva (pasajeros) y /checkoutReserva/pago (pago).
// Vive mientras dure la sesión de la app: si se recarga la página de pago, se pierde
// y el guard manda de vuelta a /checkoutReserva.
@Injectable({ providedIn: 'root' })
export class CheckoutService {
  readonly item = signal<CarritoItem | null>(null);
  readonly vuelo = signal<Vuelo | null>(null);
  readonly descuentoVuelo = signal<DescuentoVuelo | null>(null);
  readonly capacidadCarga = signal<CapacidadCargaVuelo | null>(null);
  readonly equipajes = signal<Equipaje[]>([]);
  readonly asistencias = signal<Asistencia[]>([]);
  readonly tarifas = signal<Tarifas>({ tasaImpuesto: 0, tasaServicio: 0 });
  readonly publicKey = signal('');
  readonly pasajeros = signal<PasajeroFormulario[]>([]);

  // true cuando el formulario de pasajeros se envió válido. Lo usa el guard de la página de pago.
  readonly pasajerosListos = signal(false);

  // Si la reserva se creó pero el pago falló, se reintenta el pago sobre la misma reserva.
  // Se guardan los datos con los que se creó: si cambian, se crea una nueva con los datos correctos.
  private reservaPendiente: { id: number; datos: string } | null = null;

  // SCRUM-114 + Auditoría Req 12: calcula el mejor descuento único (promocional del vuelo vs personal interno, sin acumular).
  readonly aplicaDescuentoPersonal = computed(
    () => this.auth.esAdmin() || this.auth.esEmpleado()
  );

  readonly tasaDescuentoPersonal = computed(() =>
    this.aplicaDescuentoPersonal() ? (this.tarifas().tasaDescuentoPersonal ?? 0.4) : 0
  );

  readonly resultadoDescuento = computed(() =>
    calcularMejorDescuentoReserva({
      precioOriginalUnitario: this.vuelo()?.precioVuelo ?? 0,
      cantidadPasajes: this.pasajeros().length,
      extras: this.totalExtras(),
      tasaImpuesto: this.tarifas().tasaImpuesto,
      tasaServicio: this.tarifas().tasaServicio,
      promoVigente: this.descuentoVuelo(),
      esPersonal: this.aplicaDescuentoPersonal(),
      tasaPersonal: this.tasaDescuentoPersonal(),
    })
  );

  readonly tipoDescuentoAplicado = computed(() => this.resultadoDescuento().tipo);

  readonly precioUnitarioVuelo = computed(() => {
    const base = this.vuelo()?.precioVuelo ?? 0;
    if (this.resultadoDescuento().tipo === 'PROMOCIONAL' && this.descuentoVuelo()?.precioConDescuento != null) {
      return this.descuentoVuelo()!.precioConDescuento;
    }
    return base;
  });

  readonly tarifaBase = computed(
    () => Math.round(this.precioUnitarioVuelo() * this.pasajeros().length)
  );

  readonly tarifaBaseOriginal = computed(
    () => Math.round((this.vuelo()?.precioVuelo ?? 0) * this.pasajeros().length)
  );

  readonly lineasExtras = computed(() => {
    const lineas: LineaExtra[] = [];

    this.pasajeros().forEach((pasajero, indice) => {
      this.equipajes()
        .filter((equipaje) => pasajero.equipajeIds.includes(equipaje.id))
        .forEach((equipaje) =>
          lineas.push({
            etiqueta: `Pasajero ${indice + 1} · ${etiquetaEquipaje(equipaje)}`,
            precio: equipaje.precio,
          })
        );

      const asistencia = this.asistencias().find(
        (opcion) => String(opcion.id) === pasajero.asistenciaId
      );
      if (asistencia) {
        lineas.push({
          etiqueta: `Pasajero ${indice + 1} · ${asistencia.nombrePlan}`,
          precio: asistencia.precio,
        });
      }
    });

    return lineas;
  });

  readonly totalAsientos = computed(() =>
    this.pasajeros().reduce((suma, p) => suma + (p.precioAsiento ?? 0), 0)
  );

  readonly totalExtras = computed(() =>
    this.totalAsientos() + this.lineasExtras().reduce((suma, linea) => suma + linea.precio, 0)
  );

  // Mismo cálculo que ReservaService.calcularTotal del backend, para mostrar lo mismo que se va a cobrar.
  readonly impuestos = computed(() =>
    Math.round(this.tarifaBase() * this.tarifas().tasaImpuesto)
  );

  readonly servicio = computed(() =>
    Math.round(
      (this.tarifaBase() + this.totalExtras() + this.impuestos()) * this.tarifas().tasaServicio
    )
  );

  readonly subtotalAntesDescuento = computed(
    () => this.resultadoDescuento().totalSinDescuento
  );

  readonly descuentoPersonal = computed(() =>
    this.resultadoDescuento().montoDescuentoPersonal
  );

  readonly porcentajeDescuentoPersonal = computed(() =>
    this.resultadoDescuento().porcentajePersonal
  );

  readonly descuentoPromocional = computed(() =>
    this.resultadoDescuento().montoDescuentoPromocional
  );

  readonly porcentajeDescuentoPromocional = computed(() =>
    this.resultadoDescuento().porcentajePromocional
  );

  readonly total = computed(() => this.resultadoDescuento().totalFinal);

  readonly asientosTexto = computed(() => {
    const asientos = this.pasajeros()
      .map((pasajero) => pasajero.asiento)
      .filter((asiento) => asiento);
    return asientos.length ? asientos.join(', ') : '—';
  });

  readonly pesoEquipajeSeleccionado = computed(() => {
    const catalogo = this.equipajes();
    let total = 0;
    for (const p of this.pasajeros()) {
      for (const eq of catalogo) {
        if (p.equipajeIds.includes(eq.id) && eq.peso > 0) {
          total += eq.peso;
        }
      }
    }
    return Math.round(total * 100) / 100;
  });

  readonly pesoRestanteCarga = computed(() => {
    const cap = this.capacidadCarga();
    if (!cap) return null;
    return Math.max(0, Math.round((cap.pesoDisponibleKg - this.pesoEquipajeSeleccionado()) * 100) / 100);
  });

  readonly excedeCapacidadCarga = computed(() => {
    const cap = this.capacidadCarga();
    if (!cap) return false;
    return this.pesoEquipajeSeleccionado() > cap.pesoDisponibleKg + 1e-6;
  });

  puedeAgregarEquipaje(equipaje: Equipaje, yaSeleccionado: boolean): boolean {
    if (yaSeleccionado) return true;
    const cap = this.capacidadCarga();
    if (!cap) return true;
    return this.pesoEquipajeSeleccionado() + equipaje.peso <= cap.pesoDisponibleKg + 1e-6;
  }

  constructor(
    private carritoService: CarritoService,
    private vueloService: VueloService,
    private equipajeService: EquipajeService,
    private asistenciaService: AsistenciaService,
    private configService: ConfigService,
    private mercadoPagoService: MercadoPagoService,
    private reservaService: ReservaService,
    private asientoDataService: AsientoDataService,
    private auth: Auth,
    private descuentoVueloService: DescuentoVueloService
  ) {}

  // Carga el carrito y todo lo que hace falta para la reserva.
  // Si el carrito no cambió (por ejemplo, al volver desde la página de pago), mantiene lo que ya se cargó de los pasajeros.
  // itemId: ítem del carrito que se está reservando. Sin itemId solo se puede seguir si hay un único vuelo.
  cargar(itemId?: number | null): Observable<ErrorCarrito | null> {
    return forkJoin({
      carrito: this.carritoService.obtenerMiCarrito(),
      equipajes: this.equipajeService.obtenerTodos(),
      asistencias: this.asistenciaService.obtenerTodas(),
      tarifas: this.configService.obtenerTarifas(),
      publicKey: this.mercadoPagoService.obtenerPublicKey(),
    }).pipe(
      switchMap((datos) => {
        this.equipajes.set(
          (datos.equipajes ?? []).sort(
            (a, b) => ORDEN_EQUIPAJE.indexOf(a.tipo) - ORDEN_EQUIPAJE.indexOf(b.tipo)
          )
        );
        this.asistencias.set(datos.asistencias ?? []);
        this.tarifas.set(datos.tarifas);
        this.publicKey.set(datos.publicKey);

        // El backend arma una reserva por vuelo y, al aprobarse el pago, quita del carrito solo ese vuelo.
        // Con varios vuelos en el carrito, cada uno se reserva por separado indicando su ítem.
        const items = datos.carrito.items ?? [];
        if (items.length === 0) {
          return of<ErrorCarrito>('carritoVacio');
        }

        let item = itemId != null ? items.find((i) => i.id === itemId) : undefined;
        if (!item) {
          if (itemId != null) {
            return of<ErrorCarrito>('itemNoEncontrado');
          }
          if (items.length > 1) {
            return of<ErrorCarrito>('variosVuelos');
          }
          item = items[0];
        }
        const anterior = this.item();
        const mismoCarrito =
          anterior?.id === item.id && anterior?.vueloId === item.vueloId &&
          anterior?.cantidad === item.cantidad &&
          anterior?.claseVuelo === item.claseVuelo;

        this.item.set(item);

        return this.vueloService.obtenerPorId(item.vueloId).pipe(
          switchMap((vuelo) => {
            if (item.disponible === false || (vuelo.estado !== 'PROGRAMADO' && vuelo.estado !== 'REPROGRAMADO')) {
              return of<ErrorCarrito>('vueloNoDisponible');
            }
            this.vuelo.set(vuelo);
            return forkJoin({
              asientosVuelo: this.asientoDataService.obtenerPorVuelo(item.vueloId).pipe(
                catchError(() => of([] as Asiento[]))
              ),
              capacidadCarga: this.vueloService.obtenerCapacidadCarga(item.vueloId).pipe(
                catchError(() => of(null))
              ),
              descuentoVuelo: this.descuentoVueloService.obtenerVigentePorVuelo(item.vueloId).pipe(
                catchError(() => of(null))
              ),
            }).pipe(
              tap(({ asientosVuelo, capacidadCarga, descuentoVuelo }) => {
                this.capacidadCarga.set(capacidadCarga);
                this.descuentoVuelo.set(descuentoVuelo);
                if (!mismoCarrito) {
                  this.pasajeros.set(this.crearPasajeros(item.cantidad, item.vueloId, asientosVuelo));
                  this.reservaPendiente = null;
                } else {
                  this.actualizarAsientosBackend(item.vueloId, asientosVuelo);
                }
              }),
              map(() => null)
            );
          })
        );
      })
    );
  }

  // Crea la reserva (o reusa la pendiente) y la paga con el token de la tarjeta.
  pagar(pago: PagoRequest): Observable<PagoResponse> {
    return this.obtenerReservaPendiente().pipe(
      switchMap((reservaId) => this.reservaService.pagarMiReserva(reservaId, pago)),
      tap((respuesta) => {
        if (respuesta.status === 'approved') {
          sessionStorage.removeItem(CLAVE_ASIENTOS);
          sessionStorage.removeItem('asientos_vuelo_id');
          this.reservaPendiente = null;
          this.pasajerosListos.set(false);
        } else if (respuesta.status === 'rejected') {
          // El backend cancela la reserva rechazada: el próximo intento crea una nueva.
          this.reservaPendiente = null;
        }
        // in_process / pending: la reserva queda PROCESANDO hasta que Mercado Pago confirme el pago.
      })
    );
  }

  private obtenerReservaPendiente(): Observable<number> {
    const datos = JSON.stringify(this.pasajeros());

    if (this.reservaPendiente?.datos === datos) {
      return of(this.reservaPendiente.id);
    }

    return this.reservaService.crearMiReserva(this.armarReserva()).pipe(
      map((reserva) => {
        this.reservaPendiente = { id: reserva.id, datos };
        return reserva.id;
      })
    );
  }

  private crearPasajeros(cantidad: number, vueloId: number, asientosVuelo: Asiento[] = []): PasajeroFormulario[] {
    const asientos = this.leerAsientosSeleccionados(vueloId);

    return Array.from({ length: cantidad }, (_, indice) => {
      const seleccionado = asientos[indice];
      const backend = this.buscarAsientoBackend(seleccionado, asientosVuelo);
      const codigo = backend?.codigo ?? seleccionado?.id ?? '';

      return {
        asiento: codigo,
        claseAsiento: seleccionado?.clase ?? '',
        categoriaAsiento: backend?.categoria ?? seleccionado?.categoria,
        precioAsiento: backend ? Number(backend.precioExtra ?? 0) : (seleccionado?.precio ?? 0),
        asientoBackendId: backend?.id ?? seleccionado?.backendId ?? null,
        nombre: '',
        apellido: '',
        tipoDocumento: 'DNI',
        documento: '',
        fechaNacimiento: '',
        email: '',
        equipajeIds: [],
        asistenciaId: '',
      };
    });
  }

  private actualizarAsientosBackend(vueloId: number, asientosVuelo: Asiento[]): void {
    const seleccionados = this.leerAsientosSeleccionados(vueloId);
    const actuales = this.pasajeros();
    const actualizados = actuales.map((p, indice) => {
      const sel = seleccionados[indice];
      if (sel) {
        const backend = this.buscarAsientoBackend(sel, asientosVuelo);
        return {
          ...p,
          asiento: backend?.codigo ?? sel.id ?? p.asiento,
          claseAsiento: sel.clase || p.claseAsiento,
          categoriaAsiento: backend?.categoria ?? sel.categoria ?? p.categoriaAsiento,
          precioAsiento: backend ? Number(backend.precioExtra ?? 0) : (sel.precio ?? 0),
          asientoBackendId: backend?.id ?? sel.backendId ?? p.asientoBackendId ?? null,
        };
      }
      if (!p.asientoBackendId && p.asiento) {
        const backend = asientosVuelo.find((a) => a.codigo === p.asiento);
        if (backend) {
          return {
            ...p,
            asientoBackendId: backend.id,
            categoriaAsiento: backend.categoria ?? p.categoriaAsiento,
            precioAsiento: Number(backend.precioExtra ?? 0),
          };
        }
      }
      return p;
    });
    this.pasajeros.set(actualizados);
  }

  private buscarAsientoBackend(
    seleccionado: AsientoSeleccionado | undefined,
    asientosVuelo: Asiento[]
  ): Asiento | undefined {
    if (!seleccionado) return undefined;
    if (seleccionado.backendId != null) {
      const porId = asientosVuelo.find((a) => a.id === seleccionado.backendId);
      if (porId) return porId;
    }
    return asientosVuelo.find((a) => a.codigo === seleccionado.id);
  }

  private leerAsientosSeleccionados(vueloId?: number): AsientoSeleccionado[] {
    try {
      const vueloGuardado = sessionStorage.getItem('asientos_vuelo_id');
      if (vueloId != null && vueloGuardado && Number(vueloGuardado) !== vueloId) {
        return [];
      }
      return JSON.parse(sessionStorage.getItem(CLAVE_ASIENTOS) ?? '[]');
    } catch {
      return [];
    }
  }

  private armarReserva(): ReservaRequest {
    const item = this.item()!;

    return {
      vueloId: item.vueloId,
      cantidadPasajes: this.pasajeros().length,
      pasajes: this.pasajeros().map((pasajero) => ({
        clasesVuelo: pasajero.asientoBackendId
          ? (pasajero.categoriaAsiento ?? item.claseVuelo)
          : 'ECONOMICA',
        asientoId: pasajero.asientoBackendId ?? undefined,
        equipajeIds: pasajero.equipajeIds,
        asistenciaId: pasajero.asistenciaId ? Number(pasajero.asistenciaId) : null,
        nombre: pasajero.nombre.trim(),
        apellido: pasajero.apellido.trim(),
        tipoDocumento: pasajero.tipoDocumento,
        documento: pasajero.documento,
        fechaNacimiento: pasajero.fechaNacimiento,
        email: pasajero.email.trim(),
      })),
    };
  }
}