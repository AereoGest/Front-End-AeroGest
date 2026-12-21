import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { CapacidadCargaVuelo, EstimacionDuracionVuelo, ImpactoCancelacion, ValidacionVuelo, Vuelo, VueloAlternativo, VueloRequest } from '../Models/Vuelo';
import { Aeropuerto } from '../Models/Aeropuerto';
import { Avion } from '../Models/Avion';
import { FiltroVuelos } from '../Models/FiltroVuelos';

@Injectable({
  providedIn: 'root'
})
export class VueloService {
  private readonly baseUrl = `${environment.apiUrl}/vuelos`;

  constructor(private http: HttpClient) {}

  obtenerTodos(): Observable<Vuelo[]> {
    return this.http.get<Vuelo[]>(this.baseUrl);
  }

  obtenerDisponibles(): Observable<Vuelo[]> {
    return this.http.get<Vuelo[]>(`${this.baseUrl}/disponibles`);
  }

  obtenerPorId(id: number): Observable<Vuelo> {
    return this.http.get<Vuelo>(`${this.baseUrl}/${id}`);
  }

  obtenerAlternativos(id: number, limite = 3): Observable<VueloAlternativo[]> {
    const params = new HttpParams().set('limite', limite);
    return this.http.get<VueloAlternativo[]>(`${this.baseUrl}/${id}/alternativos`, { params });
  }

  /** Alta de vuelo (solo ADMIN). */
  crear(vuelo: VueloRequest): Observable<Vuelo> {
    return this.http.post<Vuelo>(this.baseUrl, vuelo);
  }

  /** Modificación de vuelo (solo ADMIN). */
  actualizar(id: number, vuelo: VueloRequest): Observable<Vuelo> {
    return this.http.put<Vuelo>(`${this.baseUrl}/${id}`, vuelo);
  }

  /** Baja lógica: el backend pasa el vuelo a CANCELADO (solo ADMIN). */
  darDeBaja(id: number): Observable<Vuelo> {
    return this.http.delete<Vuelo>(`${this.baseUrl}/${id}`);
  }

  /**
   * Corre en el backend las mismas validaciones del alta/modificación sin guardar.
   * Sin vueloId valida un alta; con vueloId, la modificación de ese vuelo.
   */
  validar(vuelo: VueloRequest, vueloId?: number): Observable<ValidacionVuelo> {
    const params = vueloId != null ? new HttpParams().set('vueloId', vueloId) : undefined;
    return this.http.post<ValidacionVuelo>(`${this.baseUrl}/validar`, vuelo, { params });
  }

  /** Cuántas reservas activas se cancelarían (y cuánto se reembolsaría) si se cancela el vuelo. */
  obtenerImpactoCancelacion(id: number): Observable<ImpactoCancelacion> {
    return this.http.get<ImpactoCancelacion>(`${this.baseUrl}/${id}/impacto-cancelacion`);
  }

  /** Capacidad máxima de carga del avión, peso reservado y kg disponibles en el vuelo. */
  obtenerCapacidadCarga(id: number): Observable<CapacidadCargaVuelo> {
    return this.http.get<CapacidadCargaVuelo>(`${this.baseUrl}/${id}/capacidad-carga`);
  }

  /** Estima distancia aérea (Haversine), duración promedio y fecha/hora de llegada (solo ADMIN). */
  estimarDuracion(
    origenId: number,
    destinoId: number,
    escala: boolean,
    fechaSalida?: string,
    horaSalida?: string
  ): Observable<EstimacionDuracionVuelo> {
    let params = new HttpParams()
      .set('origenId', origenId)
      .set('destinoId', destinoId)
      .set('escala', escala);
    if (fechaSalida) params = params.set('fechaSalida', fechaSalida);
    if (horaSalida) params = params.set('horaSalida', horaSalida);
    return this.http.get<EstimacionDuracionVuelo>(`${this.baseUrl}/estimar-duracion`, { params });
  }

  /** Aeropuertos para armar el formulario de alta/modificación. */
  obtenerAeropuertos(): Observable<Aeropuerto[]> {
    return this.http.get<Aeropuerto[]>(`${environment.apiUrl}/aeropuertos`);
  }

  /** Aviones para armar el formulario de alta/modificación. */
  obtenerAviones(): Observable<Avion[]> {
    return this.http.get<Avion[]>(`${environment.apiUrl}/aviones`);
  }

  buscarDisponibles(filtros: FiltroVuelos): Observable<Vuelo[]> {
    return this.http.get<Vuelo[]>(`${this.baseUrl}/disponibles/filtrar`, {
      params: this.aParams(filtros)
    });
  }

  buscarConFiltros(filtros: FiltroVuelos & { estado?: string }): Observable<Vuelo[]> {
    return this.http.get<Vuelo[]>(`${this.baseUrl}/filtrar`, {
      params: this.aParams(filtros)
    });
  }

  private aParams(filtros: Record<string, unknown>): HttpParams {
    let params = new HttpParams();
    Object.entries(filtros as Record<string, unknown>).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        params = params.set(key, String(value));
      }
    });
    return params;
  }
}
