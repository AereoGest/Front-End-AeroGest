import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { DescuentoVuelo, DescuentoVueloRequest } from '../../../Models/DescuentoVuelo';
import { Vuelo } from '../../../Models/Vuelo';
import { DescuentoVueloService } from '../../../services/descuento-vuelo-service';
import { VueloService } from '../../../services/vuelo';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { I18nService } from '../../../services/i18n';
import { DatePickerDirective, formatearFechaIsoLocal } from '../../../components/date-picker/date-picker';
import { formatearFechaArg } from '../../../utils/fechas.util';
import type { TranslationKey } from '../../../i18n/es';

@Component({
  selector: 'app-descuentos-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, DatePickerDirective],
  templateUrl: './descuentos-admin.html',
  styleUrl: './descuentos-admin.css',
})
export class DescuentosAdmin implements OnInit {
  private readonly descuentoService = inject(DescuentoVueloService);
  private readonly vueloService = inject(VueloService);
  protected readonly i18n = inject(I18nService);

  protected readonly hoy = formatearFechaIsoLocal(new Date());

  protected readonly descuentos = signal<DescuentoVuelo[]>([]);
  protected readonly vuelos = signal<Vuelo[]>([]);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal(false);
  protected readonly busqueda = signal('');
  protected readonly mensajeExito = signal<string | null>(null);
  protected readonly mensajeError = signal<string | null>(null);

  // Modal alta / edición
  protected readonly modalAbierto = signal(false);
  protected readonly editandoId = signal<number | null>(null);
  protected readonly guardando = signal(false);
  protected readonly errorFormulario = signal<string | null>(null);

  protected readonly formVueloId = signal<number | null>(null);
  protected readonly formPorcentaje = signal<number>(15);
  protected readonly formDescripcion = signal('');
  protected readonly formFechaInicio = signal(this.hoy);
  protected readonly formFechaFin = signal(this.hoy);
  protected readonly formActivo = signal(true);

  // Modal confirmación baja
  protected readonly descuentoAEliminar = signal<DescuentoVuelo | null>(null);
  protected readonly eliminando = signal(false);

  protected readonly filtrados = computed(() => {
    const q = this.busqueda().trim().toLowerCase();
    if (!q) return this.descuentos();
    return this.descuentos().filter(
      (d) =>
        d.rutaVuelo.toLowerCase().includes(q) ||
        String(d.vueloId).includes(q) ||
        (d.descripcion ?? '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.cargar();
    this.vueloService.obtenerDisponibles().subscribe({
      next: (lista) => this.vuelos.set(lista ?? []),
      error: () => this.vuelos.set([]),
    });
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    this.descuentoService
      .obtenerTodos()
      .subscribe({
        next: (lista) => this.descuentos.set(lista ?? []),
        error: () => this.errorCarga.set(true),
      })
      .add(() => this.cargando.set(false));
  }
/** Al crear, la fecha de fin no puede ser anterior a hoy ni a la de inicio. */
protected minFechaFin(): string {
  const inicio = this.formFechaInicio();
  if (this.editandoId() !== null) return inicio;
  return inicio && inicio > this.hoy ? inicio : this.hoy;
}
  protected abrirModalNuevo(): void {
    this.editandoId.set(null);
    this.formVueloId.set(null);
    this.formPorcentaje.set(15);
    this.formDescripcion.set('');
    this.formFechaInicio.set(this.hoy);
    this.formFechaFin.set(this.hoy);
    this.formActivo.set(true);
    this.errorFormulario.set(null);
    this.modalAbierto.set(true);
  }

  protected abrirModalEditar(d: DescuentoVuelo): void {
    this.editandoId.set(d.id);
    this.formVueloId.set(d.vueloId);
    this.formPorcentaje.set(d.porcentaje);
    this.formDescripcion.set(d.descripcion ?? '');
    this.formFechaInicio.set(d.fechaInicio);
    this.formFechaFin.set(d.fechaFin);
    this.formActivo.set(d.activo);
    this.errorFormulario.set(null);
    this.modalAbierto.set(true);
  }

  protected cerrarModal(): void {
    if (this.guardando()) return;
    this.modalAbierto.set(false);
  }

  protected guardar(): void {
    this.errorFormulario.set(null);
    const vueloId = this.formVueloId();
    const porcentaje = Number(this.formPorcentaje());
    const inicio = this.formFechaInicio();
    const fin = this.formFechaFin();

    if (!vueloId) {
      this.errorFormulario.set(this.i18n.t('adminDiscounts.errFlightRequired'));
      return;
    }
    if (Number.isNaN(porcentaje) || !Number.isInteger(porcentaje) || porcentaje < 1 || porcentaje > 90) {
      this.errorFormulario.set(this.i18n.t('adminDiscounts.errPercentRange'));
      return;
    }
    if (!inicio || !fin) {
      this.errorFormulario.set(this.i18n.t('adminDiscounts.errDatesRequired'));
      return;
    }
    if (this.editandoId() === null && (inicio < this.hoy || fin < this.hoy)) {
  this.errorFormulario.set(this.i18n.t('adminDiscounts.errDatePast'));
  return;
}
    if (fin < inicio) {
      this.errorFormulario.set(this.i18n.t('adminDiscounts.errDateOrder'));
      return;
    }

    const payload: DescuentoVueloRequest = {
      vueloId: Number(vueloId),
      porcentaje,
      descripcion: this.formDescripcion().trim() || null,
      fechaInicio: inicio,
      fechaFin: fin,
      activo: this.formActivo(),
    };

    const id = this.editandoId();
    this.guardando.set(true);
    const req$ = id
      ? this.descuentoService.actualizar(id, payload)
      : this.descuentoService.crear(payload);

    req$
      .subscribe({
        next: (guardado) => {
          if (id) {
            this.descuentos.update((lista) => lista.map((d) => (d.id === id ? guardado : d)));
            this.mostrarExito(this.i18n.t('adminDiscounts.updated'));
          } else {
            this.descuentos.update((lista) => [guardado, ...lista]);
            this.mostrarExito(this.i18n.t('adminDiscounts.created'));
          }
          this.modalAbierto.set(false);
        },
        error: (err: HttpErrorResponse) => {
          this.errorFormulario.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.guardando.set(false));
  }

  protected confirmarEliminacion(d: DescuentoVuelo): void {
    this.descuentoAEliminar.set(d);
  }

  protected cancelarEliminacion(): void {
    if (this.eliminando()) return;
    this.descuentoAEliminar.set(null);
  }

  protected ejecutarEliminacion(): void {
    const objetivo = this.descuentoAEliminar();
    if (!objetivo) return;
    this.eliminando.set(true);
    this.descuentoService
      .eliminar(objetivo.id)
      .subscribe({
        next: () => {
          this.descuentos.update((lista) => lista.filter((d) => d.id !== objetivo.id));
          this.descuentoAEliminar.set(null);
          this.mostrarExito(this.i18n.t('adminDiscounts.deleted'));
        },
        error: (err: HttpErrorResponse) => {
          this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
          this.descuentoAEliminar.set(null);
        },
      })
      .add(() => this.eliminando.set(false));
  }

  protected estadoKey(d: DescuentoVuelo): TranslationKey {
    if (!d.activo) return 'adminDiscounts.statusInactive';
    if (d.vigente) return 'adminDiscounts.statusActive';
    if (d.fechaInicio > this.hoy) return 'adminDiscounts.statusScheduled';
    return 'adminDiscounts.statusExpired';
  }

  protected estadoClase(d: DescuentoVuelo): string {
    if (!d.activo) return 'badge--muted';
    if (d.vigente) return 'badge--success';
    if (d.fechaInicio > this.hoy) return 'badge--info';
    return 'badge--danger';
  }

  protected etiquetaVuelo(v: Vuelo): string {
    const orig = `${v.aeropuertoOrigen?.ciudad ?? ''} (${v.aeropuertoOrigen?.codigoIata ?? ''})`;
    const dest = `${v.aeropuertoDestino?.ciudad ?? ''} (${v.aeropuertoDestino?.codigoIata ?? ''})`;
    return `#${v.id} · ${orig} → ${dest} · ${formatearFechaArg(v.fechaSalida)} ($${v.precioVuelo})`;
  }

  protected formatearFecha(iso: string | null | undefined): string {
    return formatearFechaArg(iso);
  }

  protected formatearPrecio(valor: number): string {
    return `$${(valor ?? 0).toLocaleString('es-AR')}`;
  }

  private mostrarExito(msg: string): void {
    this.mensajeError.set(null);
    this.mensajeExito.set(msg);
    setTimeout(() => this.mensajeExito.set(null), 4000);
  }
}
