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
  proveedor: 'ASISTENTE_IA' | 'ASISTENTE_LOCAL' | string;
  sugerirSoporteHumano: boolean;
  sugerencias: string[];
}

export type EstadoClaveIa =
  | 'OPERATIVA'
  | 'RATE_LIMITED'
  | 'SIN_CREDITOS'
  | 'INVALIDA'
  | 'ERROR'
  | 'DESHABILITADA';

export interface OpenRouterApiKey {
  id: number;
  etiqueta: string;
  claveEnmascarada: string;
  activa: boolean;
  prioridad: number;
  estado: EstadoClaveIa;
  ultimoError: string | null;
  ultimoUso: string | null;
  ultimoErrorFecha: string | null;
  cooldownHasta: string | null;
  totalExitos: number;
  totalErrores: number;
  fechaCreacion: string;
  fechaActualizacion: string | null;
}

export interface OpenRouterApiKeyRequest {
  etiqueta: string;
  apiKey?: string;
  prioridad?: number;
  activa?: boolean;
}

export type TipoDocumentoLegal = 'TERMINOS_CONDICIONES' | 'POLITICA_PRIVACIDAD';

export interface DocumentoLegal {
  id: number;
  tipo: TipoDocumentoLegal;
  version: number;
  titulo: string;
  contenido: string;
  activo: boolean;
  fechaPublicacion: string;
  actualizadoPor: string | null;
}

export interface DocumentoLegalRequest {
  titulo: string;
  contenido: string;
}

export interface AceptacionLegalItem {
  tipo: TipoDocumentoLegal;
  versionAceptada: number | null;
  versionVigente: number;
  fechaAceptacion: string | null;
  actualizada: boolean;
}

export interface EstadoLegalUsuario {
  alDia: boolean;
  aceptaciones: AceptacionLegalItem[];
  pendientes: DocumentoLegal[];
}
