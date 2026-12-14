import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { AlertaPrecio } from '../../Models/AlertaPrecio';
import { AlertaPrecioService } from '../../services/alerta-precio-service';
import { CarritoService } from '../../services/carritoService';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';

@Component({
  selector: 'app-alertas-precio',
  standalone: true,
  imports: [CommonModule, RouterLink, TranslatePipe],
  templateUrl: './alertas-precio.html',
  styleUrl: './alertas-precio.css',
})
export class AlertasPrecio implements OnInit {
  private readonly alertaService = inject(AlertaPrecioService);
  private readonly carritoService = inject(CarritoService);
  protected readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);

  protected readonly filtro = signal<'activas' | 'todas'>('activas');
  protected readonly alertas = signal<AlertaPrecio[]>([]);
  protected readonly cargando = signal(false);
  protected readonly errorCarga = signal(false);
  protected readonly procesandoId = signal<number | null>(null);
  protected readonly agregandoVueloId = signal<number | null>(null);
  protected readonly mensaje = signal<string | null>(null);
  protected readonly tipoMensaje = signal<'success' | 'error'>('success');
  protected readonly mostrarLinkCarrito = signal(false);

  protected readonly cantidadActivas = computed(
    () => this.alertas().filter((a) => a.activa).length
  );

  protected readonly cantidadBajaron = computed(
    () => this.alertas().filter((a) => a.activa && (a.diferenciaPrecio ?? 0) < 0).length
  );

  ngOnInit(): void {
    this.cargar();
  }

  protected cambiarFiltro(nuevo: 'activas' | 'todas'): void {
    if (this.filtro() === nuevo) return;
    this.filtro.set(nuevo);
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.errorCarga.set(false);
    const req$ =
      this.filtro() === 'activas'
        ? this.alertaService.obtenerActivas()
        : this.alertaService.obtenerTodas();

    req$
      .subscribe({
        next: (lista) => this.alertas.set(lista ?? []),
        error: () => {
          this.alertas.set([]);
          this.errorCarga.set(true);
        },
      })
      .add(() => this.cargando.set(false));
  }

  protected alternarEstado(alerta: AlertaPrecio): void {
    const nuevoEstado = !alerta.activa;
    this.procesandoId.set(alerta.id);
    this.alertaService
      .cambiarEstado(alerta.id, nuevoEstado)
      .subscribe({
        next: (actualizada) => {
          if (this.filtro() === 'activas' && !actualizada.activa) {
            this.alertas.update((lista) => lista.filter((a) => a.id !== alerta.id));
          } else {
            this.alertas.update((lista) =>
              lista.map((a) => (a.id === alerta.id ? actualizada : a))
            );
          }
          this.mostrarAviso(
            this.i18n.t(nuevoEstado ? 'alerts.activatedMsg' : 'alerts.pausedMsg'),
            'success'
          );
        },
        error: (err: HttpErrorResponse) => {
          this.mostrarAviso(err.error?.message || this.i18n.t('common.error'), 'error');
        },
      })
      .add(() => this.procesandoId.set(null));
  }

  protected eliminar(alerta: AlertaPrecio): void {
    this.procesandoId.set(alerta.id);
    this.alertaService
      .eliminar(alerta.id)
      .subscribe({
        next: () => {
          this.alertas.update((lista) => lista.filter((a) => a.id !== alerta.id));
          this.mostrarAviso(this.i18n.t('alerts.deletedMsg'), 'success');
        },
        error: (err: HttpErrorResponse) => {
          this.mostrarAviso(err.error?.message || this.i18n.t('common.error'), 'error');
        },
      })
      .add(() => this.procesandoId.set(null));
  }

  protected agregarAlCarrito(vueloId: number): void {
    this.agregandoVueloId.set(vueloId);
    this.carritoService
      .agregarItem(vueloId, 1, 'ECONOMICA')
      .subscribe({
        next: () => {
          this.mostrarLinkCarrito.set(true);
          this.mostrarAviso(this.i18n.t('alerts.addedToCart'), 'success', true);
        },
        error: (err: HttpErrorResponse) => {
          this.mostrarAviso(err.error?.message || this.i18n.t('common.error'), 'error');
        },
      })
      .add(() => this.agregandoVueloId.set(null));
  }

  protected formatearHora(hora: string | null | undefined): string {
    return hora ? hora.slice(0, 5) : '—';
  }

  protected formatearPrecio(valor: number | null | undefined): string {
    if (valor == null) return '—';
    return `$${Math.abs(valor).toLocaleString('es-AR')}`;
  }

  private mostrarAviso(texto: string, tipo: 'success' | 'error', conCarrito = false): void {
    this.mostrarLinkCarrito.set(conCarrito);
    this.tipoMensaje.set(tipo);
    this.mensaje.set(texto);
    setTimeout(() => {
      this.mensaje.set(null);
      this.mostrarLinkCarrito.set(false);
    }, 4500);
  }
}
