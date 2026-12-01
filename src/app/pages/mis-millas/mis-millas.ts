import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HttpErrorResponse } from '@angular/common/http';
import { Millas, MovimientoMillas, TipoMovimientoMillas } from '../../Models/Millas';
import { MillasService } from '../../services/millas-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import type { TranslationKey } from '../../i18n/es';

/** SCRUM-75: saldo de millas e historial de movimientos. */
@Component({
  selector: 'app-millas',
  standalone: true,
  imports: [RouterLink, TranslatePipe],
  templateUrl: './mis-millas.html',
  styleUrl: './mis-millas.css',
})
export class MisMillas implements OnInit {
  private readonly millasService = inject(MillasService);
  protected readonly i18n = inject(I18nService);

  protected readonly millas = signal<Millas | null>(null);
  protected readonly cargando = signal(true);
  protected readonly error = signal('');

  ngOnInit(): void {
    this.cargar();
  }

  protected cargar(): void {
    this.cargando.set(true);
    this.error.set('');
    this.millasService.obtenerMisMillas().subscribe({
      next: (millas) => this.millas.set(millas),
      error: (error: HttpErrorResponse) => this.error.set(error.error?.message || this.i18n.t('miles.loadError')),
    }).add(() => this.cargando.set(false));
  }

  /** Cuántos pesos de descuento valen las millas (1 milla = $1). */
  protected valorEnPesos(m: Millas): string {
    return this.formatearPrecio(m.saldo * m.pesosPorMillaCanjeada);
  }

  protected tipoKey(tipo: TipoMovimientoMillas): TranslationKey {
    return `miles.type.${tipo}` as TranslationKey;
  }

  protected formatearCantidad(m: MovimientoMillas): string {
    const numero = Math.abs(m.cantidad).toLocaleString('es-AR');
    return m.cantidad >= 0 ? `+${numero}` : `−${numero}`;
  }

  protected formatearNumero(valor: number): string {
    return valor.toLocaleString('es-AR');
  }

  protected formatearPrecio(valor: number): string {
    return `$${valor.toLocaleString('es-AR')}`;
  }

  protected formatearFecha(fecha: string): string {
    const locale = this.i18n.currentLang() === 'es' ? 'es-AR' : 'en-US';
    return new Date(fecha).toLocaleString(locale, {
      day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
    });
  }
}
