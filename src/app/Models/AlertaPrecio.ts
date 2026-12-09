export interface AlertaPrecio {
  id: number;
  vueloId: number;
  origenCiudad: string;
  origenIata: string;
  destinoCiudad: string;
  destinoIata: string;
  rutaVuelo: string;
  fechaSalida: string;
  horaSalida: string;
  horaLlegada: string;
  escala: boolean;
  estadoVuelo: string;
  precioActual: number;
  precioReferencia: number;
  precioObjetivo: number | null;
  diferenciaPrecio: number;
  activa: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export interface AlertaPrecioRequest {
  precioObjetivo?: number | null;
  activa?: boolean;
}
