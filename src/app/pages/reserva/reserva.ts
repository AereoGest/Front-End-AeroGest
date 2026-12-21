import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormField,
  applyEach,
  form,
  maxLength,
  required,
  submit,
  validate
} from '@angular/forms/signals';
import { TIPOS_DOCUMENTO } from '../../Models/Perfil';
import {
  CheckoutService,
  ErrorCarrito,
  PasajeroFormulario,
  etiquetaEquipaje
} from '../../services/checkout-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { DatePickerDirective } from '../../components/date-picker/date-picker';
import {
  esDniValido,
  esEmailValido,
  esNombreValido,
  esPasaporteValido,
  normalizarEmail,
  sanitizarDni,
  sanitizarNombre,
  sanitizarPasaporte,
} from '../../utils/validaciones.util';
import { formatearFechaArg, hoyLocalIso } from '../../utils/fechas.util';

// Qué salió mal al cargar la página. El texto de cada caso está en el html.
type ErrorCarga = ErrorCarrito | 'servidor';

// Paso 3 del checkout: datos de los pasajeros, equipaje y asistencia.
// Al continuar, navega a /checkoutReserva/pago. Los datos quedan en CheckoutService.
@Component({
  selector: 'app-reserva',
  standalone: true,
  imports: [RouterLink, FormField, TranslatePipe, DatePickerDirective],
  templateUrl: './reserva.html',
  styleUrl: './reserva.css',
})
export class Reserva implements OnInit {
  private readonly checkout = inject(CheckoutService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly i18n = inject(I18nService);

  protected readonly tiposDocumento = TIPOS_DOCUMENTO;
  protected readonly etiquetaEquipaje = etiquetaEquipaje;
  protected readonly fechaMinimaNacimiento = '1900-01-01';
  protected readonly fechaMaximaNacimiento = hoyLocalIso();

  protected readonly vuelo = this.checkout.vuelo;
  protected readonly descuentoVuelo = this.checkout.descuentoVuelo;
  protected readonly tipoDescuentoAplicado = this.checkout.tipoDescuentoAplicado;
  protected readonly porcentajeDescuentoPromocional = this.checkout.porcentajeDescuentoPromocional;
  protected readonly descuentoPromocional = this.checkout.descuentoPromocional;
  protected readonly capacidadCarga = this.checkout.capacidadCarga;
  protected readonly pesoEquipajeSeleccionado = this.checkout.pesoEquipajeSeleccionado;
  protected readonly pesoRestanteCarga = this.checkout.pesoRestanteCarga;
  protected readonly excedeCapacidadCarga = this.checkout.excedeCapacidadCarga;
  protected readonly equipajes = this.checkout.equipajes;
  protected readonly asistencias = this.checkout.asistencias;

  // Modelo del formulario: un elemento por pasajero. Vive en el servicio para que lo use la página de pago.
  protected readonly pasajeros = this.checkout.pasajeros;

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
  protected readonly porcentajeDescuentoPersonal = this.checkout.porcentajeDescuentoPersonal;
  protected readonly total = this.checkout.total;
  protected readonly asientosTexto = this.checkout.asientosTexto;

  // Formulario de signals con las validaciones de cada pasajero (espejadas con ReglasDatosPersonales en el backend).
  protected readonly formulario = form(this.pasajeros, (pasajeros) => {
    applyEach(pasajeros, (pasajero) => {
      required(pasajero.nombre);
      maxLength(pasajero.nombre, 100);
      validate(pasajero.nombre, ({ value }) => {
        const v = value();
        if (!v) return undefined;
        return esNombreValido(v) ? undefined : { kind: 'pattern' };
      });

      required(pasajero.apellido);
      maxLength(pasajero.apellido, 100);
      validate(pasajero.apellido, ({ value }) => {
        const v = value();
        if (!v) return undefined;
        return esNombreValido(v) ? undefined : { kind: 'pattern' };
      });

      required(pasajero.documento);
      maxLength(pasajero.documento, 9);
      validate(pasajero.documento, ({ value, valueOf }) => {
        const raw = value() ?? '';
        if (!raw.trim()) return undefined;

        const tipo = valueOf(pasajero.tipoDocumento);
        if (tipo === 'DNI') {
          return esDniValido(raw) ? undefined : { kind: 'dni' };
        }
        if (tipo === 'PASAPORTE') {
          return esPasaporteValido(raw) ? undefined : { kind: 'pasaporte' };
        }
        return undefined;
      });

      required(pasajero.fechaNacimiento);
      validate(pasajero.fechaNacimiento, ({ value }) => {
        const v = value();
        if (!v) return undefined;
        if (v < '1900-01-01') return { kind: 'fechaMinima' };
        if (v >= hoyLocalIso()) return { kind: 'fechaFutura' };
        return undefined;
      });

      validate(pasajero.email, ({ value }) => {
        const v = value();
        if (!v) return undefined;
        return esEmailValido(v) ? undefined : { kind: 'email' };
      });
    });
  });

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<ErrorCarga | null>(null);
  protected readonly mensajeServidor = signal('');
  protected readonly intentoContinuar = signal(false);
  protected readonly errorDocumentosDuplicados = signal(false);

  ngOnInit(): void {
    this.checkout.pasajerosListos.set(false);
    this.cargarDatos();
  }

  protected cargarDatos(): void {
    this.cargando.set(true);
    this.errorCarga.set(null);
    this.mensajeServidor.set('');

    this.checkout.cargar(this.itemIdDeLaRuta()).subscribe({
      next: (errorCarrito) => this.errorCarga.set(errorCarrito),
      error: (error: HttpErrorResponse) => {
        this.mensajeServidor.set(error.error?.message ?? '');
        this.errorCarga.set('servidor');
      }
    }).add(() => this.cargando.set(false));
  }

  private itemIdDeLaRuta(): number | null {
    const valor = Number(this.route.snapshot.queryParamMap.get('item'));
    return Number.isInteger(valor) && valor > 0 ? valor : null;
  }

  private queryItem(): { item: number } | undefined {
    const id = this.itemIdDeLaRuta();
    return id != null ? { item: id } : undefined;
  }

  protected alEscribirNombre(indice: number, campo: 'nombre' | 'apellido', evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = sanitizarNombre(input.value, 100);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.actualizarPasajero(indice, (p) => ({ ...p, [campo]: limpio }));
  }

  protected alEscribirDocumento(indice: number, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const tipo = this.pasajeros()[indice]?.tipoDocumento ?? 'DNI';
    const limpio = tipo === 'DNI' ? sanitizarDni(input.value) : sanitizarPasaporte(input.value);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.errorDocumentosDuplicados.set(false);
    this.actualizarPasajero(indice, (p) => ({ ...p, documento: limpio }));
  }

  protected alPegarDocumento(indice: number, evento: ClipboardEvent): void {
    evento.preventDefault();
    const pegado = evento.clipboardData?.getData('text') ?? '';
    const tipo = this.pasajeros()[indice]?.tipoDocumento ?? 'DNI';
    const limpio = tipo === 'DNI' ? sanitizarDni(pegado) : sanitizarPasaporte(pegado);
    const input = evento.target as HTMLInputElement;
    input.value = limpio;
    this.errorDocumentosDuplicados.set(false);
    this.actualizarPasajero(indice, (p) => ({ ...p, documento: limpio }));
  }

  protected alCambiarTipoDoc(indice: number): void {
    const p = this.pasajeros()[indice];
    if (!p) return;
    const limpio = p.tipoDocumento === 'DNI' ? sanitizarDni(p.documento) : sanitizarPasaporte(p.documento);
    this.actualizarPasajero(indice, (curr) => ({ ...curr, documento: limpio }));
  }

  protected alEscribirEmail(indice: number, evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = normalizarEmail(input.value);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.actualizarPasajero(indice, (p) => ({ ...p, email: limpio }));
  }

  private hayDocumentosDuplicados(): boolean {
    const vistos = new Set<string>();
    for (const p of this.pasajeros()) {
      const clave = `${p.tipoDocumento}:${(p.documento ?? '').trim().toUpperCase()}`;
      if (!p.documento?.trim()) continue;
      if (vistos.has(clave)) return true;
      vistos.add(clave);
    }
    return false;
  }

  protected continuarAlPago(): void {
    this.intentoContinuar.set(true);
    this.errorDocumentosDuplicados.set(false);
    if (this.excedeCapacidadCarga()) {
      return;
    }
    if (this.hayDocumentosDuplicados()) {
      this.errorDocumentosDuplicados.set(true);
      return;
    }
    submit(this.formulario, async () => {
      this.checkout.pasajerosListos.set(true);
      await this.router.navigate(['/checkoutReserva/pago'], { queryParams: this.queryItem() });
      return undefined;
    });
  }

  protected puedeAgregarEquipaje(equipaje: { id: number; peso: number; tipo: any; precio: number }, yaSeleccionado: boolean): boolean {
    return this.checkout.puedeAgregarEquipaje(equipaje, yaSeleccionado);
  }

  protected alternarEquipaje(indice: number, equipajeId: number, marcado: boolean): void {
    if (marcado) {
      const equipaje = this.equipajes().find((e) => e.id === equipajeId);
      const yaMarcado = this.pasajeros()[indice]?.equipajeIds.includes(equipajeId) ?? false;
      if (equipaje && !this.checkout.puedeAgregarEquipaje(equipaje, yaMarcado)) {
        return;
      }
    }
    this.actualizarPasajero(indice, (pasajero) => {
      const sinEste = pasajero.equipajeIds.filter((id) => id !== equipajeId);
      return { ...pasajero, equipajeIds: marcado ? [...sinEste, equipajeId] : sinEste };
    });
  }

  protected elegirSinEquipaje(indice: number, casilla: HTMLInputElement): void {
    casilla.checked = true;
    this.actualizarPasajero(indice, (pasajero) => ({ ...pasajero, equipajeIds: [] }));
  }

  protected elegirAsistencia(indice: number, asistenciaId: number | null): void {
    this.actualizarPasajero(indice, (pasajero) => ({
      ...pasajero,
      asistenciaId: asistenciaId === null ? '' : String(asistenciaId),
    }));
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

  private actualizarPasajero(
    indice: number,
    cambio: (pasajero: PasajeroFormulario) => PasajeroFormulario
  ): void {
    this.pasajeros.update((pasajeros) =>
      pasajeros.map((pasajero, i) => (i === indice ? cambio(pasajero) : pasajero))
    );
  }
}
