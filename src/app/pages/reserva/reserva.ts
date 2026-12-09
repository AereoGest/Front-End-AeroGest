import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  FormField,
  applyEach,
  email,
  form,
  maxLength,
  pattern,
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

// Qué salió mal al cargar la página. El texto de cada caso está en el html.
type ErrorCarga = ErrorCarrito | 'servidor';

// Letras y espacios, con al menos una letra (así "   " no pasa).
const SOLO_LETRAS = /^\s*[a-zA-ZáéíóúÁÉÍÓÚñÑ]+(\s+[a-zA-ZáéíóúÁÉÍÓÚñÑ]+)*\s*$/;
const DNI_REGEX = /^\d{7,8}$/;
const PASAPORTE_REGEX = /^[A-Z0-9]{6,20}$/;

function normalizarDocumento(documento: string): string {
  return documento.replace(/[\s.\-]/g, '').toUpperCase();
}

// Fecha de hoy en hora local (toISOString usa UTC y a la noche ya da el día siguiente).
function hoyLocal(): string {
  const hoy = new Date();
  const mes = String(hoy.getMonth() + 1).padStart(2, '0');
  const dia = String(hoy.getDate()).padStart(2, '0');
  return `${hoy.getFullYear()}-${mes}-${dia}`;
}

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
  protected readonly fechaMaximaNacimiento = hoyLocal();

  protected readonly vuelo = this.checkout.vuelo;
  protected readonly descuentoVuelo = this.checkout.descuentoVuelo;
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
  protected readonly total = this.checkout.total;
  protected readonly asientosTexto = this.checkout.asientosTexto;

  // Formulario de signals con las validaciones de cada pasajero.
  protected readonly formulario = form(this.pasajeros, (pasajeros) => {
    applyEach(pasajeros, (pasajero) => {
      required(pasajero.nombre);
      pattern(pasajero.nombre, SOLO_LETRAS);

      required(pasajero.apellido);
      pattern(pasajero.apellido, SOLO_LETRAS);

      required(pasajero.documento);
      maxLength(pasajero.documento, 20);
      validate(pasajero.documento, ({ value, valueOf }) => {
        const documento = normalizarDocumento(value());
        if (!documento) {
          return undefined;
        }

        const tipo = valueOf(pasajero.tipoDocumento);
        if (tipo === 'DNI' && !DNI_REGEX.test(documento)) {
          return { kind: 'dni' };
        }
        if (tipo === 'PASAPORTE' && !PASAPORTE_REGEX.test(documento)) {
          return { kind: 'pasaporte' };
        }
        return undefined;
      });

      required(pasajero.fechaNacimiento);
      validate(pasajero.fechaNacimiento, ({ value }) => {
        const v = value();
        if (!v) return undefined;
        if (v < '1900-01-01') return { kind: 'fechaMinima' };
        if (v >= hoyLocal()) return { kind: 'fechaFutura' };
        return undefined;
      });

      email(pasajero.email);
    });
  });

  protected readonly cargando = signal(true);
  protected readonly errorCarga = signal<ErrorCarga | null>(null);
  protected readonly mensajeServidor = signal('');
  protected readonly intentoContinuar = signal(false);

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
// Ítem del carrito que se está reservando (viene del botón "Reservar" de cada vuelo).
private itemIdDeLaRuta(): number | null {
  const valor = Number(this.route.snapshot.queryParamMap.get('item'));
  return Number.isInteger(valor) && valor > 0 ? valor : null;
}

private queryItem(): { item: number } | undefined {
  const id = this.itemIdDeLaRuta();
  return id != null ? { item: id } : undefined;
}
  protected continuarAlPago(): void {
    this.intentoContinuar.set(true);
    if (this.excedeCapacidadCarga()) {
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
    return `$${valor.toLocaleString('es-AR')}`;
  }

  protected formatearPorcentaje(tasa: number): string {
    return `${(tasa * 100).toLocaleString('es-AR')}%`;
  }

  protected formatearFecha(fecha: string): string {
    return new Date(`${fecha}T00:00:00`).toLocaleDateString('es-AR', {
      weekday: 'short',
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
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
