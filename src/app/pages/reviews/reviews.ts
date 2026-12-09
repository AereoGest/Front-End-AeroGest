import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { httpResource } from '@angular/common/http';
import { form, FormField, max, maxLength, min, required } from '@angular/forms/signals';
import { ReviewsService } from '../../services/reviews-service';
import { environment } from '../../../environments/environment';
import { Review } from '../../Models/Review';
import { DestinoViajado } from '../../Models/DestinoViajado';
import { Orden } from '../../Models/Orden';

@Component({
  imports: [FormField, DatePipe],
  selector: 'app-reviews',
  styleUrl: './reviews.css',
  templateUrl: './reviews.html',
  host: { '(document:keydown.escape)': 'cerrarPanel()' },
})
export class Reviews {
  private service = inject(ReviewsService);
  private api = environment.apiUrl
  readonly maxFotos = 5;
  readonly maxBytes = 5 * 1024 * 1024;

  destinos = httpResource<Destino[]>(() => `${this.api}/reviews/destinos`);
  misDestinosRes = httpResource<DestinoViajado[]>(() => `${this.api}/reviews/mis-destinos-viajados`);
  reviewsRes = httpResource<Review[]>(() => `${this.api}/reviews/todas`);
  estrellasOpciones = [1, 2, 3, 4, 5];

  todosDestinos = computed(() => (this.destinos.hasValue() ? this.destinos.value() : []));
  misDestinos = computed(() => (this.misDestinosRes.hasValue() ? this.misDestinosRes.value() : []));
  puedeOpinar = computed(() => this.misDestinosRes.hasValue());
  
  readonly opcionesOrden: { valor: Orden; texto: string }[] = [
    { valor: 'recientes', texto: 'Últimas opiniones' },
    { valor: 'antiguas', texto: 'Más viejas' },
    { valor: 'mayor', texto: 'Por estrellas (mayor)' },
    { valor: 'menor', texto: 'Por estrellas (menor)' },
  ];
  orden = signal<Orden>('recientes');
  menuFiltro = signal(false);
  tituloOrden = computed(
    () => this.opcionesOrden.find(o => o.valor === this.orden())?.texto ?? ''
  );

  elegirOrden(o: Orden) {
    this.orden.set(o);
    this.menuFiltro.set(false);
  }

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
    this.destinoFiltro.set(null); 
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

  estrellaOpciones = [1, 2, 3, 4, 5];
  model = signal({ puntuacion: 0, comentario: '' });
  reviewForm = form(this.model, (p) => {
    required(p.puntuacion);
    min(p.puntuacion, 1);
    max(p.puntuacion, 5);
    maxLength(p.comentario, 1000);
  });

  fotos = signal<File[]>([]);
  previews = signal<string[]>([]);
  error = signal('');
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
    this.error.set('');
    this.enviando.set(false);
  }

  elegirPuntuacion(n: number) {
    this.model.update(m => ({ ...m, puntuacion: n }));
  }

  onFotos(e: Event) {
    const input = e.target as HTMLInputElement;
    const nuevas = Array.from(input.files ?? []);
    input.value = ''; 
    const actuales = this.fotos();
    const validas = nuevas.filter(n =>
      n.size <= this.maxBytes &&
      !actuales.some(a => a.name === n.name && a.size === n.size && a.lastModified === n.lastModified)
    );

    const total = [...actuales, ...validas];
    this.error.set(
      nuevas.some(n => n.size > this.maxBytes) ? 'Cada foto puede pesar hasta 5 MB.' :
      total.length > this.maxFotos ? `Podés subir hasta ${this.maxFotos} fotos.` : ''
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

    this.enviando.set(true);
    this.error.set('');

    const { puntuacion, comentario } = this.model();
    this.service.crear(destino.id, puntuacion, comentario, this.fotos()).subscribe({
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
          this.error.set('Ya dejaste una review para este destino.');
        } else if (err.status === 403) {
          this.error.set('Solo podés opinar de destinos a los que ya viajaste.');
        } else {
          this.error.set('No se pudo publicar la review. Probá de nuevo.');
        }
      },
    });
  }

}
