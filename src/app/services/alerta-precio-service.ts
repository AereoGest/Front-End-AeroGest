import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AlertaPrecio, AlertaPrecioRequest } from '../Models/AlertaPrecio';

@Injectable({
  providedIn: 'root',
})
export class AlertaPrecioService {
  private readonly baseUrl = `${environment.apiUrl}/alertas-precio`;

  constructor(private http: HttpClient) {}

  obtenerTodas(): Observable<AlertaPrecio[]> {
    return this.http.get<AlertaPrecio[]>(this.baseUrl);
  }

  obtenerActivas(): Observable<AlertaPrecio[]> {
    return this.http.get<AlertaPrecio[]>(`${this.baseUrl}/activas`);
  }

  crearOActualizar(vueloId: number, request?: AlertaPrecioRequest): Observable<AlertaPrecio> {
    return this.http.post<AlertaPrecio>(`${this.baseUrl}/vuelos/${vueloId}`, request ?? {});
  }

  actualizar(id: number, request: AlertaPrecioRequest): Observable<AlertaPrecio> {
    return this.http.put<AlertaPrecio>(`${this.baseUrl}/${id}`, request);
  }

  cambiarEstado(id: number, activa: boolean): Observable<AlertaPrecio> {
    return this.http.patch<AlertaPrecio>(`${this.baseUrl}/${id}/estado`, { activa });
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
