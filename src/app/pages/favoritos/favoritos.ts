import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe, CurrencyPipe } from '@angular/common';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { Vuelo } from '../../Models/Vuelo';
import { Favorito } from '../../Models/Favorito';
import { ClaseVuelo } from '../../Models/Carrito';
import { CarritoService } from '../../services/carritoService';
import { FavoritoService } from '../../services/favorito-service';
import { I18nService } from '../../services/i18n';
import { formatearFechaArg } from '../../utils/fechas.util';

@Component({
  selector: 'app-favoritos',
  standalone: true,
  imports: [CommonModule, DatePipe, CurrencyPipe, TranslatePipe],
  templateUrl: './favoritos.html',
  styleUrl: './favoritos.css'
})
export class Favoritos implements OnInit {

  private favoritoService = inject(FavoritoService);
  private carritoService = inject(CarritoService);
  private i18n = inject(I18nService);
  protected router = inject(Router);
  protected readonly formatearFecha = formatearFechaArg;

  // Estado de la pantalla
  favoritos = signal<Favorito[]>([]);
  vuelos = signal<(Vuelo | null)[]>([]);
  cargando = signal(true);
  mensaje = signal('');
  tipoMensaje = signal<'success' | 'error'>('success');

  /** Id del vuelo que se está mandando al carrito, para deshabilitar su botón. */
  agregandoId = signal<number | null>(null);

  private readonly claseDefault = 'ECONOMICA' as ClaseVuelo;

  ngOnInit(): void {
    this.cargarFavoritos();
  }

  async cargarFavoritos(): Promise<void> {
    this.cargando.set(true);

    try {
      const { favoritos, vuelos } = await firstValueFrom(
        this.favoritoService.obtenerFavoritosConVuelos()
      );
      this.favoritos.set(favoritos);
      this.vuelos.set(vuelos);

    } catch (error: any) {
      this.mostrarError(error, 'favorites.messages.loadError');
    } finally {
      this.cargando.set(false);
    }
  }

  protected esDisponible(fav: Favorito, vuelo: Vuelo | null): boolean {
    if (!vuelo) return false;
    if (fav.disponible !== undefined) return fav.disponible;
    return vuelo.estado === 'PROGRAMADO' || vuelo.estado === 'REPROGRAMADO';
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

  protected precioFinal(fav: Favorito, vuelo: Vuelo | null): number {
    if (fav.precioFinal != null && fav.precioFinal > 0) return fav.precioFinal;
    return vuelo?.precioVuelo ?? 0;
  }

  protected precioOriginal(fav: Favorito, vuelo: Vuelo | null): number {
    return fav.precioOriginal ?? vuelo?.precioVuelo ?? 0;
  }

  protected tieneDescuento(fav: Favorito): boolean {
    return (fav.porcentajeDescuento ?? 0) > 0;
  }

  async eliminarFavorito(favoritoId: number): Promise<void> {
    try {
      await firstValueFrom(this.favoritoService.eliminarFavorito(favoritoId));

      const indice = this.favoritos().findIndex(f => f.id === favoritoId);
      this.favoritos.update(lista => lista.filter((_, i) => i !== indice));
      this.vuelos.update(lista => lista.filter((_, i) => i !== indice));

      this.mostrarExito('favorites.messages.removed');

    } catch (error: any) {
      this.mostrarError(error, 'favorites.messages.removeError');
    }
  }

  async agregarAlCarrito(vueloId: number): Promise<void> {
    this.agregandoId.set(vueloId);

    try {
      await firstValueFrom(
        this.carritoService.agregarItem(vueloId, 1, this.claseDefault)
      );
      this.mostrarExito('favorites.messages.addedToCart');

    } catch (error: any) {
      this.mostrarError(error, 'favorites.messages.cartError');
    } finally {
      this.agregandoId.set(null);
    }
  }

  private mostrarExito(clave: string): void {
    this.mensaje.set(clave);
    this.tipoMensaje.set('success');
  }

  private mostrarError(error: any, claveDefault: string): void {
    this.mensaje.set(error?.error?.message || claveDefault);
    this.tipoMensaje.set('error');
  }
}