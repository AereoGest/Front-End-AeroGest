import { Component, ElementRef, HostListener, OnInit, computed, inject, input, output, signal, viewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DocumentoLegal, TipoDocumentoLegal } from '../../Models/Soporte';
import { SoporteService } from '../../services/soporte-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { formatearFechaHoraArg } from '../../utils/fechas.util';

export interface ResultadoAceptacionLegal {
  versionTerminos: number | null;
  versionPrivacidad: number | null;
}

@Component({
  selector: 'app-modal-legal',
  standalone: true,
  imports: [CommonModule, TranslatePipe],
  templateUrl: './modal-legal.html',
  styleUrl: './modal-legal.css',
})
export class ModalLegalComponent implements OnInit {
  private readonly soporteService = inject(SoporteService);
  private readonly scrollBox = viewChild<ElementRef<HTMLDivElement>>('scrollBox');

  readonly abierto = input<boolean>(false);
  readonly modoAceptacion = input<boolean>(false);
  readonly obligatorio = input<boolean>(false);
  readonly tabInicial = input<TipoDocumentoLegal>('TERMINOS_CONDICIONES');
  readonly documentosExternos = input<DocumentoLegal[] | null>(null);

  readonly cerrar = output<void>();
  readonly aceptado = output<ResultadoAceptacionLegal>();

  protected readonly documentos = signal<DocumentoLegal[]>([]);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly tabActiva = signal<TipoDocumentoLegal>('TERMINOS_CONDICIONES');
  protected readonly leidos = signal<Set<TipoDocumentoLegal>>(new Set());
  protected readonly guardando = signal(false);

  protected readonly formatearFecha = formatearFechaHoraArg;

  protected readonly docTerminos = computed(
    () => this.listaActiva().find((d) => d.tipo === 'TERMINOS_CONDICIONES') ?? null
  );
  protected readonly docPrivacidad = computed(
    () => this.listaActiva().find((d) => d.tipo === 'POLITICA_PRIVACIDAD') ?? null
  );
  protected readonly listaActiva = computed(() => {
    const ext = this.documentosExternos();
    return ext && ext.length > 0 ? ext : this.documentos();
  });

  protected readonly documentoActual = computed(
    () =>
      this.listaActiva().find((d) => d.tipo === this.tabActiva()) ??
      this.listaActiva()[0] ??
      null
  );

  protected readonly todosLeidos = computed(() => {
    const lista = this.listaActiva();
    if (lista.length === 0) return false;
    const set = this.leidos();
    return lista.every((d) => set.has(d.tipo));
  });

  ngOnInit(): void {
    this.tabActiva.set(this.tabInicial());
    if (!this.documentosExternos()?.length) {
      this.cargarDocumentos();
    }
  }

  protected cargarDocumentos(): void {
    this.cargando.set(true);
    this.error.set('');
    this.soporteService
      .obtenerDocumentosLegalesVigentes()
      .subscribe({
        next: (docs) => {
          this.documentos.set(docs ?? []);
          this.verificarScrollInicial();
        },
        error: () => this.error.set('legal.loadError'),
      })
      .add(() => this.cargando.set(false));
  }

  protected seleccionarTab(tipo: TipoDocumentoLegal): void {
    this.tabActiva.set(tipo);
    setTimeout(() => {
      const el = this.scrollBox()?.nativeElement;
      if (el) {
        el.scrollTop = 0;
        this.evaluarScroll(el);
      }
    }, 30);
  }

  protected onScrollContenido(evento: Event): void {
    const el = evento.target as HTMLDivElement;
    this.evaluarScroll(el);
  }

  private verificarScrollInicial(): void {
    setTimeout(() => {
      const el = this.scrollBox()?.nativeElement;
      if (el) this.evaluarScroll(el);
    }, 80);
  }

  private evaluarScroll(el: HTMLDivElement): void {
    const doc = this.documentoActual();
    if (!doc) return;
    const llegoAlFinal = el.scrollHeight <= el.clientHeight + 24 || el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
    if (llegoAlFinal && !this.leidos().has(doc.tipo)) {
      this.leidos.update((set) => new Set(set).add(doc.tipo));
    }
  }

  protected marcarActualLeido(): void {
    const doc = this.documentoActual();
    if (!doc) return;
    this.leidos.update((set) => new Set(set).add(doc.tipo));
    // Si hay otro documento pendiente en la pestaña alternativa, guiar al usuario
    const pendiente = this.listaActiva().find((d) => !this.leidos().has(d.tipo));
    if (pendiente) {
      this.seleccionarTab(pendiente.tipo);
    }
  }

  protected confirmarAceptacion(): void {
    if (!this.todosLeidos()) return;
    this.aceptado.emit({
      versionTerminos: this.docTerminos()?.version ?? null,
      versionPrivacidad: this.docPrivacidad()?.version ?? null,
    });
  }

  protected intentarCerrar(): void {
    if (this.obligatorio()) return;
    this.cerrar.emit();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.abierto() && !this.obligatorio()) {
      this.cerrar.emit();
    }
  }
}
