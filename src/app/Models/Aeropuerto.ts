export interface Aeropuerto {
  id: number;
  nombre: string;
  codigoIata: string;
  ciudad: string;
  pais: string;
  latitud?: number | null;
  longitud?: number | null;
}

/** Datos que se envían al crear o modificar un aeropuerto (POST / PUT /api/aeropuertos). */
export interface AeropuertoRequest {
  nombre: string;
  codigoIata: string;
  ciudad: string;
  pais: string;
  latitud?: number | null;
  longitud?: number | null;
}