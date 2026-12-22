import { Component, HostListener, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { VueloService } from '../../services/vuelo';
import { Vuelo } from '../../Models/Vuelo';
import { DescuentoVuelo } from '../../Models/DescuentoVuelo';
import { DescuentoVueloService } from '../../services/descuento-vuelo-service';
import { AlertaPrecio } from '../../Models/AlertaPrecio';
import { AlertaPrecioService } from '../../services/alerta-precio-service';
import { CarritoService } from '../../services/carritoService';
import { Auth } from '../../services/auth';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { DatePickerDirective, formatearFechaIsoLocal } from '../../components/date-picker/date-picker';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom } from 'rxjs';
import { calcularMejorDescuentoUnitario, ResultadoDescuentoUnitario } from '../../utils/descuentos.util';
import { formatearDuracionVuelo, formatearFechaArg } from '../../utils/fechas.util';
import { FiltroEntradaDirective } from '../../directives/filtro-entrada';

@Component({
  selector: 'app-vuelos',
  standalone: true,
  imports: [CommonModule, TranslatePipe, DatePickerDirective, FiltroEntradaDirective],
  templateUrl: './vuelos.html',
  styleUrl: './vuelos.css',
})
export class Vuelos implements OnInit {
  private readonly vueloService = inject(VueloService);
  private readonly descuentoVueloService = inject(DescuentoVueloService);
  private readonly alertaPrecioService = inject(AlertaPrecioService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly carritoService = inject(CarritoService);
  private readonly auth = inject(Auth);
  protected readonly i18n = inject(I18nService);
  protected readonly hoy = formatearFechaIsoLocal(new Date());

  protected readonly vuelos = signal<Vuelo[]>([]);
  protected readonly descuentosPorVuelo = signal<Record<number, DescuentoVuelo>>({});
  protected readonly vueloDetalle = signal<Vuelo | null>(null);
  protected readonly cargando = signal(false);
  protected readonly error = signal('');
  protected readonly busquedaRealizada = signal(false);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');
  protected readonly cerrando = signal(false);
  protected readonly origen = signal('');
  protected readonly destino = signal('');
  protected readonly fechaIda = signal('');
  protected readonly orden = signal('');

  private http = inject(HttpClient);
 favoritosIds = signal<number[]>([]);
  protected readonly alertasPorVuelo = signal<Record<number, AlertaPrecio>>({});
  protected readonly alertaModalVuelo = signal<Vuelo | null>(null);
  protected readonly alertaPrecioObjetivo = signal('');
  protected readonly alertaActiva = signal(true);
  protected readonly alertaError = signal('');
  protected readonly alertaGuardando = signal(false);
  // Vuelos que ya están en el carrito: id del vuelo → id del ítem del carrito
  private readonly itemsCarrito = signal<Record<number, number>>({});
  private readonly carritoEnCurso = signal(false);

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      this.origen.set(this.limpiarCiudad(params['origen'] ?? ''));
      this.destino.set(this.limpiarCiudad(params['destino'] ?? ''));
      this.fechaIda.set(params['fecha'] ?? '');
      this.orden.set(params['orden'] ?? '');
      this.cargarDescuentosVigentes();
      this.buscar();
      this.cargarFavoritos();
      this.cargarAlertas();
      this.cargarCarrito();

    });
  }

  protected buscar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.busquedaRealizada.set(true);

    const filtros = {
      origen: this.origen() || undefined,
      destino: this.destino() || undefined,
      fechaSalida: this.fechaIda()
        ? `${this.fechaIda()}T00:00:00`
        : undefined,
    };

    this.vueloService.buscarDisponibles(filtros).subscribe({
      next: (vuelos) => {
        const vigentes = (vuelos ?? []).filter((v) => !this.yaSalio(v));
        if (this.orden() === 'precio') {
          vigentes.sort((a, b) => this.precioEfectivo(a) - this.precioEfectivo(b));
        }
        this.vuelos.set(vigentes);
      },
      error: (error: HttpErrorResponse) => {
        this.vuelos.set([]);
        this.error.set(
          error.error?.message || this.i18n.t('common.error')
        );
      },
    }).add(() => this.cargando.set(false));
  }

  protected onBuscar(event: Event): void {
    event.preventDefault();
    this.router.navigate(['/vuelos'], {
      queryParams: {
        origen: this.origen(),
        destino: this.destino(),
        fecha: this.fechaIda(),
      },
    });
  }

  protected cargarCarrito(): void {
    if (!this.auth.estaAutenticado()) {
      this.itemsCarrito.set({});
      return;
    }
    this.carritoService.obtenerMiCarrito().subscribe({
      next: (carrito) => {
        const items: Record<number, number> = {};
        for (const item of carrito.items ?? []) items[item.vueloId] = item.id;
        this.itemsCarrito.set(items);
      },
      error: () => this.itemsCarrito.set({}),
    });
  }

  protected enCarrito(vueloId: number | string | undefined): boolean {
    return this.itemsCarrito()[Number(vueloId)] !== undefined;
  }

  // Si el vuelo no está en el carrito agrega 1 pasaje en clase económica; si ya está, lo quita.
  protected toggleCarrito(vuelo: Vuelo): void {
    if (!this.auth.estaAutenticado()) {
      this.mostrarMensaje(this.mensajeError, this.i18n.t('nav.login'));
      return;
    }
    if (this.carritoEnCurso()) return;

    const vueloId = Number(vuelo.id);
    const itemId = this.itemsCarrito()[vueloId];
    const onError = (error: HttpErrorResponse) => {
      this.carritoEnCurso.set(false);
      this.mostrarMensaje(this.mensajeError, error.error?.message || this.i18n.t('common.error'));
    };
    this.carritoEnCurso.set(true);

    if (itemId !== undefined) {
      this.carritoService.eliminarItem(itemId).subscribe({
        next: () => {
          this.carritoEnCurso.set(false);
          this.itemsCarrito.update(({ [vueloId]: _, ...resto }) => resto);
          this.mostrarMensaje(this.mensajeExito, this.i18n.t('flights.removedFromCart'));
        },
        error: onError,
      });
      return;
    }

    this.carritoService.agregarItem(vueloId, 1, 'ECONOMICA').subscribe({
      next: (item) => {
        this.carritoEnCurso.set(false);
        this.itemsCarrito.update((items) => ({ ...items, [vueloId]: item.id }));
        this.mostrarMensaje(this.mensajeExito, this.i18n.t('flights.addedToCart'));
      },
      error: onError,
    });
  }

  // Agrega 1 pasaje en clase económica y lleva al carrito (si ya estaba, solo lleva al carrito).
  protected elegirVuelo(vuelo: Vuelo): void {
    if (!this.auth.estaAutenticado()) {
      this.mostrarMensaje(this.mensajeError, this.i18n.t('nav.login'));
      return;
    }
    if (this.enCarrito(vuelo.id)) {
      this.router.navigate(['/carrito']);
      return;
    }

    this.carritoService.agregarItem(Number(vuelo.id), 1, 'ECONOMICA').subscribe({
      next: () => this.router.navigate(['/carrito']),
      error: (error: HttpErrorResponse) => {
        this.mostrarMensaje(this.mensajeError, error.error?.message || this.i18n.t('common.error'));
      }
    });
  }

  protected readonly formatearFecha = formatearFechaArg;

  protected esPersonal(): boolean {
    return this.auth.esAdmin() || this.auth.esEmpleado();
  }

  protected descuentoDe(vuelo: Vuelo): DescuentoVuelo | null {
    if (vuelo.id === undefined) return null;
    return this.descuentosPorVuelo()[Number(vuelo.id)] ?? null;
  }

  protected mejorDescuento(vuelo: Vuelo): ResultadoDescuentoUnitario {
    return calcularMejorDescuentoUnitario(vuelo.precioVuelo, this.descuentoDe(vuelo), this.esPersonal());
  }

  protected precioEfectivo(vuelo: Vuelo): number {
    return this.mejorDescuento(vuelo).precioFinal;
  }

  private cargarDescuentosVigentes(): void {
    this.descuentoVueloService.obtenerVigentes().subscribe({
      next: (lista) => {
        const mapa: Record<number, DescuentoVuelo> = {};
        for (const d of lista ?? []) {
          mapa[d.vueloId] = d;
        }
        this.descuentosPorVuelo.set(mapa);
        if (this.orden() === 'precio' && this.vuelos().length > 0) {
          this.vuelos.update((arr) => [...arr].sort((a, b) => this.precioEfectivo(a) - this.precioEfectivo(b)));
        }
      },
      error: () => this.descuentosPorVuelo.set({}),
    });
  }

  protected formatearHora(hora: string): string {
    return hora ? hora.substring(0, 5) : '';
  }

  protected duracion(vuelo: Vuelo): string {
    return formatearDuracionVuelo(vuelo);
  }
  
  // true si el vuelo ya despegó (fecha + hora de salida anteriores a ahora).
  private yaSalio(vuelo: Vuelo): boolean {
    const salida = new Date(`${vuelo.fechaSalida}T${vuelo.horaSalida}`);
    return salida.getTime() <= Date.now();
  }

  // Los mensajes se muestran como toast y se ocultan solos a los 4 segundos.
  private mostrarMensaje(mensaje: typeof this.mensajeExito, texto: string): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    mensaje.set(texto);
    setTimeout(() => mensaje.set(''), 4000);
  }

  private limpiarCiudad(valor: string): string {
    return valor
      .replace(/\(.*?\)/g, '')
      .replace(/[^a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ' .\-]/g, '')
      .trim()
      .slice(0, 100);
  }

  protected abrirDetalle (vuelo: Vuelo) {
    this.cerrando.set(false);
    this.vueloDetalle.set(vuelo);
  }

  protected cerrarDetalle() {
    if (!this.vueloDetalle() || this.cerrando()) return;
    this.cerrando.set(true);
    setTimeout(() => {
      this.vueloDetalle.set(null);
      this.cerrando.set(false);
    }, 400);
  }

  protected elegirDesdeDetalle(vuelo: Vuelo) {
    this.cerrarDetalle();
    this.elegirVuelo(vuelo);
  }

  protected agregarDesdeDetalle(vuelo: Vuelo) {
    this.toggleCarrito(vuelo);
    this.cerrarDetalle();
  }

  async cargarFavoritos(): Promise<void> {
    if (!this.auth.estaAutenticado()) {
      this.favoritosIds.set([]);
      return;
    }
    try {
      const favoritos = await firstValueFrom(
        this.http.get<any[]>('/api/favoritos')
      );

      this.favoritosIds.set(
        (favoritos ?? []).map(f => f.vueloId)
      );

    } catch (error) {
      this.favoritosIds.set([]);
    }
  }

esFavorito(vueloId: string | number | undefined): boolean {
  if (vueloId === undefined) return false;

  return this.favoritosIds().includes(Number(vueloId));
}

async toggleFavorito(vuelo: any): Promise<void> {

  if (vuelo.id === undefined) return;

  const vueloId = Number(vuelo.id);

  try {

    if (this.esFavorito(vueloId)) {

      // Obtener la lista de favoritos
      const favoritos = await firstValueFrom(
        this.http.get<any[]>('/api/favoritos')
      );

      // Buscar el favorito que corresponde al vuelo
      const favorito = favoritos.find(
        f => Number(f.vueloId) === vueloId
      );

      if (!favorito) return;

      // Eliminar favorito
      await firstValueFrom(
        this.http.delete(`/api/favoritos/${favorito.id}`)
      );

      this.favoritosIds.update(ids =>
        ids.filter(id => id !== vueloId)
      );

      this.mostrarMensaje(this.mensajeExito, this.i18n.t('favorites.messages.removed'));

    } else {

      // Agregar favorito usando el endpoint correcto
      await firstValueFrom(
        this.http.post(
          `/api/favoritos/vuelos/${vueloId}`,
          null
        )
      );

      this.favoritosIds.update(ids => [...ids, vueloId]);

      this.mostrarMensaje(this.mensajeExito, this.i18n.t('flights.addedToFavorites'));
    }

  } catch (error: any) {
    this.mostrarMensaje(
      this.mensajeError,
      error.error?.message || this.i18n.t('common.error')
    );
  }

}

  protected cargarAlertas(): void {
    if (!this.auth.estaAutenticado()) {
      this.alertasPorVuelo.set({});
      return;
    }
    this.alertaPrecioService.obtenerTodas().subscribe({
      next: (lista) => {
        const mapa: Record<number, AlertaPrecio> = {};
        for (const a of lista ?? []) {
          mapa[a.vueloId] = a;
        }
        this.alertasPorVuelo.set(mapa);
      },
      error: () => this.alertasPorVuelo.set({}),
    });
  }

  protected alertaDe(vueloId: string | number | undefined): AlertaPrecio | null {
    if (vueloId === undefined) return null;
    return this.alertasPorVuelo()[Number(vueloId)] ?? null;
  }

  protected tieneAlertaActiva(vueloId: string | number | undefined): boolean {
    return Boolean(this.alertaDe(vueloId)?.activa);
  }

  protected abrirModalAlerta(vuelo: Vuelo): void {
    if (!this.auth.estaAutenticado()) {
      this.mostrarMensaje(this.mensajeError, this.i18n.t('flights.alertLoginRequired'));
      return;
    }
    const existente = this.alertaDe(vuelo.id);
    this.alertaModalVuelo.set(vuelo);
    this.alertaPrecioObjetivo.set(
      existente?.precioObjetivo != null ? String(existente.precioObjetivo) : ''
    );
    this.alertaActiva.set(existente ? existente.activa : true);
    this.alertaError.set('');
  }

  protected cerrarModalAlerta(): void {
    if (this.alertaGuardando()) return;
    this.alertaModalVuelo.set(null);
    this.alertaError.set('');
  }

  protected guardarAlerta(): void {
    const vuelo = this.alertaModalVuelo();
    if (!vuelo || vuelo.id === undefined) return;
    this.alertaError.set('');

    const rawObjetivo = this.alertaPrecioObjetivo().trim();
    let precioObjetivo: number | null = null;
    if (rawObjetivo !== '') {
      const parsed = Number(rawObjetivo);
      if (Number.isNaN(parsed) || parsed <= 0) {
        this.alertaError.set(this.i18n.t('flights.alertTargetInvalid'));
        return;
      }
      precioObjetivo = parsed;
    }

    const vueloId = Number(vuelo.id);
    this.alertaGuardando.set(true);
    this.alertaPrecioService
      .crearOActualizar(vueloId, { precioObjetivo, activa: this.alertaActiva() })
      .subscribe({
        next: (guardada) => {
          this.alertasPorVuelo.update((mapa) => ({ ...mapa, [guardada.vueloId]: guardada }));
          this.alertaModalVuelo.set(null);
          this.mostrarMensaje(this.mensajeExito, this.i18n.t('flights.alertSaved'));
        },
        error: (err: HttpErrorResponse) => {
          this.alertaError.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.alertaGuardando.set(false));
  }

  protected eliminarAlertaActual(): void {
    const vuelo = this.alertaModalVuelo();
    if (!vuelo || vuelo.id === undefined) return;
    const existente = this.alertaDe(vuelo.id);
    if (!existente) return;

    this.alertaGuardando.set(true);
    this.alertaPrecioService
      .eliminar(existente.id)
      .subscribe({
        next: () => {
          this.alertasPorVuelo.update((mapa) => {
            const copia = { ...mapa };
            delete copia[existente.vueloId];
            return copia;
          });
          this.alertaModalVuelo.set(null);
          this.mostrarMensaje(this.mensajeExito, this.i18n.t('flights.alertDeleted'));
        },
        error: (err: HttpErrorResponse) => {
          this.alertaError.set(err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.alertaGuardando.set(false));
  }

  @HostListener('document:keydown.escape')
  onEscape() {
    if (this.alertaModalVuelo()) {
      this.cerrarModalAlerta();
      return;
    }
    this.cerrarDetalle();
  }
}