import { Component, OnDestroy, computed, inject, signal } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { form, FormField, max, maxLength, min, required } from '@angular/forms/signals';
import { ReviewsService } from '../../services/reviews-service';
import { environment } from '../../../environments/environment';
import { Review } from '../../Models/Review';
import { Destino } from '../../Models/Destino';
import { DestinoViajado } from '../../Models/DestinoViajado';
import { Orden } from '../../Models/Orden';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { Auth } from '../../services/auth';
import { webpCloudinaryUrl } from '../../utils/validaciones.util';
import { formatearFechaArg } from '../../utils/fechas.util';

type ClaveTraduccion = Parameters<I18nService['t']>[0];
type ParamsTraduccion = Parameters<I18nService['t']>[1];

interface MensajeError {
  clave: ClaveTraduccion;
  params?: ParamsTraduccion;
}

@Component({
  imports: [FormField, TranslatePipe],
  selector: 'app-reviews',
  styleUrl: './reviews.css',
  templateUrl: './reviews.html',
  host: {
    '(document:keydown.escape)': 'onEscape()',
    '(document:keydown.arrowleft)': 'onArrowLeft()',
    '(document:keydown.arrowright)': 'onArrowRight()',
  },
})
export class Reviews implements OnDestroy {
  private service = inject(ReviewsService);
  private api = environment.apiUrl
  protected readonly i18n = inject(I18nService);
  private readonly auth = inject(Auth); 

  readonly maxFotos = 5;
  readonly maxBytes = 5 * 1024 * 1024;
  private readonly tiposPermitidos = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/avif']);

  // ===== Datos =====
  destinos = httpResource<Destino[]>(() => `${this.api}/reviews/destinos`);
  misDestinosRes = httpResource<DestinoViajado[]>(() =>
    this.auth.usuarioAutenticado() ? `${this.api}/reviews/mis-destinos-viajados` : undefined
  );
  reviewsRes = httpResource<Review[]>(() => `${this.api}/reviews/todas`);

  todosDestinos = computed(() => (this.destinos.hasValue() ? this.destinos.value() : []));
  misDestinos = computed(() => (this.misDestinosRes.hasValue() ? this.misDestinosRes.value() : []));
  // Sin sesión no consulta el endpoint protegido ni muestra el botón "Subí tu opinión"
  puedeOpinar = computed(() => this.auth.usuarioAutenticado() && this.misDestinosRes.hasValue());

  // ===== Visor integrado de imágenes (Lightbox) =====
  lightboxFotos = signal<string[]>([]);
  lightboxIndice = signal(0);
  lightboxAbierto = computed(() => this.lightboxFotos().length > 0);
  lightboxFotoActual = computed(() => {
    const lista = this.lightboxFotos();
    const idx = this.lightboxIndice();
    return lista[idx] ? webpCloudinaryUrl(lista[idx]) : '';
  });

  ngOnDestroy(): void {
    this.previews().forEach(url => URL.revokeObjectURL(url));
    clearTimeout(this.toastTimer);
  }

  webpUrl(url: string): string {
    return webpCloudinaryUrl(url);
  }

  abrirLightbox(fotos: string[], indice: number): void {
    if (!fotos?.length) return;
    this.lightboxFotos.set(fotos);
    this.lightboxIndice.set(Math.max(0, Math.min(indice, fotos.length - 1)));
  }

  cerrarLightbox(): void {
    this.lightboxFotos.set([]);
    this.lightboxIndice.set(0);
  }

  lightboxAnterior(): void {
    const total = this.lightboxFotos().length;
    if (total <= 1) return;
    this.lightboxIndice.update(i => (i - 1 + total) % total);
  }

  lightboxSiguiente(): void {
    const total = this.lightboxFotos().length;
    if (total <= 1) return;
    this.lightboxIndice.update(i => (i + 1) % total);
  }

  onArrowLeft(): void {
    if (this.lightboxAbierto()) this.lightboxAnterior();
  }

  onArrowRight(): void {
    if (this.lightboxAbierto()) this.lightboxSiguiente();
  }

  // ===== Orden =====
  readonly opcionesOrden: { valor: Orden; clave: ClaveTraduccion }[] = [
    { valor: 'recientes', clave: 'reviews.sortRecent' },
    { valor: 'antiguas', clave: 'reviews.sortOldest' },
    { valor: 'mayor', clave: 'reviews.sortHighest' },
    { valor: 'menor', clave: 'reviews.sortLowest' },
  ];
  orden = signal<Orden>('recientes');
  menuFiltro = signal(false);
  tituloOrden = computed<ClaveTraduccion>(
    () => this.opcionesOrden.find(o => o.valor === this.orden())?.clave ?? 'reviews.sortRecent'
  );

  elegirOrden(o: Orden) {
    this.orden.set(o);
    this.menuFiltro.set(false);
  }

  // ===== Buscador de destino con autocompletado =====
  busqueda = signal('');
  destinoFiltro = signal<Destino | null>(null);
  mostrarSugerencias = signal(false);

  private normalizar(s: string) {
    return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  }

  etiqueta(d: Destino) {
    return `${d.ciudad}, ${d.pais} (${d.nombre})`;
  }

  sugerencias = computed(() => {
    const terminos = this.normalizar(this.busqueda().trim()).split(/\s+/).filter(Boolean);
    if (terminos.length === 0) return [];
    return this.todosDestinos()
      .filter(d => {
        const texto = this.normalizar(`${d.ciudad} ${d.pais} ${d.nombre}`);
        return terminos.every(t => texto.includes(t));
      })
      .slice(0, 6);
  });

  onBusqueda(valor: string) {
    this.busqueda.set(valor);
    this.destinoFiltro.set(null); // mientras escribe, vuelve a verse todo
    this.mostrarSugerencias.set(true);
  }

  elegirDestinoFiltro(d: Destino) {
    this.destinoFiltro.set(d);
    this.busqueda.set(this.etiqueta(d));
    this.mostrarSugerencias.set(false);
  }

  enterBusqueda() {
    const primera = this.sugerencias()[0];
    if (primera) this.elegirDestinoFiltro(primera);
  }

  limpiarBusqueda() {
    this.busqueda.set('');
    this.destinoFiltro.set(null);
    this.mostrarSugerencias.set(false);
  }

  // ===== Lista: filtrada y ordenada en memoria =====
  reviewsFiltradas = computed(() => {
    const todas = this.reviewsRes.hasValue() ? this.reviewsRes.value() : [];
    const f = this.destinoFiltro();
    const base = f ? todas.filter(r => r.destinoId === f.id) : [...todas];
    const fecha = (r: Review) => Date.parse(r.fecha);

    switch (this.orden()) {
      case 'antiguas':
        return base.sort((a, b) => fecha(a) - fecha(b));
      case 'mayor':
        return base.sort((a, b) => b.puntuacion - a.puntuacion || fecha(b) - fecha(a));
      case 'menor':
        return base.sort((a, b) => a.puntuacion - b.puntuacion || fecha(b) - fecha(a));
      default:
        return base.sort((a, b) => fecha(b) - fecha(a));
    }
  });

  estrellas(n: number) {
    return '★'.repeat(n) + '☆'.repeat(5 - n);
  }

  // ===== Panel "Subí tu opinión" =====
  panelAbierto = signal(false);
  destinoElegido = signal<DestinoViajado | null>(null);

  estrellasOpciones = [1, 2, 3, 4, 5];
  model = signal({ puntuacion: 0, comentario: '' });
  reviewForm = form(this.model, (p) => {
    required(p.puntuacion);
    min(p.puntuacion, 1);
    max(p.puntuacion, 5);
    maxLength(p.comentario, 1000);
  });

  fotos = signal<File[]>([]);
  previews = signal<string[]>([]);
  error = signal<MensajeError | null>(null);
  enviando = signal(false);

  abrirPanel() {
    this.resetFormulario();
    this.panelAbierto.set(true);
  }

  cerrarPanel() {
    if (!this.panelAbierto()) return;
    this.panelAbierto.set(false);
    this.resetFormulario();
  }

  elegirViaje(d: DestinoViajado) {
    if (d.yaOpino) return;
    this.resetFormulario();
    this.destinoElegido.set(d);
  }

  volverALista() {
    this.resetFormulario();
  }

  private resetFormulario() {
    this.destinoElegido.set(null);
    this.model.set({ puntuacion: 0, comentario: '' });
    this.fotos.set([]);
    this.actualizarPreviews();
    this.error.set(null);
    this.enviando.set(false);
  }

  elegirPuntuacion(n: number) {
    this.model.update(m => ({ ...m, puntuacion: n }));
  }

  onFotos(e: Event) {
    const input = e.target as HTMLInputElement;
    const nuevas = Array.from(input.files ?? []);
    input.value = ''; // permite volver a elegir el mismo archivo

    const actuales = this.fotos();
    const tipoInvalido = nuevas.some(n => !this.tiposPermitidos.has((n.type || '').toLowerCase()));
    const tamanoInvalido = nuevas.some(n => n.size > this.maxBytes);

    const validas = nuevas.filter(n =>
      this.tiposPermitidos.has((n.type || '').toLowerCase()) &&
      n.size <= this.maxBytes &&
      !actuales.some(a => a.name === n.name && a.size === n.size && a.lastModified === n.lastModified)
    );

    const total = [...actuales, ...validas];
    this.error.set(
      tipoInvalido
        ? { clave: 'reviews.errorPhotoType' }
        : tamanoInvalido
          ? { clave: 'reviews.errorPhotoSize' }
          : total.length > this.maxFotos
            ? { clave: 'reviews.errorMaxPhotos', params: { max: this.maxFotos } }
            : null
    );

    this.fotos.set(total.slice(0, this.maxFotos));
    this.actualizarPreviews();
  }

  quitarFoto(i: number) {
    this.fotos.update(list => list.filter((_, idx) => idx !== i));
    this.actualizarPreviews();
  }

  private actualizarPreviews() {
    this.previews().forEach(url => URL.revokeObjectURL(url));
    this.previews.set(this.fotos().map(f => URL.createObjectURL(f)));
  }

  enviar() {
    const destino = this.destinoElegido();
    if (!destino || this.enviando() || this.reviewForm().invalid()) return;

    const { puntuacion, comentario } = this.model();
    const comentarioLimpio = (comentario ?? '').trim();
    if (comentarioLimpio.length > 0 && comentarioLimpio.length < 5) {
      this.error.set({ clave: 'reviews.errorCommentMin' });
      return;
    }

    this.enviando.set(true);
    this.error.set(null);

    this.service.crear(destino.id, puntuacion, comentarioLimpio, this.fotos()).subscribe({
      next: () => {
        this.cerrarPanel();
        this.reviewsRes.reload();
        this.misDestinosRes.reload(); // el destino pasa a quedar bloqueado
      },
      error: err => {
        this.enviando.set(false);
        if (err.status === 409) {
          this.misDestinosRes.reload();
          this.destinoElegido.set(null);
          this.error.set({ clave: 'reviews.errorAlready' });
        } else if (err.status === 403) {
          this.error.set({ clave: 'reviews.errorNotTraveled' });
        } else {
          this.error.set({ clave: 'reviews.errorGeneric' });
        }
      },
    });
  }

  formatearFecha(iso: string) {
    return formatearFechaArg(iso);
  }

  etiquetaEstrellas(n: number) {
    return this.i18n.t('reviews.starsOf', { n });
  }

  textoError(e: MensajeError) {
    return this.i18n.t(e.clave, e.params);
  }

  textoAgregarFotos() {
    return this.i18n.t('reviews.addPhotos', { count: this.fotos().length, max: this.maxFotos });
  }

  textoAyudaFotos() {
    return this.i18n.t('reviews.photosHint', { max: this.maxFotos });
  }

  esAdmin = computed(() => this.auth.getRole() === 'ROLE_ADMIN');

  reviewEditando = signal<Review | null>(null);
  quitarComentario = signal(false);
  fotosMarcadas = signal<string[]>([]);
  reviewAEliminar = signal<Review | null>(null);
  procesando = signal(false);
  errorAdmin = signal<MensajeError | null>(null);
  toast = signal<{ texto: string; tipo: 'exito' | 'error' } | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  hayCambios = computed(() => this.quitarComentario() || this.fotosMarcadas().length > 0);

  fotoMarcada(url: string) {
    return this.fotosMarcadas().includes(url);
  }

  abrirEdicion(r: Review) {
    this.quitarComentario.set(false);
    this.fotosMarcadas.set([]);
    this.errorAdmin.set(null);
    this.reviewEditando.set(r);
  }

  cerrarEdicion() {
    if (this.procesando()) return;
    this.reviewEditando.set(null);
  }

  alternarFoto(url: string) {
    this.fotosMarcadas.update(l => (l.includes(url) ? l.filter(u => u !== url) : [...l, url]));
  }

  marcarTodasFotos() {
    this.fotosMarcadas.set([...(this.reviewEditando()?.fotos ?? [])]);
  }

  desmarcarFotos() {
    this.fotosMarcadas.set([]);
  }

  guardarEdicion() {
    const r = this.reviewEditando();
    if (!r || !this.hayCambios() || this.procesando()) return;

    this.procesando.set(true);
    this.errorAdmin.set(null);

    this.service.moderar(r.id, this.quitarComentario(), this.fotosMarcadas()).subscribe({
      next: actualizada => {
        this.reviewsRes.update(list => list?.map(x => (x.id === actualizada.id ? actualizada : x)));
        this.procesando.set(false);
        this.reviewEditando.set(null);
        this.mostrarToast('reviews.toastUpdated', 'exito');
      },
      error: () => {
        this.procesando.set(false);
        this.errorAdmin.set({ clave: 'reviews.errorModerate' });
      },
    });
  }

  pedirEliminar(r: Review) {
    this.errorAdmin.set(null);
    this.reviewAEliminar.set(r);
  }

  cancelarEliminar() {
    if (this.procesando()) return;
    this.reviewAEliminar.set(null);
  }

  confirmarEliminar() {
    const r = this.reviewAEliminar();
    if (!r || this.procesando()) return;

    this.procesando.set(true);
    this.errorAdmin.set(null);

    this.service.eliminar(r.id).subscribe({
      next: () => {
        this.reviewsRes.update(list => list?.filter(x => x.id !== r.id));
        this.misDestinosRes.reload(); 
        this.procesando.set(false);
        this.reviewAEliminar.set(null);
        this.mostrarToast('reviews.toastDeleted', 'exito');
      },
      error: () => {
        this.procesando.set(false);
        this.errorAdmin.set({ clave: 'reviews.errorDelete' });
      },
    });
  }

  textoEliminar() {
    const r = this.reviewAEliminar();
    return r ? this.i18n.t('reviews.deleteDesc', { author: r.autor, destination: r.destino }) : '';
  }

  onEscape() {
    if (this.lightboxAbierto()) this.cerrarLightbox();
    else if (this.reviewAEliminar()) this.cancelarEliminar();
    else if (this.reviewEditando()) this.cerrarEdicion();
    else this.cerrarPanel();
  }

  private mostrarToast(clave: ClaveTraduccion, tipo: 'exito' | 'error') {
    clearTimeout(this.toastTimer);
    this.toast.set({ texto: this.i18n.t(clave), tipo });
    this.toastTimer = setTimeout(() => this.toast.set(null), 4000);
  }
}
