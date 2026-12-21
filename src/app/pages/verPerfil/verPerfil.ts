import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  FieldTree,
  FormField,
  form,
  maxLength,
  required,
  submit,
  validate,
} from '@angular/forms/signals';
import { HttpErrorResponse } from '@angular/common/http';
import { DatosPerfil, GENEROS, Perfil, TIPOS_DOCUMENTO } from '../../Models/Perfil';
import { EstadoLegalUsuario } from '../../Models/Soporte';
import { Auth } from '../../services/auth';
import { SoporteService } from '../../services/soporte-service';
import { TranslatePipe } from '../../pipes/translate.pipe';
import { DatePickerDirective } from '../../components/date-picker/date-picker';
import { ModalLegalComponent } from '../../components/modal-legal/modal-legal';
import {
  esDniValido,
  esMayorDeEdad,
  esNombreValido,
  esPasaporteValido,
  esTelefonoInternacionalValido,
  sanitizarDni,
  sanitizarNombre,
  sanitizarPasaporte,
  sanitizarTelefonoInternacional,
} from '../../utils/validaciones.util';
import { fechaMaximaMayorDeEdadIso, formatearFechaHoraArg } from '../../utils/fechas.util';

const TIPO_PASAPORTE = 'PASAPORTE';

const DATOS_VACIOS: DatosPerfil = {
  nombre: '',
  apellido: '',
  telefono: '',
  identificador: 'DNI',
  numeroIdentificador: '',
  sexo: '',
  fechaNacimiento: '',
};

@Component({
  selector: 'app-ver-perfil',
  imports: [FormField, RouterLink, TranslatePipe, DatePickerDirective, ModalLegalComponent],
  templateUrl: './verPerfil.html',
  styleUrl: './verPerfil.css',
})
export class VerPerfil {
  private readonly soporteService = inject(SoporteService);
  protected readonly tiposDocumento = TIPOS_DOCUMENTO;
  protected readonly generos = GENEROS;
  protected readonly fechaMinima = '1900-01-01';
  protected readonly fechaMaxima = fechaMaximaMayorDeEdadIso();
  protected readonly formatearFechaHora = formatearFechaHoraArg;

  protected readonly perfil = signal<Perfil | null>(null);
  protected readonly estadoLegal = signal<EstadoLegalUsuario | null>(null);
  protected readonly modalLegalAbierto = signal(false);
  protected readonly cargando = signal(true);
  protected readonly guardando = signal(false);
  protected readonly mensajeExito = signal('');
  protected readonly mensajeError = signal('');
  protected readonly perfilIncompleto = computed(() => this.perfil()?.role === 'ROLE_INCOMPLETO');
  protected readonly cuentaSinVerificar = computed(() => this.perfil()?.isVerified === false);
  protected readonly reenviando = signal(false);
  protected readonly mensajeVerificacion = signal('');

  private readonly datos = signal<DatosPerfil>({ ...DATOS_VACIOS });

  protected readonly esPasaporte = computed(
    () => this.datos().identificador?.toUpperCase() === TIPO_PASAPORTE,
  );

  protected readonly perfilForm = form(this.datos, (campo) => {
    required(campo.nombre);
    maxLength(campo.nombre, 100);
    validate(campo.nombre, ({ value }) => {
      const v = value();
      if (!v) return null;
      return esNombreValido(v) ? null : { kind: 'nombreInvalido' };
    });

    required(campo.apellido);
    maxLength(campo.apellido, 100);
    validate(campo.apellido, ({ value }) => {
      const v = value();
      if (!v) return null;
      return esNombreValido(v) ? null : { kind: 'apellidoInvalido' };
    });

    required(campo.telefono);
    maxLength(campo.telefono, 16);
    validate(campo.telefono, ({ value }) => {
      const v = value();
      if (!v) return null;
      return esTelefonoInternacionalValido(v) ? null : { kind: 'telefonoInvalido' };
    });

    required(campo.identificador);
    required(campo.numeroIdentificador);
    validate(campo.numeroIdentificador, ({ value, valueOf }) => {
      const numero = value();
      if (!numero) return null;
      const tipo = valueOf(campo.identificador)?.toUpperCase();
      if (tipo === TIPO_PASAPORTE) {
        return esPasaporteValido(numero) ? null : { kind: 'pasaporteInvalido' };
      }
      return esDniValido(numero) ? null : { kind: 'dniInvalido' };
    });

    required(campo.sexo);
    required(campo.fechaNacimiento);
    validate(campo.fechaNacimiento, ({ value }) => {
      const v = value();
      if (!v) return null;
      if (v < this.fechaMinima) return { kind: 'fechaMinima' };
      if (!esMayorDeEdad(v)) return { kind: 'menorDeEdad' };
      return null;
    });
  });

  constructor(private auth: Auth) {
    this.cargarPerfil();
    this.cargarEstadoLegal();
  }

  protected errorVisible(campo: FieldTree<string>): boolean {
    const estado = campo();
    return estado.touched() && estado.invalid();
  }

  protected limpiarNombre(campo: 'nombre' | 'apellido', evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = sanitizarNombre(input.value, 100);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.datos.update((datos) => ({ ...datos, [campo]: limpio }));
  }

  protected limpiarTelefono(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = sanitizarTelefonoInternacional(input.value);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.datos.update((datos) => ({ ...datos, telefono: limpio }));
  }

  protected limpiarDocumento(evento: Event): void {
    const input = evento.target as HTMLInputElement;
    const limpio = this.esPasaporte()
      ? sanitizarPasaporte(input.value)
      : sanitizarDni(input.value);
    if (limpio !== input.value) {
      input.value = limpio;
    }
    this.datos.update((datos) => ({ ...datos, numeroIdentificador: limpio }));
  }

  protected pegarDocumento(evento: ClipboardEvent): void {
    evento.preventDefault();
    const pegado = evento.clipboardData?.getData('text') ?? '';
    const limpio = this.esPasaporte() ? sanitizarPasaporte(pegado) : sanitizarDni(pegado);
    const input = evento.target as HTMLInputElement;
    input.value = limpio;
    this.datos.update((datos) => ({ ...datos, numeroIdentificador: limpio }));
  }

  protected alCambiarTipoDoc(): void {
    const actual = this.datos();
    const limpio = actual.identificador === 'PASAPORTE'
      ? sanitizarPasaporte(actual.numeroIdentificador)
      : sanitizarDni(actual.numeroIdentificador);
    this.datos.update((d) => ({ ...d, numeroIdentificador: limpio }));
  }

  private limpiarValorPendiente(valor: string | null | undefined): string {
    const v = (valor ?? '').trim();
    return v.toLowerCase() === 'pendiente' ? '' : v;
  }

  protected cargarPerfil(): void {
    this.cargando.set(true);
    this.auth.obtenerPerfil().subscribe({
      next: (perfil) => {
        this.perfil.set(perfil);
        this.datos.set({
          nombre: this.limpiarValorPendiente(perfil.nombre),
          apellido: this.limpiarValorPendiente(perfil.apellido),
          telefono: this.limpiarValorPendiente(perfil.telefono),
          identificador: perfil.identificador ?? 'DNI',
          numeroIdentificador: this.limpiarValorPendiente(perfil.numeroIdentificador),
          sexo: perfil.sexo ?? '',
          fechaNacimiento: perfil.fechaNacimiento ?? '',
        });
      },
      error: (error: HttpErrorResponse) => {
        this.mensajeError.set(error.error?.message || 'No se pudo cargar el perfil.');
      }
    }).add(() => this.cargando.set(false));
  }

  private cargarEstadoLegal(): void {
    this.soporteService.obtenerEstadoLegalUsuario().subscribe({
      next: (estado) => this.estadoLegal.set(estado),
      error: () => this.estadoLegal.set(null),
    });
  }

  protected guardar(evento: SubmitEvent): void {
    evento.preventDefault();
    this.mensajeExito.set('');
    this.mensajeError.set('');

    submit(this.perfilForm, async () => {
      this.guardando.set(true);
      await new Promise<void>((resolve) => {
        this.auth
          .actualizarPerfil(this.datos())
          .subscribe({
            next: () => {
              this.mensajeExito.set('Perfil actualizado correctamente.');
              this.cargarPerfil();
            },
            error: (error: HttpErrorResponse) => {
              this.mensajeError.set(error.error?.message || 'No se pudo actualizar el perfil.');
            }
          })
          .add(() => {
            this.guardando.set(false);
            resolve();
          });
      });
      return null as any;
    });
  }

  protected reenviarEmailVerificacion(): void {
    this.reenviando.set(true);
    this.mensajeVerificacion.set('');
    this.auth.reenviarVerificacion(this.perfil()?.email).subscribe({
      next: (res) => {
        this.mensajeVerificacion.set(res.message || 'Se ha enviado un nuevo enlace de verificación a tu correo.');
      },
      error: (error: HttpErrorResponse) => {
        this.mensajeVerificacion.set(error.error?.message || 'No se pudo reenviar el correo de verificación.');
      }
    }).add(() => this.reenviando.set(false));
  }

  protected toggleDosFactores(): void {
    this.mensajeExito.set('');
    this.mensajeError.set('');
    this.auth.toggle2fa().subscribe({
      next: (mensaje) => {
        this.mensajeExito.set(mensaje);
        this.cargarPerfil();
      },
      error: (error: HttpErrorResponse) => {
        this.mensajeError.set(error.error?.message || 'No se pudo cambiar el 2FA.');
      }
    });
  }
}
