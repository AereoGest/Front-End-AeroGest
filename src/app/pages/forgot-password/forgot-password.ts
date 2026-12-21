import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FormField,
  form,
  maxLength,
  required,
  pattern
} from '@angular/forms/signals';
import { Auth } from '../../services/auth';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { EMAIL_REGEX, normalizarEmail } from '../../utils/validaciones.util';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPassword {
  private readonly auth = inject(Auth);

  datos = signal({
    email: ''
  });

  formulario = form(this.datos, (path) => {
    required(path.email);
    maxLength(path.email, 254);
    pattern(path.email, EMAIL_REGEX);
  });

  onEmailInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = normalizarEmail(input.value).slice(0, 254);
    if (input.value !== limpio) input.value = limpio;
    this.datos.set({ email: limpio });
  }

  cargando = signal(false);
  enviado = signal(false);
  errorServidor = signal(false);

  enviarEnlace(): void {
    if (this.formulario().invalid() || this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.enviado.set(false);
    this.errorServidor.set(false);

    this.auth.forgotPassword(normalizarEmail(this.datos().email)).subscribe({
      next: () => {
        this.enviado.set(true);
        this.cargando.set(false);
      },
      error: () => {
        this.errorServidor.set(true);
        this.cargando.set(false);
      }
    });
  }
}
