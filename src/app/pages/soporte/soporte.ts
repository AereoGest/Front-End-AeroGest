import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  ConversacionSoporteDetalle,
  ConversacionSoporteResumen,
  EstadoConversacionSoporte,
  SoporteFaq,
  TurnoHistorialIa,
} from '../../Models/Soporte';
import { SoporteService } from '../../services/soporte-service';
import { Auth } from '../../services/auth';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import type { TranslationKey } from '../../i18n/es';

export interface MensajeChatIaUi {
  rol: 'user' | 'assistant';
  contenido: string;
  proveedor?: string;
  sugerirHumano?: boolean;
}

@Component({
  selector: 'app-soporte',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './soporte.html',
  styleUrl: './soporte.css',
})
export class Soporte implements OnInit, OnDestroy {
  private readonly soporteService = inject(SoporteService);
  protected readonly auth = inject(Auth);
  protected readonly i18n = inject(I18nService);

  protected readonly tabActiva = signal<'faqs' | 'ia' | 'humano'>('faqs');

  // ── FAQs (BDD) ──
  protected readonly faqs = signal<SoporteFaq[]>([]);
  protected readonly cargandoFaqs = signal(false);
  protected readonly busquedaFaq = signal('');
  protected readonly categoriaFaq = signal('TODAS');

  protected readonly categoriasFaq = computed(() => {
    const set = new Set(this.faqs().map((f) => f.categoria));
    return Array.from(set);
  });

  protected readonly faqsFiltradas = computed(() => {
    const q = this.busquedaFaq().trim().toLowerCase();
    const cat = this.categoriaFaq();
    return this.faqs().filter((f) => {
      const okCat = cat === 'TODAS' || f.categoria === cat;
      const okQ =
        !q ||
        f.pregunta.toLowerCase().includes(q) ||
        f.respuesta.toLowerCase().includes(q) ||
        (f.palabrasClave ?? '').toLowerCase().includes(q);
      return okCat && okQ;
    });
  });

  // ── Asistente IA (OpenRouter + contexto público) ──
  protected readonly mensajesIa = signal<MensajeChatIaUi[]>([]);
  protected readonly inputIa = signal('');
  protected readonly enviandoIa = signal(false);
  protected readonly sugerenciasIa = signal<string[]>([]);

  // ── Chat humano con staff ──
  protected readonly conversaciones = signal<ConversacionSoporteResumen[]>([]);
  protected readonly conversacionActiva = signal<ConversacionSoporteDetalle | null>(null);
  protected readonly cargandoConversaciones = signal(false);
  protected readonly mostrandoNueva = signal(false);
  protected readonly nuevoAsunto = signal('');
  protected readonly nuevoMensaje = signal('');
  protected readonly creandoConversacion = signal(false);
  protected readonly respuestaUsuario = signal('');
  protected readonly enviandoMensaje = signal(false);
  protected readonly errorHumano = signal<string | null>(null);

  private pollTimer?: ReturnType<typeof setInterval>;

  ngOnInit(): void {
    this.cargarFaqs();
    this.mensajesIa.set([
      {
        rol: 'assistant',
        contenido: this.i18n.t('support.aiWelcome'),
      },
    ]);
    if (this.auth.usuarioAutenticado()) {
      this.cargarMisConversaciones();
    }
  }

  ngOnDestroy(): void {
    this.detenerPolling();
  }

  protected seleccionarTab(tab: 'faqs' | 'ia' | 'humano'): void {
    this.tabActiva.set(tab);
    if (tab === 'humano' && this.auth.usuarioAutenticado()) {
      this.cargarMisConversaciones();
      this.iniciarPolling();
    } else {
      this.detenerPolling();
    }
  }

  // ── FAQs ──
  protected cargarFaqs(): void {
    this.cargandoFaqs.set(true);
    this.soporteService
      .obtenerFaqsActivas()
      .subscribe({
        next: (lista) => this.faqs.set(lista ?? []),
        error: () => this.faqs.set([]),
      })
      .add(() => this.cargandoFaqs.set(false));
  }

  // ── Asistente IA ──
  protected enviarPreguntaIa(textoOpcional?: string): void {
    const texto = (textoOpcional ?? this.inputIa()).trim();
    if (!texto || this.enviandoIa()) return;

    const historial: TurnoHistorialIa[] = this.mensajesIa()
      .slice(-8)
      .map((m) => ({ rol: m.rol, contenido: m.contenido }));

    this.mensajesIa.update((lista) => [...lista, { rol: 'user', contenido: texto }]);
    this.inputIa.set('');
    this.enviandoIa.set(true);

    this.soporteService
      .consultarIa(texto, historial)
      .subscribe({
        next: (resp) => {
          this.mensajesIa.update((lista) => [
            ...lista,
            {
              rol: 'assistant',
              contenido: resp.respuesta,
              proveedor: resp.proveedor,
              sugerirHumano: resp.sugerirSoporteHumano,
            },
          ]);
          if (resp.sugerencias?.length) {
            this.sugerenciasIa.set(resp.sugerencias);
          }
        },
        error: () => {
          this.mensajesIa.update((lista) => [
            ...lista,
            {
              rol: 'assistant',
              contenido: this.i18n.t('common.error'),
              sugerirHumano: true,
            },
          ]);
        },
      })
      .add(() => this.enviandoIa.set(false));
  }

  // ── Chat humano ──
  protected cargarMisConversaciones(): void {
    this.cargandoConversaciones.set(true);
    this.soporteService
      .obtenerMisConversaciones()
      .subscribe({
        next: (lista) => {
          this.conversaciones.set(lista ?? []);
          const activaId = this.conversacionActiva()?.id;
          if (activaId) {
            this.abrirConversacion(activaId, true);
          } else if (lista?.length && !this.mostrandoNueva()) {
            this.abrirConversacion(lista[0].id);
          }
        },
        error: () => this.conversaciones.set([]),
      })
      .add(() => this.cargandoConversaciones.set(false));
  }

  protected abrirConversacion(id: number, silencioso = false): void {
    if (!silencioso) {
      this.mostrandoNueva.set(false);
      this.errorHumano.set(null);
    }
    this.soporteService.obtenerConversacion(id).subscribe({
      next: (det) => this.conversacionActiva.set(det),
      error: (err: HttpErrorResponse) => {
        if (!silencioso) {
          this.errorHumano.set(err.error?.message || this.i18n.t('common.error'));
        }
      },
    });
  }

  protected iniciarNuevaConsulta(): void {
    this.mostrandoNueva.set(true);
    this.conversacionActiva.set(null);
    this.nuevoAsunto.set('');
    this.nuevoMensaje.set('');
    this.errorHumano.set(null);
  }

  protected crearConversacion(): void {
    const asunto = this.nuevoAsunto().trim();
    const mensajeInicial = this.nuevoMensaje().trim();
    if (!asunto || !mensajeInicial) {
      this.errorHumano.set(this.i18n.t('support.errRequired'));
      return;
    }

    this.errorHumano.set(null);
    this.creandoConversacion.set(true);
    this.soporteService
      .crearConversacion({ asunto, mensajeInicial })
      .subscribe({
        next: (creada) => {
          this.mostrandoNueva.set(false);
          this.conversacionActiva.set(creada);
          this.nuevoAsunto.set('');
          this.nuevoMensaje.set('');
          this.cargarMisConversaciones();
        },
        error: (err: HttpErrorResponse) => {
          this.errorHumano.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.creandoConversacion.set(false));
  }

  protected enviarRespuestaUsuario(): void {
    const conv = this.conversacionActiva();
    const texto = this.respuestaUsuario().trim();
    if (!conv || !texto || this.enviandoMensaje() || conv.estado === 'CERRADA') return;

    this.errorHumano.set(null);
    this.enviandoMensaje.set(true);
    this.soporteService
      .enviarMensajeUsuario(conv.id, texto)
      .subscribe({
        next: (msg) => {
          this.respuestaUsuario.set('');
          this.conversacionActiva.update((actual) =>
            actual ? { ...actual, mensajes: [...actual.mensajes, msg] } : actual
          );
        },
        error: (err: HttpErrorResponse) => {
          this.errorHumano.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.enviandoMensaje.set(false));
  }

  protected alternarCierreConversacion(): void {
    const conv = this.conversacionActiva();
    if (!conv) return;
    const nuevoEstado: EstadoConversacionSoporte = conv.estado === 'CERRADA' ? 'ABIERTA' : 'CERRADA';
    this.soporteService.cambiarEstadoConversacion(conv.id, nuevoEstado).subscribe({
      next: () => {
        this.abrirConversacion(conv.id);
        this.cargarMisConversaciones();
      },
      error: (err: HttpErrorResponse) => {
        this.errorHumano.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected estadoKey(estado: EstadoConversacionSoporte): TranslationKey {
    if (estado === 'EN_ATENCION') return 'support.statusInProgress';
    if (estado === 'CERRADA') return 'support.statusClosed';
    return 'support.statusOpen';
  }

  private iniciarPolling(): void {
    this.detenerPolling();
    this.pollTimer = setInterval(() => {
      const activa = this.conversacionActiva();
      if (activa && activa.estado !== 'CERRADA') {
        this.abrirConversacion(activa.id, true);
      }
    }, 8000);
  }

  private detenerPolling(): void {
    if (this.pollTimer) {
      clearInterval(this.pollTimer);
      this.pollTimer = undefined;
    }
  }
}
