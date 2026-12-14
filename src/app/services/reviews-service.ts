import { HttpClient } from '@angular/common/http';
import { Service } from '@angular/core';
import { inject } from '@angular/core';
import { environment } from '../../environments/environment.production';
import { Review } from '../Models/Review';

@Service()
export class ReviewsService {
    private http = inject(HttpClient);
    private api = environment.apiUrl;

    crear(destinoId: number, puntuacion: number, comentario: string, fotos: File[]) {
        const fd = new FormData();
        fd.append('puntuacion', String(puntuacion));
        fd.append('comentario', comentario);
        fotos.forEach(f => fd.append('fotos', f));
        return this.http.post<Review>(`${this.api}/reviews/destinos/${destinoId}/realizar-review`, fd);
    }

    moderar(id: number, eliminarComentario: boolean, fotosAEliminar: string[]) {
        return this.http.put<Review>(`${this.api}/reviews/${id}/moderar`, { eliminarComentario, fotosAEliminar });
    }

    eliminar(id: number) {
        return this.http.delete<void>(`${this.api}/reviews/${id}`);
    }

}
