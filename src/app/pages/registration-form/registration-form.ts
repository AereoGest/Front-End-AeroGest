import { Component, inject, signal } from '@angular/core';
import {
  form,
  FormField,
  maxLength,
  minLength,
  required,
  submit,
  validate
} from '@angular/forms/signals';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { User } from '../../Models/User';
import { TipoDocumentoLegal } from '../../Models/Soporte';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { I18nService } from '../../services/i18n';
import {
  ModalLegalComponent,
  ResultadoAceptacionLegal,
} from '../../components/modal-legal/modal-legal';
import {
  esEmailValido,
  esPasswordValida,
  normalizarEmail,
} from '../../utils/validaciones.util';

@Component({
  selector: 'app-registro',
  standalone: true,
  imports: [FormField, TranslatePipe, ModalLegalComponent],
  templateUrl: './registration-form.html',
  styleUrl: './registration-form.css'
})
export class RegistrationForm {
  private readonly http = inject(HttpClient);
  protected readonly i18n = inject(I18nService);

  datos = signal<User>({
    email: '',
    password: ''
  });

  registroForm = form(this.datos, path => {
    required(path.email);
    maxLength(path.email, 150);
    validate(path.email, ({ value }) => {
      const v = value();
      if (!v) return undefined;
      return esEmailValido(v) ? undefined : { kind: 'email' };
    });

    required(path.password);
    minLength(path.password, 8);
    maxLength(path.password, 64);
    validate(path.password, ({ value }) => {
      const v = value();
      if (!v || v.length < 8) return undefined;
      return esPasswordValida(v) ? undefined : { kind: 'pattern' };
    });
  });

  terminos = signal(false);
  leyoDocumentos = signal(false);
  versionTerminosAceptada = signal<number | null>(null);
  versionPrivacidadAceptada = signal<number | null>(null);
  modalLegalAbierto = signal(false);
  tabLegalInicial = signal<TipoDocumentoLegal>('TERMINOS_CONDICIONES');

  intentoEnviar = signal(false);
  cargando = signal(false);
  registroExitoso = signal(false);
  errorRegistro = signal(false);
  mensajeError = signal('');

  protected alEscribirEmail(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = normalizarEmail(input.value);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.datos.update(d => ({ ...d, email: limpio }));
  }

  protected abrirModalLegal(tab: TipoDocumentoLegal): void {
    this.tabLegalInicial.set(tab);
    this.modalLegalAbierto.set(true);
  }

  protected alAceptarLegal(resultado: ResultadoAceptacionLegal): void {
    this.leyoDocumentos.set(true);
    this.terminos.set(true);
    this.versionTerminosAceptada.set(resultado.versionTerminos);
    this.versionPrivacidadAceptada.set(resultado.versionPrivacidad);
    this.modalLegalAbierto.set(false);
  }

  protected alCambiarCheckbox(checked: boolean): void {
    if (checked && !this.leyoDocumentos()) {
      // No permitir aceptar sin haber abierto y leído los documentos
      this.terminos.set(false);
      this.abrirModalLegal('TERMINOS_CONDICIONES');
      return;
    }
    this.terminos.set(checked);
  }

  registrar(event: SubmitEvent): void {
    event.preventDefault();

    this.intentoEnviar.set(true);
    this.registroForm.email().markAsTouched();
    this.registroForm.password().markAsTouched();

    if (!this.terminos() || !this.leyoDocumentos() || this.registroForm().invalid()) {
      return;
    }

    this.cargando.set(true);
    this.errorRegistro.set(false);
    this.mensajeError.set('');

    submit(this.registroForm, async () => {
      await new Promise<void>((resolve) => {
        const payload = {
          email: normalizarEmail(this.datos().email),
          password: this.datos().password,
          aceptoTerminos: true,
          versionTerminos: this.versionTerminosAceptada(),
          versionPrivacidad: this.versionPrivacidadAceptada(),
        };
        this.http
          .post('/api/auth/register', payload)
          .subscribe({
            next: () => {
              this.registroExitoso.set(true);
              setTimeout(() => {
                window.location.href = '/';
              }, 3000);
              resolve();
            },
            error: (error: HttpErrorResponse) => {
              this.errorRegistro.set(true);
              this.mensajeError.set(
                error.error?.message || this.i18n.t('auth.registerErrorDefault')
              );
              resolve();
            }
          })
          .add(() => this.cargando.set(false));
      });
      return null as any;
    });
  }
}
