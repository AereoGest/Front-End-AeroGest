import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import {
  SoporteConocimientoIa,
  SoporteConocimientoRequest,
  SoporteFaq,
  SoporteFaqRequest,
} from '../../../Models/Soporte';
import { SoporteService } from '../../../services/soporte-service';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { I18nService } from '../../../services/i18n';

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

  protected readonly subTab = signal<'faqs' | 'conocimiento'>('faqs');
  protected readonly faqs = signal<SoporteFaq[]>([]);
  protected readonly conocimiento = signal<SoporteConocimientoIa[]>([]);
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

  protected readonly guardando = signal(false);
  protected readonly errorForm = signal<string | null>(null);

  ngOnInit(): void {
    this.cargarTodo();
  }

  protected cargarTodo(): void {
    this.cargando.set(true);
    this.soporteService.obtenerTodasFaqsAdmin().subscribe({
      next: (lista) => this.faqs.set(lista ?? []),
      error: () => this.faqs.set([]),
    });
    this.soporteService
      .obtenerConocimientoAdmin()
      .subscribe({
        next: (lista) => this.conocimiento.set(lista ?? []),
        error: () => this.conocimiento.set([]),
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
    if (!this.fPregunta().trim() || !this.fRespuesta().trim() || !this.fCategoria().trim()) {
      this.errorForm.set(this.i18n.t('support.errRequired'));
      return;
    }

    const req: SoporteFaqRequest = {
      pregunta: this.fPregunta().trim(),
      respuesta: this.fRespuesta().trim(),
      categoria: this.fCategoria().trim(),
      palabrasClave: this.fPalabrasClave().trim() || null,
      orden: Number(this.fOrden() ?? 0),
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
    if (!this.kTitulo().trim() || !this.kContenido().trim()) {
      this.errorForm.set(this.i18n.t('support.errRequired'));
      return;
    }

    const req: SoporteConocimientoRequest = {
      titulo: this.kTitulo().trim(),
      contenido: this.kContenido().trim(),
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

  private mostrarExito(msg: string): void {
    this.mensajeError.set(null);
    this.mensajeExito.set(msg);
    setTimeout(() => this.mensajeExito.set(null), 4000);
  }
}
