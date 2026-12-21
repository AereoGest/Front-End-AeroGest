import { VueloAlternativo } from './Vuelo';

export interface Favorito {
  id: number;
  vueloId: number;
  fechaAgregado: string;
  disponible?: boolean;
  motivoNoDisponible?: string | null;
  asientosDisponibles?: number | null;
  precioOriginal?: number | null;
  precioFinal?: number | null;
  porcentajeDescuento?: number | null;
  tipoDescuento?: string | null;
  descripcionDescuento?: string | null;
  alternativas?: VueloAlternativo[];
}