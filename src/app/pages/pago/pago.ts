import {
  Component,
  ElementRef,
  OnDestroy,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormField,
  form,
  maxLength,
  required,
  submit,
  validate
} from '@angular/forms/signals';
import { PagoRequest, PagoResponse, PaisFacturacion, SituacionFiscal } from '../../Models/Pago';
import { CheckoutService } from '../../services/checkout-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { Auth } from '../../services/auth';
import { MillasService } from '../../services/millas-service';
import {
  esCuitCuilValido,
  esDniValido,
  esEmailValido,
  esIdFiscalExteriorValido,
  esNombreValido,
  esTelefonoInternacionalValido,
  normalizarEmail,
  sanitizarDni,
  sanitizarNombre,
  sanitizarTelefonoInternacional,
  sanitizarVencimientoTarjeta,
  tipoComprobantePara,
} from '../../utils/validaciones.util';
import { formatearFechaArg } from '../../utils/fechas.util';

// Lo carga el script del SDK de Mercado Pago en index.html.
declare const MercadoPago: any;

// Modelo del formulario de facturación.
interface Facturacion {
  email: string;
  telefono: string;
  paisFacturacion: PaisFacturacion;
  cuil: string;
  situacionFiscal: SituacionFiscal;
}

// Problemas con la tarjeta o el SDK. El texto de cada caso está en el html.
type ErrorTarjeta = 'sdkNoCargo' | 'tarjetaCargando' | 'tarjetaInvalida';

// Resultado del pago en el back. El texto de cada caso está en el html.
type EstadoPago = 'rechazado' | 'enProceso' | 'error';

const SITUACIONES_FISCALES: SituacionFiscal[] = [
  'Consumidor Final',
  'Responsable Inscripto',
  'Monotributista',
  'Exento',
];

function soloDigitosCuil(cuil: string): string {
  return cuil.replace(/[-\s]/g, '');
}

// ---------- Validaciones de la tarjeta ----------
// Estos inputs los maneja el SDK de Mercado Pago, por eso no usan formField.

interface DatosTarjeta {
  numero: string;
  titular: string;
  vencimiento: string;
  cvv: string;
  tipoDoc: string;
  numeroDoc: string;
}

type CampoTarjeta = 'numero' | 'titular' | 'vencimiento' | 'cvv' | 'numeroDoc';

const NUMERO_TARJETA_REGEX = /^\d{13,16}$/;
const VENCIMIENTO_REGEX = /^(0[1-9]|1[0-2])\/(\d{2})$/;
const CVV_REGEX = /^\d{3,4}$/;
const DOC_OTRO_REGEX = /^[A-Z0-9]{5,20}$/;

// Algoritmo de Luhn: detecta números de tarjeta mal tipeados.
function pasaLuhn(numero: string): boolean {
  let suma = 0;
  let duplicar = false;
  for (let i = numero.length - 1; i >= 0; i--) {
    let digito = Number(numero[i]);
    if (duplicar) {
      digito *= 2;
      if (digito > 9) digito -= 9;
    }
    suma += digito;
    duplicar = !duplicar;
  }
  return suma % 10 === 0;
}

function errorNumeroTarjeta(numero: string): string | null {
  if (!numero) return 'required';
  if (!NUMERO_TARJETA_REGEX.test(numero) || !pasaLuhn(numero)) return 'invalido';
  return null;
}

function errorTitular(titular: string): string | null {
  const valor = titular.trim();
  if (!valor) return 'required';
  if (valor.length < 3 || !esNombreValido(valor)) return 'invalido';
  return null;
}

function errorVencimiento(vencimiento: string): string | null {
  if (!vencimiento) return 'required';
  const partes = VENCIMIENTO_REGEX.exec(vencimiento);
  if (!partes) return 'invalido';
  const mes = Number(partes[1]);
  const anio = 2000 + Number(partes[2]);
  const hoy = new Date();
  // Vence el último día del mes indicado.
  if (anio * 12 + mes - 1 < hoy.getFullYear() * 12 + hoy.getMonth()) return 'vencida';
  return null;
}

function errorCvv(cvv: string): string | null {
  if (!cvv) return 'required';
  return CVV_REGEX.test(cvv) ? null : 'invalido';
}

function errorDocumento(tipo: string, numero: string): string | null {
  if (!numero) return 'required';
  if (tipo.toUpperCase() === 'DNI') return esDniValido(numero) ? null : 'dni';
  return DOC_OTRO_REGEX.test(numero.toUpperCase()) ? null : 'otro';
}

// Paso 4 del checkout (/checkoutReserva/pago): facturación, tarjeta y pago.
@Component({
  selector: 'app-pago',
  standalone: true,
  imports: [RouterLink, FormField, TranslatePipe],
  templateUrl: './pago.html',
  styleUrl: './pago.css',
})
export class Pago implements OnDestroy {
  private readonly checkout = inject(CheckoutService);
  protected readonly i18n = inject(I18nService);
  private readonly auth = inject(Auth);
  private readonly millasService = inject(MillasService);

  private readonly formularioPago = viewChild<ElementRef<HTMLFormElement>>('formularioPago');
  private readonly confirmacion = viewChild.required<ElementRef<HTMLDialogElement>>('confirmacion');

  protected readonly situacionesFiscales = SITUACIONES_FISCALES;

  protected readonly vuelo = this.checkout.vuelo;
  protected readonly itemId = computed(() => this.checkout.item()?.id ?? null);
  protected readonly pasajeros = this.checkout.pasajeros;
  protected readonly descuentoVuelo = this.checkout.descuentoVuelo;
  protected readonly tipoDescuentoAplicado = this.checkout.tipoDescuentoAplicado;
  private readonly publicKey = this.checkout.publicKey;

  // Resumen de precios (se calcula en el servicio, lo usan las dos páginas).
  protected readonly tarifas = this.checkout.tarifas;
  protected readonly tarifaBase = this.checkout.tarifaBase;
  protected readonly lineasExtras = this.checkout.lineasExtras;
  protected readonly totalAsientos = this.checkout.totalAsientos;
  protected readonly impuestos = this.checkout.impuestos;
  protected readonly servicio = this.checkout.servicio;
  protected readonly aplicaDescuentoPersonal = this.checkout.aplicaDescuentoPersonal;
  protected readonly tasaDescuentoPersonal = this.checkout.tasaDescuentoPersonal;
  protected readonly descuentoPersonal = this.checkout.descuentoPersonal;
  protected readonly total = this.checkout.total;
  protected readonly asientosTexto = this.checkout.asientosTexto;

  // ---------- Millas (SCRUM-58: canje como descuento) ----------
  protected readonly saldoMillas = signal(0);
  private readonly pesosPorMillaGanada = signal(100);
  private readonly pesosPorMillaCanjeada = signal(1);
  protected readonly millasAUsar = signal(0);

  protected readonly maxMillas = computed(() =>
    Math.max(Math.min(this.saldoMillas(), Math.floor(this.total() / this.pesosPorMillaCanjeada())), 0)
  );
  protected readonly descuentoMillas = computed(() => this.millasAUsar() * this.pesosPorMillaCanjeada());
  protected readonly totalAPagar = computed(() => Math.max(this.total() - this.descuentoMillas(), 0));
  protected readonly pagaTodoConMillas = computed(() => this.millasAUsar() > 0 && this.totalAPagar() === 0);
  protected readonly millasAGanar = computed(() => Math.floor(this.totalAPagar() / this.pesosPorMillaGanada()));
  protected readonly millasGanadas = signal(0);

  // Formulario de facturación con signals.
  protected readonly datosFacturacion = signal<Facturacion>({
    email: normalizarEmail(this.auth.emailUsuario() ?? ''),
    telefono: '',
    paisFacturacion: 'AR',
    cuil: '',
    situacionFiscal: 'Consumidor Final',
  });

  protected readonly esArgentina = computed(() => this.datosFacturacion().paisFacturacion === 'AR');
  protected readonly tipoComprobante = computed(() =>
    tipoComprobantePara(this.datosFacturacion().situacionFiscal)
  );

  // Los mensajes de error se arman en el html según el `kind` de cada error.
  protected readonly facturacion = form(this.datosFacturacion, (datos) => {
    required(datos.email);
    validate(datos.email, ({ value }) => {
      const v = value();
      if (!v) return undefined;
      return esEmailValido(v) ? undefined : { kind: 'email' };
    });

    required(datos.telefono);
    validate(datos.telefono, ({ value }) => {
      const v = value();
      if (!v) return undefined;
      return esTelefonoInternacionalValido(v) ? undefined : { kind: 'telefono' };
    });

    required(datos.cuil);
    maxLength(datos.cuil, 20);
    validate(datos.cuil, ({ value, valueOf }) => {
      const v = (value() ?? '').trim();
      if (!v) return undefined;
      const pais = valueOf(datos.paisFacturacion);
      if (pais === 'AR') {
        return esCuitCuilValido(v) ? undefined : { kind: 'cuil' };
      }
      return esIdFiscalExteriorValido(v) ? undefined : { kind: 'idExterior' };
    });
  });

  protected readonly intentoPagar = signal(false);
  protected readonly errorTarjeta = signal<ErrorTarjeta | null>(null);
  protected readonly estadoPago = signal<EstadoPago | null>(null);
  protected readonly mensajeServidor = signal('');
  protected readonly codigoReserva = signal('');

  private readonly generandoToken = signal(false);
  private readonly procesando = signal(false);

  protected readonly ocupado = computed(() => this.generandoToken() || this.procesando());

  // Datos y errores de la tarjeta.
  protected readonly tarjeta = signal<DatosTarjeta>({
    numero: '',
    titular: '',
    vencimiento: '',
    cvv: '',
    tipoDoc: 'DNI',
    numeroDoc: '',
  });
  private readonly camposTocados = signal<Set<CampoTarjeta>>(new Set());

  protected readonly esDni = computed(() => this.tarjeta().tipoDoc.toUpperCase() === 'DNI');

  protected readonly erroresTarjeta = computed(() => {
    const t = this.tarjeta();
    return {
      numero: errorNumeroTarjeta(t.numero),
      titular: errorTitular(t.titular),
      vencimiento: errorVencimiento(t.vencimiento),
      cvv: errorCvv(t.cvv),
      numeroDoc: errorDocumento(t.tipoDoc, t.numeroDoc),
    };
  });

  protected readonly tarjetaValida = computed(() =>
    Object.values(this.erroresTarjeta()).every((error) => error === null),
  );

  private formularioTarjeta: any = null;
  private tarjetaMontada = false;
  private montoTarjeta = 0;

  constructor() {
    afterRenderEffect(() => {
      if (this.formularioPago() && this.publicKey() && this.totalAPagar() > 0) {
        this.montarFormularioTarjeta(this.totalAPagar());
      }
    });

    this.millasService.obtenerMisMillas().subscribe({
      next: (millas) => {
        this.saldoMillas.set(millas.saldo);
        this.pesosPorMillaGanada.set(millas.pesosPorMillaGanada || 100);
        this.pesosPorMillaCanjeada.set(millas.pesosPorMillaCanjeada || 1);
      },
      error: () => this.saldoMillas.set(0),
    });
  }

  // ---------- Facturación: sanitización en vivo y pegado ----------

  protected alEscribirEmailFacturacion(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = normalizarEmail(input.value);
    if (limpio !== input.value) input.value = limpio;
    this.datosFacturacion.update((d) => ({ ...d, email: limpio }));
  }

  protected alEscribirTelefonoFacturacion(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = sanitizarTelefonoInternacional(input.value);
    if (limpio !== input.value) input.value = limpio;
    this.datosFacturacion.update((d) => ({ ...d, telefono: limpio }));
  }

  protected alEscribirIdFiscal(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = this.esArgentina()
      ? input.value.replace(/\D/g, '').slice(0, 11)
      : input.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    if (limpio !== input.value) input.value = limpio;
    this.datosFacturacion.update((d) => ({ ...d, cuil: limpio }));
  }

  protected alPegarIdFiscal(evento: ClipboardEvent): void {
    evento.preventDefault();
    const pegado = evento.clipboardData?.getData('text') ?? '';
    const limpio = this.esArgentina()
      ? pegado.replace(/\D/g, '').slice(0, 11)
      : pegado.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    const input = evento.target as HTMLInputElement;
    input.value = limpio;
    this.datosFacturacion.update((d) => ({ ...d, cuil: limpio }));
  }

  protected alCambiarPaisFacturacion(): void {
    const d = this.datosFacturacion();
    const limpio = d.paisFacturacion === 'AR'
      ? d.cuil.replace(/\D/g, '').slice(0, 11)
      : d.cuil.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    this.datosFacturacion.update((curr) => ({ ...curr, cuil: limpio }));
  }

  // ---------- Millas ----------

  protected alEscribirMillas(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const numero = Math.floor(Number(input.value.replace(/\D/g, '')) || 0);
    this.fijarMillas(numero);
    input.value = String(this.millasAUsar());
  }

  protected fijarMillas(millas: number): void {
    this.millasAUsar.set(Math.min(Math.max(millas, 0), this.maxMillas()));
    this.estadoPago.set(null);
  }

  protected formatearNumero(valor: number): string {
    return valor.toLocaleString('es-AR');
  }

  ngOnDestroy(): void {
    this.desmontarFormularioTarjeta();
  }

  protected formatearPrecio(valor: number): string {
    return `$${Math.round(valor).toLocaleString('es-AR')}`;
  }

  protected formatearPorcentaje(tasa: number): string {
    return `${(tasa * 100).toLocaleString('es-AR')}%`;
  }

  protected formatearFecha(fecha: string): string {
    return formatearFechaArg(fecha);
  }

  protected mostrarErrorTarjeta(campo: CampoTarjeta): boolean {
    const tocado = this.camposTocados().has(campo) || this.intentoPagar();
    return tocado && this.erroresTarjeta()[campo] !== null;
  }

  protected marcarTocado(campo: CampoTarjeta): void {
    this.camposTocados.update((tocados) => new Set(tocados).add(campo));
  }

  private sanitizarCampoTarjeta(campo: CampoTarjeta, raw: string): string {
    switch (campo) {
      case 'numero':
        return raw.replace(/\D/g, '').slice(0, 16);
      case 'titular':
        return sanitizarNombre(raw, 100);
      case 'vencimiento':
        return sanitizarVencimientoTarjeta(raw);
      case 'cvv':
        return raw.replace(/\D/g, '').slice(0, 4);
      case 'numeroDoc':
        return this.esDni()
          ? sanitizarDni(raw)
          : raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 20);
    }
  }

  // Limpia lo que escribe el usuario y guarda el valor para validarlo.
  protected alEscribirTarjeta(campo: CampoTarjeta, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const valor = this.sanitizarCampoTarjeta(campo, input.value);
    if (valor !== input.value) {
      input.value = valor;
    }
    this.tarjeta.update((t) => ({ ...t, [campo]: valor }));
  }

  // Maneja pegado con espacios, puntos o barras (ej. "4509 9535 6623 3704", "11/2030", "47.666.666") sin truncar.
  protected alPegarTarjeta(campo: CampoTarjeta, evento: ClipboardEvent): void {
    evento.preventDefault();
    const pegado = evento.clipboardData?.getData('text') ?? '';
    const valor = this.sanitizarCampoTarjeta(campo, pegado);
    const input = evento.target as HTMLInputElement;
    input.value = valor;
    this.tarjeta.update((t) => ({ ...t, [campo]: valor }));
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  protected alCambiarTipoDoc(evento: Event): void {
    const tipo = (evento.target as HTMLSelectElement).value;
    this.tarjeta.update((t) => ({
      ...t,
      tipoDoc: tipo,
      numeroDoc: tipo.toUpperCase() === 'DNI' ? sanitizarDni(t.numeroDoc) : t.numeroDoc,
    }));
  }

  private sincronizarTipoDoc(): void {
    const select = document.getElementById('docType') as HTMLSelectElement | null;
    if (select?.value) {
      this.tarjeta.update((t) => ({ ...t, tipoDoc: select.value }));
    }
  }

  protected enviar(): void {
    if (this.ocupado()) {
      return;
    }
    this.intentoPagar.set(true);
    this.errorTarjeta.set(null);
    this.estadoPago.set(null);
    this.sincronizarTipoDoc();

    submit(this.facturacion, async () => {
      if (this.pagaTodoConMillas()) {
        this.pagar(this.armarPagoConMillas());
        return undefined;
      }
      if (!this.tarjetaValida()) {
        return undefined;
      }
      if (!this.tarjetaMontada || !this.formularioTarjeta) {
        this.errorTarjeta.set('tarjetaCargando');
        return undefined;
      }

      this.generandoToken.set(true);

      try {
        const respuestaToken = (await this.formularioTarjeta.createCardToken()) as
          | { id?: string; token?: string; [key: string]: unknown }
          | string
          | undefined;

        const tokenId =
          typeof respuestaToken === 'string'
            ? respuestaToken
            : (respuestaToken?.id ||
               respuestaToken?.token ||
               (this.formularioTarjeta.getCardFormData?.() as { token?: string } | undefined)?.token);

        if (!tokenId) {
          this.errorTarjeta.set('tarjetaInvalida');
          return undefined;
        }
        this.pagar(this.armarPago(tokenId));
      } catch {
        this.errorTarjeta.set('tarjetaInvalida');
      } finally {
        this.generandoToken.set(false);
      }
      return undefined;
    });
  }

  private pagar(pago: PagoRequest): void {
    this.mensajeServidor.set('');
    this.procesando.set(true);

    this.checkout.pagar(pago).subscribe({
      next: (respuesta) => this.procesarRespuesta(respuesta),
      error: (error: unknown) => {
        if (error instanceof HttpErrorResponse) {
          const msg = error.error?.message || (typeof error.error === 'string' ? error.error : '');
          this.mensajeServidor.set(msg);
        }
        this.estadoPago.set('error');
      }
    }).add(() => this.procesando.set(false));
  }

  private procesarRespuesta(respuesta: PagoResponse): void {
    this.codigoReserva.set(respuesta.codigoReserva);

    if (respuesta.status === 'approved') {
      this.millasGanadas.set(this.millasAGanar());
      this.confirmacion().nativeElement.showModal();
    } else if (respuesta.status === 'rejected') {
      this.estadoPago.set('rechazado');
    } else {
      this.estadoPago.set('enProceso');
    }
  }

  private armarPago(token: string): PagoRequest {
    const datosTarjeta = this.formularioTarjeta?.getCardFormData() ?? {};
    const facturacion = this.datosFacturacion();

    const idFiscalLimpio = facturacion.paisFacturacion === 'AR'
      ? soloDigitosCuil(facturacion.cuil)
      : facturacion.cuil.trim().toUpperCase();
    const primerPasajeroDoc = this.pasajeros()[0]?.documento || '';

    return {
      token,
      installments: Number(datosTarjeta.installments) || 1,
      paymentMethodId: datosTarjeta.paymentMethodId || 'visa',
      issuerId: datosTarjeta.issuerId || null,
      payerEmail: normalizarEmail(facturacion.email),
      payerDocType: (datosTarjeta.identificationType || this.tarjeta().tipoDoc || 'DNI').trim(),
      payerDocNumber: (datosTarjeta.identificationNumber || this.tarjeta().numeroDoc || primerPasajeroDoc || idFiscalLimpio).trim(),
      cuil: idFiscalLimpio,
      paisFacturacion: facturacion.paisFacturacion,
      telefono: facturacion.telefono.trim(),
      situacionFiscal: facturacion.situacionFiscal,
      millasACanjear: this.millasAUsar(),
    };
  }

  private armarPagoConMillas(): PagoRequest {
    const facturacion = this.datosFacturacion();
    const idFiscalLimpio = facturacion.paisFacturacion === 'AR'
      ? soloDigitosCuil(facturacion.cuil)
      : facturacion.cuil.trim().toUpperCase();
    return {
      token: 'MILLAS',
      installments: 1,
      paymentMethodId: 'millas',
      issuerId: null,
      payerEmail: normalizarEmail(facturacion.email),
      payerDocType: 'DNI',
      payerDocNumber: (this.pasajeros()[0]?.documento || idFiscalLimpio).trim(),
      cuil: idFiscalLimpio,
      paisFacturacion: facturacion.paisFacturacion,
      telefono: facturacion.telefono.trim(),
      situacionFiscal: facturacion.situacionFiscal,
      millasACanjear: this.millasAUsar(),
    };
  }

  private montarFormularioTarjeta(monto: number): void {
    if (this.formularioTarjeta && monto === this.montoTarjeta) {
      return;
    }

    if (typeof MercadoPago === 'undefined') {
      setTimeout(() => {
        if (typeof MercadoPago !== 'undefined' && this.formularioPago() && this.publicKey() && this.totalAPagar() > 0) {
          this.montarFormularioTarjeta(this.totalAPagar());
        }
      }, 500);
      return;
    }

    this.desmontarFormularioTarjeta();
    this.montoTarjeta = monto;

    const mercadoPago = new MercadoPago(this.publicKey(), { locale: 'es-AR' });

    this.formularioTarjeta = mercadoPago.cardForm({
      amount: String(monto),
      autoMount: true,
      form: {
        id: 'mp-card-form',
        cardNumber: { id: 'cardNumber' },
        cardholderName: { id: 'cardholderName' },
        expirationDate: { id: 'expirationDate' },
        securityCode: { id: 'securityCode' },
        installments: { id: 'installments' },
        identificationType: { id: 'docType' },
        identificationNumber: { id: 'docNumber' },
        issuer: { id: 'issuer' },
      },
      callbacks: {
        onFormMounted: (error: unknown) => {
          this.tarjetaMontada = !error;
          if (error) {
            this.errorTarjeta.set('sdkNoCargo');
          }
        },
        onSubmit: (event: Event) => {
          event.preventDefault();
          this.enviar();
        },
      },
    });
  }

  private desmontarFormularioTarjeta(): void {
    if (this.formularioTarjeta) {
      this.formularioTarjeta.unmount();
      this.formularioTarjeta = null;
      this.tarjetaMontada = false;
    }
  }
}
