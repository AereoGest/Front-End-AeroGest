import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ConversacionSoporteDetalle,
  ConversacionSoporteResumen,
  EstadoConversacionSoporte,
} from '../../Models/Soporte';
import { SoporteService } from '../../services/soporte-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import type { TranslationKey } from '../../i18n/es';

@Component({
  selector: 'app-soporte-staff',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './soporte-staff.html',
  styleUrl: './soporte-staff.css',
})
export class SoporteStaff implements OnInit, OnDestroy {
  private readonly soporteService = inject(SoporteService);
  protected readonly i18n = inject(I18nService);

  protected readonly filtro = signal<EstadoConversacionSoporte | ''>('');
  protected readonly conversaciones = signal<ConversacionSoporteResumen[]>([]);
  protected readonly conversacionActiva = signal<ConversacionSoporteDetalle | null>(null);
  protected readonly cargando = signal(false);
  protected readonly respuesta = signal('');
  protected readonly enviando = signal(false);
  protected readonly error = signal<string | null>(null);

  private pollTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.cargar();
    this.pollTimer = setInterval(() => {
      this.cargar(true);
    }, 10000);
  }

  ngOnDestroy(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
    }
  }

  protected cambiarFiltro(nuevo: EstadoConversacionSoporte | ''): void {
    this.filtro.set(nuevo);
    this.cargar();
  }

  protected cargar(silencioso = false): void {
    if (!silencioso) this.cargando.set(true);
    this.soporteService
      .obtenerConversacionesStaff(this.filtro())
      .subscribe({
        next: (lista) => {
          this.conversaciones.set(lista ?? []);
          const activaId = this.conversacionActiva()?.id;
          if (activaId) {
            this.abrir(activaId, true);
          }
        },
        error: () => {
          if (!silencioso) this.conversaciones.set([]);
        },
      })
      .add(() => {
        if (!silencioso) this.cargando.set(false);
      });
  }

  protected abrir(id: number, silencioso = false): void {
    if (!silencioso) this.error.set(null);
    this.soporteService.obtenerConversacion(id).subscribe({
      next: (det) => this.conversacionActiva.set(det),
      error: (err: HttpErrorResponse) => {
        if (!silencioso) this.error.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected tomar(): void {
    const conv = this.conversacionActiva();
    if (!conv) return;
    this.soporteService.tomarConversacion(conv.id).subscribe({
      next: (det) => {
        this.conversacionActiva.set(det);
        this.cargar(true);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected responder(): void {
    const conv = this.conversacionActiva();
    const texto = this.respuesta().trim();
    if (!conv || this.enviando() || conv.estado === 'CERRADA') return;

    if (texto.length < 2 || texto.length > 2000) {
      this.error.set(this.i18n.t('support.errReplyMin'));
      return;
    }

    this.error.set(null);
    this.enviando.set(true);
    this.soporteService
      .responderStaff(conv.id, texto)
      .subscribe({
        next: (msg) => {
          this.respuesta.set('');
          this.conversacionActiva.update((actual) =>
            actual
              ? {
                  ...actual,
                  estado: actual.estado === 'ABIERTA' ? 'EN_ATENCION' : actual.estado,
                  mensajes: [...actual.mensajes, msg],
                }
              : actual
          );
          this.cargar(true);
        },
        error: (err: HttpErrorResponse) => {
          this.error.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.enviando.set(false));
  }

  protected alternarEstado(): void {
    const conv = this.conversacionActiva();
    if (!conv) return;
    const nuevo: EstadoConversacionSoporte = conv.estado === 'CERRADA' ? 'ABIERTA' : 'CERRADA';
    this.soporteService.cambiarEstadoConversacion(conv.id, nuevo).subscribe({
      next: () => {
        this.abrir(conv.id);
        this.cargar(true);
      },
      error: (err: HttpErrorResponse) => {
        this.error.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected estadoKey(estado: EstadoConversacionSoporte): TranslationKey {
    if (estado === 'EN_ATENCION') return 'support.statusInProgress';
    if (estado === 'CERRADA') return 'support.statusClosed';
    return 'support.statusOpen';
  }
}
