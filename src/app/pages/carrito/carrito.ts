import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Observable, catchError, forkJoin, map, of, switchMap } from 'rxjs';
import { Carrito, CarritoItem, CarritoItemRemovido } from '../../Models/Carrito';
import { Vuelo } from '../../Models/Vuelo';
import { CarritoService } from '../../services/carritoService';
import { VueloService } from '../../services/vuelo';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { DescuentoVuelo } from '../../Models/DescuentoVuelo';
import { DescuentoVueloService } from '../../services/descuento-vuelo-service';
import { Auth } from '../../services/auth';
import { calcularMejorDescuentoUnitario } from '../../utils/descuentos.util';
import { formatearFechaArg } from '../../utils/fechas.util';

// El carrito solo trae el id del vuelo; acá se le suman los datos del vuelo para mostrarlos.
interface ItemConVuelo extends CarritoItem {
  vuelo: Vuelo | null;
}

@Component({
  selector: 'app-carrito',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './carrito.html',
  styleUrl: './carrito.css',
})
export class MiCarrito implements OnInit {
  private readonly carritoService = inject(CarritoService);
  private readonly vueloService = inject(VueloService);
  private readonly descuentoService = inject(DescuentoVueloService);
  private readonly auth = inject(Auth);
  protected readonly i18n = inject(I18nService);
  protected readonly formatearFecha = formatearFechaArg;

  protected readonly descuentos = signal<Record<number, DescuentoVuelo>>({});
  protected readonly carrito = signal<Carrito | null>(null);
  protected readonly items = signal<ItemConVuelo[]>([]);
  protected readonly itemsRemovidos = signal<CarritoItemRemovido[]>([]);
  protected readonly cargando = signal(true);
  protected readonly agregandoAltId = signal<number | null>(null);
  protected readonly error = signal('');
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');

  protected readonly subtotalOriginal = computed(() =>
    this.items().reduce((suma, item) => suma + this.precioOriginalUnitario(item) * item.cantidad, 0)
  );

  protected readonly total = computed(() =>
    this.items().reduce((suma, item) => suma + this.subtotalItem(item), 0)
  );

  protected readonly ahorroTotal = computed(() =>
    Math.max(0, Math.round(this.subtotalOriginal() - this.total()))
  );

  ngOnInit(): void {
    this.cargarCarrito();
  }

  protected cargarCarrito(): void {
    this.cargando.set(true);
    this.error.set('');

    forkJoin({
      descuentos: this.descuentoService.obtenerVigentes().pipe(catchError(() => of([] as DescuentoVuelo[]))),
      carrito: this.carritoService.obtenerMiCarrito(),
    })
      .pipe(
        switchMap(({ descuentos, carrito }) => {
          const mapa: Record<number, DescuentoVuelo> = {};
          for (const d of descuentos ?? []) mapa[d.vueloId] = d;
          this.descuentos.set(mapa);
          this.carrito.set(carrito);
          this.itemsRemovidos.set(carrito.itemsRemovidos ?? []);
          return this.agregarDatosDeVuelos(carrito.items ?? []);
        })
      )
      .subscribe({
        next: (items) => this.items.set(items),
        error: (error: HttpErrorResponse) => {
          this.items.set([]);
          this.error.set(error.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.cargando.set(false));
  }

  protected agregarAlternativo(vueloId: number): void {
    this.agregandoAltId.set(vueloId);
    this.limpiarMensajes();
    this.carritoService
      .agregarItem(vueloId, 1, 'ECONOMICA')
      .subscribe({
        next: () => {
          this.mostrarMensaje(this.mensajeExito, this.i18n.t('cart.alternativeAdded'));
          this.cargarCarrito();
        },
        error: (err: HttpErrorResponse) => {
          this.mostrarMensaje(this.mensajeError, err.error?.message || this.i18n.t('common.error'));
        },
      })
      .add(() => this.agregandoAltId.set(null));
  }

  protected etiquetaMotivo(motivo: string | null | undefined): string {
    switch (motivo) {
      case 'CANCELADO':
        return this.i18n.t('availability.cancelled');
      case 'EXPIRADO':
        return this.i18n.t('availability.expired');
      case 'SIN_ASIENTOS':
        return this.i18n.t('availability.noSeats');
      default:
        return this.i18n.t('availability.unavailable');
    }
  }

  /** Máximo de pasajes que se pueden pedir: los asientos libres del vuelo. */
  protected maxPasajes(item: ItemConVuelo): number {
    return item.asientosDisponibles ?? Number.POSITIVE_INFINITY;
  }

  protected puedeSumarPasaje(item: ItemConVuelo): boolean {
    return item.disponible !== false && item.cantidad < this.maxPasajes(item);
  }

  /** Se pidieron más pasajes de los que quedan (por ejemplo, porque otro cliente reservó mientras tanto). */
  protected excedeAsientos(item: ItemConVuelo): boolean {
    return item.cantidad > this.maxPasajes(item);
  }

  protected cambiarCantidad(item: ItemConVuelo, cambio: number): void {
    const nuevaCantidad = item.cantidad + cambio;
    if (nuevaCantidad < 1 || (cambio > 0 && nuevaCantidad > this.maxPasajes(item))) {
      return;
    }

    this.limpiarMensajes();

    this.carritoService.actualizarCantidad(item.id, nuevaCantidad).subscribe({
      next: () => this.cargarCarrito(),
      error: (error: HttpErrorResponse) => {
        this.mostrarMensaje(this.mensajeError, error.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected eliminarItem(item: ItemConVuelo): void {
    this.limpiarMensajes();

    this.carritoService.eliminarItem(item.id).subscribe({
      next: () => {
        this.mostrarMensaje(this.mensajeExito, this.i18n.t('common.success'));
        this.cargarCarrito();
      },
      error: (error: HttpErrorResponse) => {
        this.mostrarMensaje(this.mensajeError, error.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected vaciarCarrito(): void {
    const carrito = this.carrito();
    if (!carrito) {
      return;
    }

    this.limpiarMensajes();

    this.carritoService.vaciar(carrito.id).subscribe({
      next: () => {
        this.mostrarMensaje(this.mensajeExito, this.i18n.t('common.success'));
        this.cargarCarrito();
      },
      error: (error: HttpErrorResponse) => {
        this.mostrarMensaje(this.mensajeError, error.error?.message || this.i18n.t('common.error'));
      },
    });
  }

  protected precioOriginalUnitario(item: ItemConVuelo): number {
    return item.precioOriginal ?? item.vuelo?.precioVuelo ?? 0;
  }

  protected precioUnitarioFinal(item: ItemConVuelo): number {
    if (item.precioFinal != null && item.precioFinal > 0) {
      return item.precioFinal;
    }
    const res = calcularMejorDescuentoUnitario(
      this.precioOriginalUnitario(item),
      this.descuentos()[item.vueloId] ?? null,
      this.auth.esAdmin() || this.auth.esEmpleado()
    );
    return res.precioFinal;
  }

  protected porcentajeDescuentoItem(item: ItemConVuelo): number {
    if (item.porcentajeDescuento != null && item.porcentajeDescuento > 0) {
      return item.porcentajeDescuento;
    }
    const res = calcularMejorDescuentoUnitario(
      this.precioOriginalUnitario(item),
      this.descuentos()[item.vueloId] ?? null,
      this.auth.esAdmin() || this.auth.esEmpleado()
    );
    return res.porcentajeAplicado ?? 0;
  }

  protected subtotalItem(item: ItemConVuelo): number {
    return Math.round(this.precioUnitarioFinal(item) * item.cantidad);
  }

  protected subtotalOriginalItem(item: ItemConVuelo): number {
    return Math.round(this.precioOriginalUnitario(item) * item.cantidad);
  }

  protected formatearPrecio(valor: number): string {
    return `$${Math.round(valor).toLocaleString('es-AR')}`;
  }

  // Pide los datos de cada vuelo del carrito. Si alguno falla, el ítem se muestra igual, sin datos del vuelo.
  private agregarDatosDeVuelos(items: CarritoItem[]): Observable<ItemConVuelo[]> {
    if (items.length === 0) {
      return of([]);
    }

    return forkJoin(
      items.map((item) =>
        this.vueloService.obtenerPorId(item.vueloId).pipe(
          map((vuelo) => ({ ...item, vuelo })),
          catchError(() => of({ ...item, vuelo: null }))
        )
      )
    );
  }

  private mostrarMensaje(mensaje: typeof this.mensajeExito, texto: string): void {
    mensaje.set(texto);
    setTimeout(() => mensaje.set(''), 4000);
  }

  private limpiarMensajes(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
  }
}
