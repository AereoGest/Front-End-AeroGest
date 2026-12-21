import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { Auth } from '../../services/auth';
import { TipoDocumentoLegal } from '../../Models/Soporte';
import { ModalLegalComponent } from '../modal-legal/modal-legal';

@Component({
  imports: [RouterLink, TranslatePipe, ModalLegalComponent],
  standalone: true,
  selector: 'app-footer',
  styleUrl: './footer.css',
  templateUrl: './footer.html',
})
export class Footer {
  protected readonly auth = inject(Auth);
  protected readonly modalLegalAbierto = signal(false);
  protected readonly tabLegal = signal<TipoDocumentoLegal>('TERMINOS_CONDICIONES');

  protected abrirLegal(tab: TipoDocumentoLegal): void {
    this.tabLegal.set(tab);
    this.modalLegalAbierto.set(true);
  }
}
