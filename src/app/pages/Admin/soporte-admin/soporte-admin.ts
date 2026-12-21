import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { catchError, forkJoin, of } from 'rxjs';
import {
  DocumentoLegal,
  OpenRouterApiKey,
  OpenRouterApiKeyRequest,
  SoporteConocimientoIa,
  SoporteConocimientoRequest,
  SoporteFaq,
  SoporteFaqRequest,
  TipoDocumentoLegal,
} from '../../../Models/Soporte';
import { SoporteService } from '../../../services/soporte-service';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { I18nService } from '../../../services/i18n';
import { formatearFechaHoraArg } from '../../../utils/fechas.util';

@Component({
  selector: 'app-soporte-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, TranslatePipe],
  templateUrl: './soporte-admin.html',
  styleUrl: './soporte-admin.css',
})
export class SoporteAdmin implements OnInit {
  private readonly soporteService = inject(SoporteService);
  protected readonly i18n = inject(I18nService);
  protected readonly formatearFechaHora = formatearFechaHoraArg;

  protected readonly subTab = signal<'faqs' | 'conocimiento' | 'ia-keys' | 'legal'>('faqs');
  protected readonly faqs = signal<SoporteFaq[]>([]);
  protected readonly conocimiento = signal<SoporteConocimientoIa[]>([]);
  protected readonly clavesIa = signal<OpenRouterApiKey[]>([]);
  protected readonly historialLegal = signal<DocumentoLegal[]>([]);
  protected readonly cargando = signal(false);
  protected readonly mensajeExito = signal<string | null>(null);
  protected readonly mensajeError = signal<string | null>(null);

  // Modal FAQ
  protected readonly modalFaqAbierto = signal(false);
  protected readonly editandoFaqId = signal<number | null>(null);
  protected readonly fPregunta = signal('');
  protected readonly fRespuesta = signal('');
  protected readonly fCategoria = signal('General');
  protected readonly fPalabrasClave = signal('');
  protected readonly fOrden = signal(0);
  protected readonly fActiva = signal(true);

  // Modal Conocimiento IA
  protected readonly modalKnAbierto = signal(false);
  protected readonly editandoKnId = signal<number | null>(null);
  protected readonly kTitulo = signal('');
  protected readonly kContenido = signal('');
  protected readonly kActivo = signal(true);

  // Modal Claves IA (múltiples API Keys)
  protected readonly modalKeyAbierto = signal(false);
  protected readonly editandoKeyId = signal<number | null>(null);
  protected readonly keyEtiqueta = signal('');
  protected readonly keyValor = signal('');
  protected readonly keyPrioridad = signal(1);
  protected readonly keyActiva = signal(true);

  // Editor de Documentos Legales versionados (T&C + Privacidad)
  protected readonly tipoLegalSeleccionado = signal<TipoDocumentoLegal>('TERMINOS_CONDICIONES');
  protected readonly legalTitulo = signal('');
  protected readonly legalContenido = signal('');
  protected readonly guardandoLegal = signal(false);

  protected readonly docLegalVigenteActual = computed(() =>
    this.historialLegal().find((d) => d.tipo === this.tipoLegalSeleccionado() && d.activo) ?? null
  );

  protected readonly historialTipoActual = computed(() =>
    this.historialLegal().filter((d) => d.tipo === this.tipoLegalSeleccionado())
  );

  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected cargarTodo(): void {
    this.cargando.set(true);
    forkJoin({
      faqs: this.soporteService.obtenerTodasFaqsAdmin().pipe(catchError(() => of([] as SoporteFaq[]))),
      conocimiento: this.soporteService.obtenerConocimientoAdmin().pipe(catchError(() => of([] as SoporteConocimientoIa[]))),
      claves: this.soporteService.obtenerClavesIaAdmin().pipe(catchError(() => of([] as OpenRouterApiKey[]))),
      legal: this.soporteService.obtenerHistorialLegalAdmin().pipe(catchError(() => of([] as DocumentoLegal[]))),
    })
      .subscribe(({ faqs, conocimiento, claves, legal }) => {
        this.faqs.set(faqs ?? []);
        this.conocimiento.set(conocimiento ?? []);
        this.clavesIa.set(claves ?? []);
        this.historialLegal.set(legal ?? []);
        this.cargarEditorLegalDesdeVigente();
      })
      .add(() => this.cargando.set(false));
  }

  // ── ABM FAQs ──
  protected abrirNuevaFaq(): void {
    this.editandoFaqId.set(null);
    this.fPregunta.set('');
    this.fRespuesta.set('');
    this.fCategoria.set('General');
    this.fPalabrasClave.set('');
    this.fOrden.set(this.faqs().length + 1);
    this.fActiva.set(true);
    this.errorForm.set(null);
    this.modalFaqAbierto.set(true);
  }

  protected abrirEditarFaq(faq: SoporteFaq): void {
    this.editandoFaqId.set(faq.id);
    this.fPregunta.set(faq.pregunta);
    this.fRespuesta.set(faq.respuesta);
    this.fCategoria.set(faq.categoria);
    this.fPalabrasClave.set(faq.palabrasClave ?? '');
    this.fOrden.set(faq.orden ?? 0);
    this.fActiva.set(faq.activa);
    this.errorForm.set(null);
    this.modalFaqAbierto.set(true);
  }

  protected guardarFaq(): void {
    const pregunta = this.fPregunta().trim();
    const respuesta = this.fRespuesta().trim();
    const categoria = this.fCategoria().trim();
    const orden = Number(this.fOrden() ?? 0);

    if (pregunta.length < 5 || respuesta.length < 5 || categoria.length < 2) {
      this.errorForm.set(this.i18n.t('supportAdmin.errMinLengths'));
      return;
    }
    if (!Number.isInteger(orden) || orden < 0) {
      this.errorForm.set(this.i18n.t('supportAdmin.errOrderInvalid'));
      return;
    }

    const req: SoporteFaqRequest = {
      pregunta,
      respuesta,
      categoria,
      palabrasClave: this.fPalabrasClave().trim() || null,
      orden,
      activa: this.fActiva(),
    };

    const id = this.editandoFaqId();
    this.guardando.set(true);
    this.errorForm.set(null);
    const peticion$ = id ? this.soporteService.actualizarFaq(id, req) : this.soporteService.crearFaq(req);
    peticion$
      .subscribe({
        next: (guardada) => {
          if (id) {
            this.faqs.update((l) => l.map((f) => (f.id === id ? guardada : f)));
          } else {
            this.faqs.update((l) => [...l, guardada]);
          }
          this.modalFaqAbierto.set(false);
          this.mostrarExito(this.i18n.t('supportAdmin.saved'));
        },
        error: (err: HttpErrorResponse) => {
          this.errorForm.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.guardando.set(false));
  }

  protected eliminarFaq(faq: SoporteFaq): void {
    this.soporteService.eliminarFaq(faq.id).subscribe({
      next: () => {
        this.faqs.update((l) => l.filter((f) => f.id !== faq.id));
        this.mostrarExito(this.i18n.t('supportAdmin.deleted'));
      },
      error: (err: HttpErrorResponse) => {
        this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  // ── ABM Conocimiento IA ──
  protected abrirNuevoConocimiento(): void {
    this.editandoKnId.set(null);
    this.kTitulo.set('');
    this.kContenido.set('');
    this.kActivo.set(true);
    this.errorForm.set(null);
    this.modalKnAbierto.set(true);
  }

  protected abrirEditarConocimiento(item: SoporteConocimientoIa): void {
    this.editandoKnId.set(item.id);
    this.kTitulo.set(item.titulo);
    this.kContenido.set(item.contenido);
    this.kActivo.set(item.activo);
    this.errorForm.set(null);
    this.modalKnAbierto.set(true);
  }

  protected guardarConocimiento(): void {
    const titulo = this.kTitulo().trim();
    const contenido = this.kContenido().trim();
    if (titulo.length < 3 || contenido.length < 10) {
      this.errorForm.set(this.i18n.t('supportAdmin.errKnowledgeMin'));
      return;
    }

    const req: SoporteConocimientoRequest = {
      titulo,
      contenido,
      activo: this.kActivo(),
    };

    const id = this.editandoKnId();
    this.guardando.set(true);
    this.errorForm.set(null);
    const peticion$ = id
      ? this.soporteService.actualizarConocimiento(id, req)
      : this.soporteService.crearConocimiento(req);

    peticion$
      .subscribe({
        next: (guardado) => {
          if (id) {
            this.conocimiento.update((l) => l.map((c) => (c.id === id ? guardado : c)));
          } else {
            this.conocimiento.update((l) => [guardado, ...l]);
          }
          this.modalKnAbierto.set(false);
          this.mostrarExito(this.i18n.t('supportAdmin.saved'));
        },
        error: (err: HttpErrorResponse) => {
          this.errorForm.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.guardando.set(false));
  }

  protected eliminarConocimiento(item: SoporteConocimientoIa): void {
    this.soporteService.eliminarConocimiento(item.id).subscribe({
      next: () => {
        this.conocimiento.update((l) => l.filter((c) => c.id !== item.id));
        this.mostrarExito(this.i18n.t('supportAdmin.deleted'));
      },
      error: (err: HttpErrorResponse) => {
        this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  // ── ABM Múltiples Claves API IA (OpenRouter failover cifrado en backend) ──
  protected abrirNuevaClaveIa(): void {
    this.editandoKeyId.set(null);
    this.keyEtiqueta.set('');
    this.keyValor.set('');
    this.keyPrioridad.set(this.clavesIa().length + 1);
    this.keyActiva.set(true);
    this.errorForm.set(null);
    this.modalKeyAbierto.set(true);
  }

  protected abrirEditarClaveIa(key: OpenRouterApiKey): void {
    this.editandoKeyId.set(key.id);
    this.keyEtiqueta.set(key.etiqueta);
    this.keyValor.set(''); // Nunca se reexpone la clave real; dejar vacío para conservarla
    this.keyPrioridad.set(key.prioridad);
    this.keyActiva.set(key.activa);
    this.errorForm.set(null);
    this.modalKeyAbierto.set(true);
  }

  protected guardarClaveIa(): void {
    const etiqueta = this.keyEtiqueta().trim();
    const apiKey = this.keyValor().trim();
    const prioridad = Number(this.keyPrioridad() ?? 1);
    const id = this.editandoKeyId();

    if (etiqueta.length < 2) {
      this.errorForm.set(this.i18n.t('supportAdmin.aiKeyLabelErr'));
      return;
    }
    if (!id && apiKey.length < 10) {
      this.errorForm.set(this.i18n.t('supportAdmin.aiKeyValueErr'));
      return;
    }
    if (!Number.isInteger(prioridad) || prioridad < 1 || prioridad > 100) {
      this.errorForm.set(this.i18n.t('supportAdmin.aiKeyPriorityErr'));
      return;
    }

    const req: OpenRouterApiKeyRequest = {
      etiqueta,
      prioridad,
      activa: this.keyActiva(),
      ...(apiKey ? { apiKey } : {}),
    };

    this.guardando.set(true);
    this.errorForm.set(null);
    const peticion$ = id
      ? this.soporteService.actualizarClaveIa(id, req)
      : this.soporteService.crearClaveIa(req);

    peticion$
      .subscribe({
        next: (guardada) => {
          if (id) {
            this.clavesIa.update((l) => l.map((k) => (k.id === id ? guardada : k)));
          } else {
            this.clavesIa.update((l) => [...l, guardada].sort((a, b) => a.prioridad - b.prioridad));
          }
          this.modalKeyAbierto.set(false);
          this.mostrarExito(this.i18n.t('supportAdmin.saved'));
        },
        error: (err: HttpErrorResponse) => {
          this.errorForm.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.guardando.set(false));
  }

  protected toggleClaveIa(key: OpenRouterApiKey): void {
    this.soporteService.cambiarEstadoClaveIa(key.id, !key.activa).subscribe({
      next: (actualizada) => {
        this.clavesIa.update((l) => l.map((k) => (k.id === key.id ? actualizada : k)));
        this.mostrarExito(this.i18n.t('supportAdmin.saved'));
      },
      error: (err: HttpErrorResponse) => {
        this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected eliminarClaveIa(key: OpenRouterApiKey): void {
    this.soporteService.eliminarClaveIa(key.id).subscribe({
      next: () => {
        this.clavesIa.update((l) => l.filter((k) => k.id !== key.id));
        this.mostrarExito(this.i18n.t('supportAdmin.deleted'));
      },
      error: (err: HttpErrorResponse) => {
        this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  // ── Editor de Documentos Legales versionados (T&C / Política de Privacidad) ──
  protected seleccionarTipoLegal(tipo: TipoDocumentoLegal): void {
    this.tipoLegalSeleccionado.set(tipo);
    this.cargarEditorLegalDesdeVigente();
  }

  private cargarEditorLegalDesdeVigente(): void {
    const vigente = this.docLegalVigenteActual();
    this.legalTitulo.set(vigente?.titulo ?? '');
    this.legalContenido.set(vigente?.contenido ?? '');
  }

  protected publicarDocumentoLegal(): void {
    const titulo = this.legalTitulo().trim();
    const contenido = this.legalContenido().trim();
    if (titulo.length < 3 || contenido.length < 20) {
      this.mensajeError.set(this.i18n.t('supportAdmin.legalMinErr'));
      return;
    }

    this.guardandoLegal.set(true);
    this.mensajeError.set(null);
    this.soporteService
      .publicarDocumentoLegal(this.tipoLegalSeleccionado(), { titulo, contenido })
      .subscribe({
        next: (publicado) => {
          this.historialLegal.update((lista) => [
            publicado,
            ...lista.map((d) => (d.tipo === publicado.tipo ? { ...d, activo: false } : d)),
          ]);
          this.mostrarExito(
            this.i18n.t('supportAdmin.legalPublished', { version: String(publicado.version) })
          );
        },
        error: (err: HttpErrorResponse) => {
          this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.guardandoLegal.set(false));
  }

  private mostrarExito(msg: string): void {
    this.mensajeError.set(null);
    this.mensajeExito.set(msg);
    setTimeout(() => this.mensajeExito.set(null), 4000);
  }
}
