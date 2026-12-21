import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ConversacionSoporteDetalle,
  ConversacionSoporteResumen,
  CrearConversacionSoporteRequest,
  DocumentoLegal,
  DocumentoLegalRequest,
  EstadoConversacionSoporte,
  EstadoLegalUsuario,
  MensajeSoporte,
  OpenRouterApiKey,
  OpenRouterApiKeyRequest,
  SoporteConocimientoIa,
  SoporteConocimientoRequest,
  SoporteFaq,
  SoporteFaqRequest,
  SoporteIaChatResponse,
  TipoDocumentoLegal,
  TurnoHistorialIa,
} from '../Models/Soporte';

@Injectable({
  providedIn: 'root',
})
export class SoporteService {
  private readonly baseUrl = `${environment.apiUrl}/soporte`;

  constructor(private http: HttpClient) {}

  // ── Público ──
  obtenerFaqsActivas(): Observable<SoporteFaq[]> {
    return this.http.get<SoporteFaq[]>(`${this.baseUrl}/faqs`);
  }

  consultarIa(mensaje: string, historial: TurnoHistorialIa[] = []): Observable<SoporteIaChatResponse> {
    return this.http.post<SoporteIaChatResponse>(`${this.baseUrl}/ia/chat`, { mensaje, historial });
  }

  // ── Chat humano (usuario autenticado) ──
  crearConversacion(req: CrearConversacionSoporteRequest): Observable<ConversacionSoporteDetalle> {
    return this.http.post<ConversacionSoporteDetalle>(`${this.baseUrl}/conversaciones`, req);
  }

  obtenerMisConversaciones(): Observable<ConversacionSoporteResumen[]> {
    return this.http.get<ConversacionSoporteResumen[]>(`${this.baseUrl}/conversaciones/mias`);
  }

  obtenerConversacion(id: number): Observable<ConversacionSoporteDetalle> {
    return this.http.get<ConversacionSoporteDetalle>(`${this.baseUrl}/conversaciones/${id}`);
  }

  enviarMensajeUsuario(conversacionId: number, contenido: string): Observable<MensajeSoporte> {
    return this.http.post<MensajeSoporte>(`${this.baseUrl}/conversaciones/${conversacionId}/mensajes`, { contenido });
  }

  cambiarEstadoConversacion(
    conversacionId: number,
    estado: EstadoConversacionSoporte
  ): Observable<ConversacionSoporteResumen> {
    return this.http.patch<ConversacionSoporteResumen>(`${this.baseUrl}/conversaciones/${conversacionId}/estado`, {
      estado,
    });
  }

  // ── Staff (EMPLEADO / ADMIN) ──
  obtenerConversacionesStaff(estado?: EstadoConversacionSoporte | ''): Observable<ConversacionSoporteResumen[]> {
    const params = estado ? new HttpParams().set('estado', estado) : undefined;
    return this.http.get<ConversacionSoporteResumen[]>(`${this.baseUrl}/staff/conversaciones`, { params });
  }

  tomarConversacion(conversacionId: number): Observable<ConversacionSoporteDetalle> {
    return this.http.post<ConversacionSoporteDetalle>(`${this.baseUrl}/staff/conversaciones/${conversacionId}/tomar`, {});
  }

  responderStaff(conversacionId: number, contenido: string): Observable<MensajeSoporte> {
    return this.http.post<MensajeSoporte>(`${this.baseUrl}/staff/conversaciones/${conversacionId}/responder`, {
      contenido,
    });
  }

  // ── Admin: ABM de FAQs y Conocimiento IA ──
  obtenerTodasFaqsAdmin(): Observable<SoporteFaq[]> {
    return this.http.get<SoporteFaq[]>(`${this.baseUrl}/admin/faqs`);
  }

  crearFaq(req: SoporteFaqRequest): Observable<SoporteFaq> {
    return this.http.post<SoporteFaq>(`${this.baseUrl}/admin/faqs`, req);
  }

  actualizarFaq(id: number, req: SoporteFaqRequest): Observable<SoporteFaq> {
    return this.http.put<SoporteFaq>(`${this.baseUrl}/admin/faqs/${id}`, req);
  }

  eliminarFaq(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/admin/faqs/${id}`);
  }

  obtenerConocimientoAdmin(): Observable<SoporteConocimientoIa[]> {
    return this.http.get<SoporteConocimientoIa[]>(`${this.baseUrl}/admin/conocimiento`);
  }

  crearConocimiento(req: SoporteConocimientoRequest): Observable<SoporteConocimientoIa> {
    return this.http.post<SoporteConocimientoIa>(`${this.baseUrl}/admin/conocimiento`, req);
  }

  actualizarConocimiento(id: number, req: SoporteConocimientoRequest): Observable<SoporteConocimientoIa> {
    return this.http.put<SoporteConocimientoIa>(`${this.baseUrl}/admin/conocimiento/${id}`, req);
  }

  eliminarConocimiento(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/admin/conocimiento/${id}`);
  }

  // ── Admin: Gestión de múltiples API Keys de IA ──
  obtenerClavesIaAdmin(): Observable<OpenRouterApiKey[]> {
    return this.http.get<OpenRouterApiKey[]>(`${this.baseUrl}/admin/ia-keys`);
  }

  crearClaveIa(req: OpenRouterApiKeyRequest): Observable<OpenRouterApiKey> {
    return this.http.post<OpenRouterApiKey>(`${this.baseUrl}/admin/ia-keys`, req);
  }

  actualizarClaveIa(id: number, req: OpenRouterApiKeyRequest): Observable<OpenRouterApiKey> {
    return this.http.put<OpenRouterApiKey>(`${this.baseUrl}/admin/ia-keys/${id}`, req);
  }

  cambiarEstadoClaveIa(id: number, activa: boolean): Observable<OpenRouterApiKey> {
    return this.http.patch<OpenRouterApiKey>(`${this.baseUrl}/admin/ia-keys/${id}/activa`, { activa });
  }

  eliminarClaveIa(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/admin/ia-keys/${id}`);
  }

  // ── Documentos legales (público, usuario y admin) ──
  obtenerDocumentosLegalesVigentes(): Observable<DocumentoLegal[]> {
    return this.http.get<DocumentoLegal[]>(`${environment.apiUrl}/legal/vigentes`);
  }

  obtenerEstadoLegalUsuario(): Observable<EstadoLegalUsuario> {
    return this.http.get<EstadoLegalUsuario>(`${environment.apiUrl}/legal/estado`);
  }

  aceptarDocumentosLegales(versionTerminos?: number | null, versionPrivacidad?: number | null): Observable<EstadoLegalUsuario> {
    return this.http.post<EstadoLegalUsuario>(`${environment.apiUrl}/legal/aceptar`, {
      versionTerminos: versionTerminos ?? null,
      versionPrivacidad: versionPrivacidad ?? null,
    });
  }

  obtenerHistorialLegalAdmin(): Observable<DocumentoLegal[]> {
    return this.http.get<DocumentoLegal[]>(`${this.baseUrl}/admin/legal`);
  }

  publicarDocumentoLegal(tipo: TipoDocumentoLegal, req: DocumentoLegalRequest): Observable<DocumentoLegal> {
    return this.http.put<DocumentoLegal>(`${this.baseUrl}/admin/legal/${tipo}`, req);
  }
}
