import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { DescuentoVuelo, DescuentoVueloRequest } from '../Models/DescuentoVuelo';

@Injectable({
  providedIn: 'root',
})
export class DescuentoVueloService {
  private readonly baseUrl = `${environment.apiUrl}/descuentos`;

  constructor(private http: HttpClient) {}

  obtenerVigentes(): Observable<DescuentoVuelo[]> {
    return this.http.get<DescuentoVuelo[]>(`${this.baseUrl}/vigentes`);
  }

  obtenerVigentePorVuelo(vueloId: number): Observable<DescuentoVuelo | null> {
    return this.http
      .get<DescuentoVuelo | null>(`${this.baseUrl}/vuelo/${vueloId}`, { observe: 'response' })
      .pipe(map((res) => (res.status === 204 ? null : (res.body ?? null))));
  }

  obtenerTodos(): Observable<DescuentoVuelo[]> {
    return this.http.get<DescuentoVuelo[]>(this.baseUrl);
  }

  crear(payload: DescuentoVueloRequest): Observable<DescuentoVuelo> {
    return this.http.post<DescuentoVuelo>(this.baseUrl, payload);
  }

  actualizar(id: number, payload: DescuentoVueloRequest): Observable<DescuentoVuelo> {
    return this.http.put<DescuentoVuelo>(`${this.baseUrl}/${id}`, payload);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${id}`);
  }
}
