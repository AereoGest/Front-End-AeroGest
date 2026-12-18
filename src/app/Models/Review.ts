export interface Review{
    id: number;
    autor: string;
    puntuacion: number;
    comentario: string;
    fotos: string[];
    fecha: string;
    destinoId: number;
    destino: string;
    moderada: boolean;
}