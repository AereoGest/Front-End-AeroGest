import { Component, HostListener, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { DatePickerDirective } from '../../../components/date-picker/date-picker';
import type { TranslationKey } from '../../../i18n/es';
import { UsuarioService } from '../../../services/usuario-service';
import { I18nService } from '../../../services/i18n';
import {
  esDniValido,
  esEmailValido,
  esMayorDeEdad,
  esNombreValido,
  esPasaporteValido,
  esPasswordValida,
  esTelefonoInternacionalValido,
  normalizarEmail,
  sanitizarDni,
  sanitizarNombre,
  sanitizarPasaporte,
  sanitizarTelefonoInternacional,
} from '../../../utils/validaciones.util';
import { fechaMaximaMayorDeEdadIso, hoyLocalIso } from '../../../utils/fechas.util';
import {
  ActualizarUsuarioRequest,
  CrearUsuarioRequest,
  RolUsuario,
  Sexo,
  TipoIdentificador,
  Usuario,
} from '../../../Models/Usuario';

type FiltroRol = 'TODOS' | RolUsuario;
type FiltroIdentificador = 'TODOS' | TipoIdentificador;
type Orden = 'NOMBRE_ASC' | 'NOMBRE_DESC' | 'RECIENTES' | 'ANTIGUOS';
type Toast = { texto: string; tipo: 'exito' | 'info' | 'error' };

// Debe coincidir con la duración de las animaciones overlay-out / modal-out del CSS (igual que vuelos-admin)
const DURACION_CIERRE_MS = 400;
const FECHA_NACIMIENTO_MIN = '1900-01-01';

type CampoUsuario = 'nombre' | 'apellido' | 'documento' | 'fechaNacimiento' | 'email' | 'telefono' | 'password';
type ErroresUsuario = Partial<Record<CampoUsuario, TranslationKey>>;

interface DatosUsuario {
  nombre: string;
  apellido: string;
  tipoDoc: TipoIdentificador;
  documento: string;
  fechaNacimiento: string;
  email: string;
  telefono: string;
  password: string;
}

function hoyLocal(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

@Component({
  selector: 'app-usuarios-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe, DatePickerDirective],
  templateUrl: './usuarios-admin.html',
  styleUrl: './usuarios-admin.css',
})
export class UsuariosAdmin implements OnInit {
  private usuarioService = inject(UsuarioService);
  private i18n = inject(I18nService);

  readonly roles: RolUsuario[] = ['ROLE_USUARIO', 'ROLE_EMPLEADO', 'ROLE_ADMIN', 'ROLE_INCOMPLETO'];
  readonly rolesAsignables: RolUsuario[] = ['ROLE_USUARIO', 'ROLE_EMPLEADO', 'ROLE_ADMIN'];
  readonly tiposIdentificador: TipoIdentificador[] = ['DNI', 'PASAPORTE'];
  readonly sexos: Sexo[] = ['MASCULINO', 'FEMENINO', 'OTRO'];
  readonly fechaMinimaNacimiento = FECHA_NACIMIENTO_MIN;
  readonly fechaMaximaNacimiento = fechaMaximaMayorDeEdadIso();

  readonly ordenes: { valor: Orden; key: TranslationKey }[] = [
    { valor: 'NOMBRE_ASC', key: 'adminUsers.sortNameAsc' },
    { valor: 'NOMBRE_DESC', key: 'adminUsers.sortNameDesc' },
    { valor: 'RECIENTES', key: 'adminUsers.sortNewest' },
    { valor: 'ANTIGUOS', key: 'adminUsers.sortOldest' },
  ];

  usuarios = signal<Usuario[]>([]);
  cargando = signal(true);
  error = signal(false);

  // ── Alertas generales ──
  mensajeExito = signal<string | null>(null);
  mensajeError = signal<string | null>(null);

  // ── Filtros ──
  busqueda = signal('');
  rolFiltro = signal<FiltroRol>('TODOS');
  identificadorFiltro = signal<FiltroIdentificador>('TODOS');
  orden = signal<Orden>('NOMBRE_ASC');

  // ── Modales ──
  modalAltaAbierto = signal(false);
  modalEdicionAbierto = signal(false);
  modalBajaAbierto = signal(false);
  guardando = signal(false);
  eliminando = signal(false);
  formularioError = signal<string | null>(null);
  usuarioSeleccionado = signal<Usuario | null>(null);
  // Bandera de "cerrando": activa la animación de salida del aviso de baja
  cerrandoBaja = signal(false);

  // ── Toast de la baja (se oculta solo a los 4 segundos, igual que vuelos-admin) ──
  toast = signal<Toast | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  // ── Campos formulario Alta ──
  altaNombre = signal('');
  altaApellido = signal('');
  altaIdentificador = signal<TipoIdentificador>('DNI');
  altaNumeroIdentificador = signal('');
  altaFechaNacimiento = signal('');
  altaSexo = signal<Sexo>('MASCULINO');
  altaEmail = signal('');
  altaTelefono = signal('');
  altaPassword = signal('');
  altaRole = signal<RolUsuario>('ROLE_USUARIO');

  // ── Campos formulario Edición ──
  editNombre = signal('');
  editApellido = signal('');
  editIdentificador = signal<TipoIdentificador>('DNI');
  editNumeroIdentificador = signal('');
  editFechaNacimiento = signal('');
  editSexo = signal<Sexo>('MASCULINO');
  editEmail = signal('');
  editTelefono = signal('');
  editPassword = signal('');
  editRole = signal<RolUsuario>('ROLE_USUARIO');
  
  // Se activan al intentar guardar: recién ahí se marcan los obligatorios vacíos
  intentoAlta = signal(false);
  intentoEdicion = signal(false);

  /** Indica si la pestaña activa es la de Empleados. */
  esVistaEmpleados = computed(() => this.rolFiltro() === 'ROLE_EMPLEADO');

  /** Filtrados por texto, tipo de documento y ordenados. */
  porTexto = computed(() => {
    const texto = this.normalizar(this.busqueda());
    const tipoDoc = this.identificadorFiltro();

    const lista = this.usuarios().filter(u => {
      const coincideTexto = !texto || this.normalizar(this.textoBuscable(u)).includes(texto);
      const coincideDoc = tipoDoc === 'TODOS' || (u.identificador ?? 'DNI') === tipoDoc;
      return coincideTexto && coincideDoc;
    });
    return this.ordenar(lista, this.orden());
  });

  /** Lo que se muestra en la tabla: texto + doc + rol + orden. */
  visibles = computed(() => {
    const rol = this.rolFiltro();
    return rol === 'TODOS' ? this.porTexto() : this.porTexto().filter(u => u.role === rol);
  });

  hayFiltros = computed(
    () =>
      !!this.busqueda() ||
      this.rolFiltro() !== 'TODOS' ||
      this.identificadorFiltro() !== 'TODOS' ||
      this.orden() !== 'NOMBRE_ASC'
  );

  
  /** Errores por campo del alta (la contraseña es obligatoria). */
  erroresAlta = computed(() =>
    this.validar(
      {
        nombre: this.altaNombre(),
        apellido: this.altaApellido(),
        tipoDoc: this.altaIdentificador(),
        documento: this.altaNumeroIdentificador(),
        fechaNacimiento: this.altaFechaNacimiento(),
        email: this.altaEmail(),
        telefono: this.altaTelefono(),
        password: this.altaPassword(),
      },
      this.intentoAlta(),
      true
    )
  );

  /** Errores por campo de la edición (la contraseña es opcional). */
  erroresEdicion = computed(() =>
    this.validar(
      {
        nombre: this.editNombre(),
        apellido: this.editApellido(),
        tipoDoc: this.editIdentificador(),
        documento: this.editNumeroIdentificador(),
        fechaNacimiento: this.editFechaNacimiento(),
        email: this.editEmail(),
        telefono: this.editTelefono(),
        password: this.editPassword(),
      },
      this.intentoEdicion(),
      false
    )
  );

  /**
   * Mismas reglas para alta y edición. Los errores de formato se muestran en vivo;
   * los obligatorios vacíos, recién al intentar guardar (igual que vuelos-admin).
   */
  /** Quita espacios, puntos y guiones (30.111.222 → 30111222) y pasa a mayúsculas, igual que la validación. */
  private normalizarDocumento(valor: string, tipo: TipoIdentificador): string {
    return tipo === 'DNI' ? sanitizarDni(valor) : sanitizarPasaporte(valor);
  }

  private validar(d: DatosUsuario, intento: boolean, passwordObligatoria: boolean): ErroresUsuario {
    const e: ErroresUsuario = {};

    const nombre = d.nombre.trim();
    if (nombre && !esNombreValido(nombre)) e.nombre = 'booking.namePattern';
    else if (!nombre && intento) e.nombre = 'booking.nameRequired';

    const apellido = d.apellido.trim();
    if (apellido && !esNombreValido(apellido)) e.apellido = 'booking.lastNamePattern';
    else if (!apellido && intento) e.apellido = 'booking.lastNameRequired';

    const esDni = d.tipoDoc === 'DNI';
    const doc = this.normalizarDocumento(d.documento, d.tipoDoc);
    if (doc) {
      const valido = esDni ? esDniValido(doc) : esPasaporteValido(doc);
      if (!valido) e.documento = esDni ? 'booking.dniPattern' : 'booking.passportPattern';
    } else if (intento) {
      e.documento = 'booking.docRequired';
    }

    if (d.fechaNacimiento && d.fechaNacimiento < FECHA_NACIMIENTO_MIN) e.fechaNacimiento = 'booking.birthDateMin';
    else if (d.fechaNacimiento && d.fechaNacimiento >= hoyLocalIso()) e.fechaNacimiento = 'booking.birthDateFuture';
    else if (d.fechaNacimiento && !esMayorDeEdad(d.fechaNacimiento)) e.fechaNacimiento = 'profile.birthDateAdultError';
    else if (!d.fechaNacimiento && intento) e.fechaNacimiento = 'booking.birthDateRequired';

    const emailRaw = d.email ?? '';
    if (emailRaw && !esEmailValido(emailRaw)) e.email = 'booking.emailInvalid';
    else if (!emailRaw.trim() && intento) e.email = 'auth.emailRequired';

    const telefono = d.telefono.trim();
    if (telefono && !esTelefonoInternacionalValido(telefono)) e.telefono = 'adminUsers.phoneInvalid';
    else if (!telefono && intento) e.telefono = 'adminFlights.errorFieldRequired';

    const password = d.password ?? '';
    if (password.length > 0 && password.length < 8) e.password = 'auth.passwordMinLength';
    else if (password.length > 64) e.password = 'auth.passwordMaxLength';
    else if (password.length > 0 && !esPasswordValida(password)) e.password = 'auth.passwordPattern';
    else if (!password && intento && passwordObligatoria) e.password = 'auth.passwordRequired';

    return e;
  }

  onNombreInput(target: WritableSignal<string>, valor: string): void {
    target.set(sanitizarNombre(valor));
  }

  onDocumentoInput(target: WritableSignal<string>, tipo: TipoIdentificador, valor: string): void {
    target.set(this.normalizarDocumento(valor, tipo));
  }

  onEmailInput(target: WritableSignal<string>, valor: string): void {
    target.set(normalizarEmail(valor));
  }

  onTelefonoInput(target: WritableSignal<string>, valor: string): void {
    target.set(sanitizarTelefonoInternacional(valor));
  }
  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.modalAltaAbierto()) this.cerrarModalAlta();
    if (this.modalEdicionAbierto()) this.cerrarModalEdicion();
    if (this.modalBajaAbierto()) this.cancelarBaja();
  }

  ngOnInit(): void {
    this.cargar();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.usuarioService.getTodos().subscribe({
      next: lista => {
        this.usuarios.set(lista);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.rolFiltro.set('TODOS');
    this.identificadorFiltro.set('TODOS');
    this.orden.set('NOMBRE_ASC');
  }

  // ── Handlers de filtros ──
  valor(event: Event): string {
    return (event.target as HTMLInputElement | HTMLSelectElement).value;
  }

  onRol(event: Event): void {
    this.rolFiltro.set(this.valor(event) as FiltroRol);
  }

  onIdentificador(event: Event): void {
    this.identificadorFiltro.set(this.valor(event) as FiltroIdentificador);
  }

  onOrden(event: Event): void {
    this.orden.set(this.valor(event) as Orden);
  }

  // ── Gestión Modal Alta ──
  abrirModalAlta(): void {
    this.limpiarAlertas();
    this.formularioError.set(null);
    this.intentoAlta.set(false);
    this.altaNombre.set('');
    this.altaApellido.set('');
    this.altaIdentificador.set('DNI');
    this.altaNumeroIdentificador.set('');
    this.altaFechaNacimiento.set('');
    this.altaSexo.set('MASCULINO');
    this.altaEmail.set('');
    this.altaTelefono.set('');
    this.altaPassword.set('');
    this.altaRole.set(this.rolFiltro() === 'ROLE_EMPLEADO' ? 'ROLE_EMPLEADO' : 'ROLE_USUARIO');
    this.modalAltaAbierto.set(true);
  }

  cerrarModalAlta(): void {
    this.modalAltaAbierto.set(false);
    this.formularioError.set(null);
  }

  crearUsuario(): void {
        this.intentoAlta.set(true);
    // Los errores ya se muestran debajo de cada campo
    if (Object.keys(this.erroresAlta()).length > 0) return;

    const payload: CrearUsuarioRequest = {
      nombre: this.altaNombre().trim(),
      apellido: this.altaApellido().trim(),
      identificador: this.altaIdentificador(),
      numeroIdentificador: this.normalizarDocumento(this.altaNumeroIdentificador(), this.altaIdentificador()),
      fechaNacimiento: this.altaFechaNacimiento(),
      sexo: this.altaSexo(),
      email: normalizarEmail(this.altaEmail()),
      telefono: this.altaTelefono().trim(),
      password: this.altaPassword(),
      role: this.altaRole(),
    };

    this.guardando.set(true);
    this.formularioError.set(null);

    this.usuarioService.crearUsuario(payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModalAlta();
        this.mensajeExito.set('adminUsers.successCreated');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        const msg = err.error?.message || err.error?.error || 'adminUsers.errorGeneric';
        this.formularioError.set(msg);
      },
    });
  }

  // ── Gestión Modal Edición ──
  abrirModalEdicion(u: Usuario): void {
    this.limpiarAlertas();
    this.formularioError.set(null);
    this.intentoEdicion.set(false);
    this.usuarioSeleccionado.set(u);

    this.editNombre.set(u.nombre === 'Pendiente' ? '' : u.nombre);
    this.editApellido.set(u.apellido === 'Pendiente' ? '' : u.apellido);
    this.editIdentificador.set(u.identificador ?? 'DNI');
    this.editNumeroIdentificador.set(u.numeroIdentificador ?? '');
    this.editFechaNacimiento.set(u.fechaNacimiento ?? '');
    this.editSexo.set(u.sexo ?? 'MASCULINO');
    this.editEmail.set(u.email);
    this.editTelefono.set(u.telefono === 'Pendiente' ? '' : u.telefono);
    this.editPassword.set('');
    this.editRole.set(u.role === 'ROLE_INCOMPLETO' ? 'ROLE_USUARIO' : u.role);

    this.modalEdicionAbierto.set(true);
  }

  cerrarModalEdicion(): void {
    this.modalEdicionAbierto.set(false);
    this.usuarioSeleccionado.set(null);
    this.formularioError.set(null);
  }

  guardarEdicion(): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario) return;

       this.intentoEdicion.set(true);
    // Los errores ya se muestran debajo de cada campo
    if (Object.keys(this.erroresEdicion()).length > 0) return;
        this.intentoEdicion.set(false);

    const payload: ActualizarUsuarioRequest = {
      nombre: this.editNombre().trim(),
      apellido: this.editApellido().trim(),
      identificador: this.editIdentificador(),
      numeroIdentificador: this.normalizarDocumento(this.editNumeroIdentificador(), this.editIdentificador()),
      fechaNacimiento: this.editFechaNacimiento(),
      sexo: this.editSexo(),
      email: normalizarEmail(this.editEmail()),
      telefono: this.editTelefono().trim(),
      password: this.editPassword() ? this.editPassword() : undefined,
      role: this.editRole(),
    };

    this.guardando.set(true);
    this.formularioError.set(null);

    this.usuarioService.actualizarUsuario(usuario.id, payload).subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModalEdicion();
        this.mensajeExito.set('adminUsers.successUpdated');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        const msg = err.error?.message || err.error?.error || 'adminUsers.errorGeneric';
        this.formularioError.set(msg);
      },
    });
  }

  // ── Gestión Modal Baja ──
  abrirModalBaja(u: Usuario): void {
    this.limpiarAlertas();
    this.formularioError.set(null);
    this.cerrandoBaja.set(false);
    this.usuarioSeleccionado.set(u);
    this.modalBajaAbierto.set(true);
  }

  /** El usuario eligió no dar de baja: se cierra el aviso y se informa con un toast. */
  cancelarBaja(): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario || this.eliminando() || this.cerrandoBaja()) return;
    this.cerrarAlertaBaja();
    this.mostrarToast(this.i18n.t('adminUsers.toastDeleteCancelled', { name: this.nombreCompleto(usuario) }), 'info');
  }

  confirmarBaja(): void {
    const usuario = this.usuarioSeleccionado();
    if (!usuario) return;

    this.eliminando.set(true);
    this.formularioError.set(null);

    this.usuarioService.eliminarUsuario(usuario.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.cerrarAlertaBaja();
        this.mostrarToast(this.i18n.t('adminUsers.successDeleted'), 'exito');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.eliminando.set(false);
        const msg = err.error?.message || err.error?.error || this.i18n.t('adminUsers.errorGeneric');
        this.cerrarAlertaBaja();
        this.mostrarToast(msg, 'error');
      },
    });
  }

  private cerrarAlertaBaja(): void {
    this.cerrarConAnimacion(this.cerrandoBaja, () => {
      this.modalBajaAbierto.set(false);
      this.usuarioSeleccionado.set(null);
      this.formularioError.set(null);
    });
  }

  /**
   * Marca el aviso como "cerrando" para que corra el fade-out (clase .cerrando)
   * y recién cuando termina la animación lo saca del DOM.
   */
  private cerrarConAnimacion(cerrando: WritableSignal<boolean>, quitar: () => void): void {
    if (cerrando()) return;
    cerrando.set(true);
    setTimeout(() => {
      quitar();
      cerrando.set(false);
    }, DURACION_CIERRE_MS);
  }

  // ── Toast ──
  private mostrarToast(texto: string, tipo: Toast['tipo']): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ texto, tipo });
    this.toastTimer = setTimeout(() => this.toast.set(null), 4000);
  }

  cerrarToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  limpiarAlertas(): void {
    this.mensajeExito.set(null);
    this.mensajeError.set(null);
  }

  // ── Helpers de renderizado ──
  cantidad(rol: RolUsuario): number {
    return this.porTexto().filter(u => u.role === rol).length;
  }

  rolKey(rol: string): TranslationKey {
    return `role.${rol}` as TranslationKey;
  }

  tabKey(rol: string): TranslationKey {
    return `adminUsers.role.${rol}` as TranslationKey;
  }

  perfilIncompleto(u: Usuario): boolean {
    return u.role === 'ROLE_INCOMPLETO' || (u.nombre === 'Pendiente' && u.apellido === 'Pendiente');
  }

  nombreCompleto(u: Usuario): string {
    if (this.perfilIncompleto(u)) return u.email;
    return `${u.apellido}, ${u.nombre}`;
  }

  iniciales(u: Usuario): string {
    if (this.perfilIncompleto(u)) return u.email.charAt(0).toUpperCase();
    return `${u.nombre.charAt(0)}${u.apellido.charAt(0)}`.toUpperCase();
  }

  placeholderBusqueda(): string {
    return this.esVistaEmpleados()
      ? 'adminUsers.searchEmployeesPlaceholder'
      : 'adminUsers.searchPlaceholder';
  }

  private ordenar(lista: Usuario[], orden: Orden): Usuario[] {
    const porNombre = (a: Usuario, b: Usuario) =>
      `${a.apellido} ${a.nombre}`.localeCompare(`${b.apellido} ${b.nombre}`);

    switch (orden) {
      case 'NOMBRE_DESC': return [...lista].sort((a, b) => porNombre(b, a));
      case 'RECIENTES':   return [...lista].sort((a, b) => b.id - a.id);
      case 'ANTIGUOS':    return [...lista].sort((a, b) => a.id - b.id);
      default:            return [...lista].sort(porNombre);
    }
  }

  private textoBuscable(u: Usuario): string {
    return `${u.nombre} ${u.apellido} ${u.email} ${u.telefono} ${u.numeroIdentificador ?? ''} ${u.id}`;
  }

  private normalizar(s: string): string {
    return (s ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
  }
}
