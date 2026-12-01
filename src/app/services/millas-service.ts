import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Millas } from '../Models/Millas';

@Injectable({ providedIn: 'root' })
export class MillasService {
  private readonly http = inject(HttpClient);
  private readonly apiUrl = `${environment.apiUrl}/millas`;

  /** Saldo de millas del usuario logueado y su historial (SCRUM-75). */
  obtenerMisMillas(): Observable<Millas> {
    return this.http.get<Millas>(`${this.apiUrl}/mi-saldo`);
  }
}
