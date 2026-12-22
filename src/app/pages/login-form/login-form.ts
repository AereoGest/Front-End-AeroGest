import { Component, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  required,
  pattern
} from '@angular/forms/signals';
import { HttpErrorResponse } from '@angular/common/http';
import { Auth } from '../../services/auth';
import { Router, RouterLink } from '@angular/router';
import { Login } from '../../Models/Login';
import { AuthResponse } from '../../Models/Perfil';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import { EMAIL_REGEX, esEmailValido, normalizarEmail } from '../../utils/validaciones.util';

interface TwoFactorData {
  code: string;
}

@Component({
  selector: 'app-login-form',
  standalone: true,
  imports: [FormField, RouterLink, TranslatePipe],
  templateUrl: './login-form.html',
  styleUrl: './login-form.css'
})
export class LoginForm {
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  protected readonly i18n = inject(I18nService);

  datos = signal<Login>({
    email: '',
    password: ''
  });

  loginForm = form(this.datos, path => {
    required(path.email);
    maxLength(path.email, 254);
    pattern(path.email, EMAIL_REGEX);
    required(path.password);
    maxLength(path.password, 64);
  });

  datos2FA = signal<TwoFactorData>({
    code: ''
  });

  form2FA = form(this.datos2FA, path => {
    required(path.code);
    maxLength(path.code, 6);
    pattern(path.code, /^\d{6}$/);
  });

  onEmailInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = normalizarEmail(input.value).slice(0, 254);
    if (input.value !== limpio) input.value = limpio;
    this.datos.update(d => ({ ...d, email: limpio }));
  }

  onCodigo2FAInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    const limpio = (input.value ?? '').replace(/\D/g, '').slice(0, 6);
    if (input.value !== limpio) input.value = limpio;
    this.datos2FA.set({ code: limpio });
  }

  paso2FA = signal(false);
  mostrarPassword = signal(false);
  email2FA = signal('');
  totpRequerido = signal(false);
  emailRequerido = signal(false);
  intentoEnviar = signal(false);
  intentoEnviar2FA = signal(false);
  cargando = signal(false);
  mensajeError = signal('');
  mensajeInfo = signal('');
  mostrarReenviarVerificacion = signal(false);
  reenviando = signal(false);

  toggleMostrarPassword(): void {
    this.mostrarPassword.update(v => !v);
  }

  iniciarSesion(event: SubmitEvent): void {
    event.preventDefault();
    this.intentoEnviar.set(true);

    if (this.loginForm().invalid()) {
      return;
    }

    this.cargando.set(true);
    this.mensajeError.set('');

    const payload: Login = {
      email: normalizarEmail(this.datos().email),
      password: this.datos().password
    };

    this.auth.iniciarSesion(payload).subscribe({
      next: (data) => {
        if (data.requires2fa) {
          this.mostrarPassword.set(false);
          this.email2FA.set(data.email || this.datos().email);
          this.totpRequerido.set(!!data.totpEnabled);
          this.emailRequerido.set(!!data.twoFactorEnabled);
          this.paso2FA.set(true);
          return;
        }

        this.completarLogin(data);
      },
      error: (error: HttpErrorResponse) => {
        const msg = error.error?.message || this.i18n.t('common.error');
        this.mensajeError.set(msg);
        if (msg.toLowerCase().includes('verific') || error.status === 403) {
          this.mostrarReenviarVerificacion.set(true);
        }
      }
    }).add(() => this.cargando.set(false));
  }

  verificarCodigo(event: SubmitEvent): void {
    event.preventDefault();
    this.intentoEnviar2FA.set(true);

    if (this.form2FA().invalid()) {
      return;
    }

    this.cargando.set(true);

    this.auth.verificarCodigo(this.email2FA(), this.datos2FA().code).subscribe({
      next: (data) => this.completarLogin(data),
      error: (error: HttpErrorResponse) => {
        this.mensajeError.set(error.error?.message || this.i18n.t('common.error'));
      }
    }).add(() => this.cargando.set(false));
  }

  reenviarVerificacion(): void {
    const email = normalizarEmail(this.datos().email || this.email2FA());
    if (!email || !esEmailValido(email)) {
      this.mensajeError.set(this.i18n.t('auth.emailInvalid'));
      return;
    }
    this.reenviando.set(true);
    this.mensajeInfo.set('');
    this.auth.reenviarVerificacion(email).subscribe({
      next: (res) => {
        this.mensajeInfo.set(res.message || this.i18n.t('auth.registerSuccess'));
        this.mensajeError.set('');
      },
      error: (err: HttpErrorResponse) => {
        this.mensajeError.set(err.error?.message || this.i18n.t('common.error'));
      }
    }).add(() => this.reenviando.set(false));
  }

  private completarLogin(data: AuthResponse): void {
    this.auth.guardarSesion(data);

    if (!data.perfilCompleto) {
      this.router.navigate(['/perfil']);
    } else {
      this.router.navigate(['/']);
    }
  }
}
