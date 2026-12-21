import { Component, effect, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Header } from './components/header/header';
import { Footer } from './components/footer/footer';
import {
  ModalLegalComponent,
  ResultadoAceptacionLegal,
} from './components/modal-legal/modal-legal';
import { Auth } from './services/auth';
import { SoporteService } from './services/soporte-service';
import { DocumentoLegal } from './Models/Soporte';

@Component({
  imports: [RouterOutlet, Header, Footer, ModalLegalComponent],
  standalone: true,
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  private readonly auth = inject(Auth);
  private readonly soporteService = inject(SoporteService);

  protected readonly title = signal('frontend-Aerogest');
  protected readonly documentosPendientes = signal<DocumentoLegal[]>([]);
  protected readonly mostrarReaceptacion = signal(false);

  private ultimoUsuarioVerificado: string | null = null;

  constructor() {
    effect(() => {
      const autenticado = this.auth.usuarioAutenticado();
      const email = this.auth.emailUsuario();
      if (!autenticado || !email) {
        this.ultimoUsuarioVerificado = null;
        this.mostrarReaceptacion.set(false);
        this.documentosPendientes.set([]);
        return;
      }
      if (this.ultimoUsuarioVerificado === email) return;
      this.ultimoUsuarioVerificado = email;
      this.soporteService.obtenerEstadoLegalUsuario().subscribe({
        next: (estado) => {
          if (!estado.alDia && estado.pendientes?.length > 0) {
            this.documentosPendientes.set(estado.pendientes);
            this.mostrarReaceptacion.set(true);
          }
        },
        error: () => {},
      });
    });
  }

  protected confirmarReaceptacion(res: ResultadoAceptacionLegal): void {
    this.soporteService
      .aceptarDocumentosLegales(res.versionTerminos, res.versionPrivacidad)
      .subscribe({
        next: (estado) => {
          if (estado.alDia) {
            this.mostrarReaceptacion.set(false);
            this.documentosPendientes.set([]);
          }
        },
        error: () => {},
      });
  }
}
