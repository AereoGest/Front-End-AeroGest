export type EstadoConversacionSoporte = 'ABIERTA' | 'EN_ATENCION' | 'CERRADA';
export type TipoRemitenteSoporte = 'USUARIO' | 'STAFF' | 'IA' | 'SISTEMA';

export interface SoporteFaq {
  id: number;
  pregunta: string;
  respuesta: string;
  categoria: string;
  palabrasClave: string | null;
  orden: number;
  activa: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export interface SoporteFaqRequest {
  pregunta: string;
  respuesta: string;
  categoria: string;
  palabrasClave?: string | null;
  orden?: number;
  activa?: boolean;
}

export interface SoporteConocimientoIa {
  id: number;
  titulo: string;
  contenido: string;
  activo: boolean;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export interface SoporteConocimientoRequest {
  titulo: string;
  contenido: string;
  activo?: boolean;
}

export interface MensajeSoporte {
  id: number;
  tipoRemitente: TipoRemitenteSoporte;
  remitenteNombre: string;
  contenido: string;
  fechaEnvio: string;
}

export interface ConversacionSoporteResumen {
  id: number;
  asunto: string;
  estado: EstadoConversacionSoporte;
  usuarioEmail: string;
  usuarioNombre: string;
  agenteEmail: string | null;
  agenteNombre: string | null;
  fechaCreacion: string;
  fechaActualizacion: string;
  fechaCierre: string | null;
}

export interface ConversacionSoporteDetalle extends ConversacionSoporteResumen {
  mensajes: MensajeSoporte[];
}

export interface CrearConversacionSoporteRequest {
  asunto: string;
  mensajeInicial: string;
}

export interface TurnoHistorialIa {
  rol: 'user' | 'assistant';
  contenido: string;
}

export interface SoporteIaChatResponse {
  respuesta: string;
  proveedor: 'OPENROUTER' | 'ASISTENTE_LOCAL' | string;
  sugerirSoporteHumano: boolean;
  sugerencias: string[];
}
