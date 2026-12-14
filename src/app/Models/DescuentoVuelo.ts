export interface DescuentoVuelo {
  id: number;
  vueloId: number;
  rutaVuelo: string;
  fechaSalidaVuelo: string | null;
  precioOriginal: number;
  precioConDescuento: number;
  porcentaje: number;
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string;
  activo: boolean;
  vigente: boolean;
}

export interface DescuentoVueloRequest {
  vueloId: number;
  porcentaje: number;
  descripcion: string | null;
  fechaInicio: string;
  fechaFin: string;
  activo: boolean;
}
