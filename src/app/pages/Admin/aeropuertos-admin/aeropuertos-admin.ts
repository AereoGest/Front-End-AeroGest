import { Component, HostListener, OnInit, WritableSignal, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { AeropuertoService } from '../../../services/aeropuerto-service';
import { Aeropuerto, AeropuertoRequest } from '../../../Models/Aeropuerto';
import { TranslatePipe } from '../../../pipes/translate.pipe';
import { I18nService } from '../../../services/i18n';
import type { TranslationKey } from '../../../i18n/es';

// Mismas reglas que valida el backend en AeropuertoDTO
const CODIGO_IATA = /^[A-Za-z]{3}$/;
const SOLO_LETRAS = /^(?=(?:.*[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ]){2,})[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ .\-']{2,100}$/;
const NOMBRE_AEROPUERTO = /^(?=(?:.*[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ]){4,})[a-zA-ZáéíóúÁÉÍÓÚüÜïÏñÑ ]{4,150}$/;

type Toast = { texto: string; tipo: 'exito' | 'info' | 'error' };
type CampoAeropuerto = 'nombre' | 'iata' | 'ciudad' | 'pais' | 'latitud' | 'longitud';
type ErroresAeropuerto = Partial<Record<CampoAeropuerto, TranslationKey>>;

// Debe coincidir con la duración de las animaciones overlay-out / modal-out del CSS (igual que vuelos-admin)
const DURACION_CIERRE_MS = 400;

@Component({
  selector: 'app-aeropuertos-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, TranslatePipe],
  templateUrl: './aeropuertos-admin.html',
  styleUrl: './aeropuertos-admin.css',
})
export class AeropuertosAdmin implements OnInit {
  private readonly aeropuertoService = inject(AeropuertoService);
  protected readonly i18n = inject(I18nService);

  // ── Datos principales ──
  aeropuertos = signal<Aeropuerto[]>([]);
  cargando = signal(true);
  error = signal(false);

  // ── Alertas de operación (alta y modificación) ──
  mensajeExito = signal<string | null>(null);

  // ── Toast de la baja (se oculta solo a los 4 segundos, igual que vuelos-admin) ──
  toast = signal<Toast | null>(null);
  private toastTimer?: ReturnType<typeof setTimeout>;

  // ── Filtros (se aplican en el front, sin volver a pedir al backend) ──
  nombre = signal('');
  codigoIata = signal('');
  ciudad = signal('');
  pais = signal('');

  // ── Modales y estado de formularios ──
  // El mismo formulario se usa para el alta y la modificación:
  // si aeropuertoEnEdicion es null es un alta, si no, una modificación.
  modalFormularioAbierto = signal(false);
  modalBajaAbierto = signal(false);
  guardando = signal(false);
  eliminando = signal(false);
  formularioError = signal<string | null>(null);

  // Formulario Alta / Edición
  aeropuertoEnEdicion = signal<Aeropuerto | null>(null);
  formNombre = signal('');
  formCodigoIata = signal('');
  formCiudad = signal('');
  formPais = signal('');
  formLatitud = signal('');
  formLongitud = signal('');
    /** Se activa al intentar guardar: recién ahí se marcan los obligatorios vacíos. */
  intentoGuardar = signal(false);

  // Modal Baja
  aeropuertoAEliminar = signal<Aeropuerto | null>(null);
  // Bandera de "cerrando": activa la animación de salida del aviso de baja
  cerrandoBaja = signal(false);

  filtrados = computed(() => {
    const nombre = this.normalizar(this.nombre());
    const codigoIata = this.normalizar(this.codigoIata());
    const ciudad = this.normalizar(this.ciudad());
    const pais = this.normalizar(this.pais());

    return this.aeropuertos()
      .filter((a) => !nombre || this.normalizar(a.nombre).includes(nombre))
      .filter((a) => !codigoIata || this.normalizar(a.codigoIata).includes(codigoIata))
      .filter((a) => !ciudad || this.normalizar(a.ciudad).includes(ciudad))
      .filter((a) => !pais || this.normalizar(a.pais).includes(pais))
      .sort((x, y) => x.codigoIata.localeCompare(y.codigoIata));
  });

  hayFiltros = computed(() => !!(this.nombre() || this.codigoIata() || this.ciudad() || this.pais()));
  
  /**
   * Errores por campo (igual que vuelos-admin): el formato se avisa en vivo,
   * los obligatorios vacíos recién al intentar guardar.
   */
  errores = computed<ErroresAeropuerto>(() => {
    const e: ErroresAeropuerto = {};
    const intento = this.intentoGuardar();

    const nombre = this.formNombre().trim();
    if (!nombre && intento) e.nombre = 'adminAirports.errNameRequired';
    else if (nombre && !NOMBRE_AEROPUERTO.test(nombre)) e.nombre = 'adminAirports.errNameInvalid';

    // IATA: si tiene algo que no es letra se avisa enseguida; si le faltan letras, al guardar
    const iata = this.formCodigoIata().trim();
    if (iata && /[^A-Za-z]/.test(iata)) e.iata = 'adminAirports.errIataInvalid';
    else if (intento && !CODIGO_IATA.test(iata)) e.iata = 'adminAirports.errIataInvalid';

    const ciudad = this.formCiudad().trim();
    if ((ciudad && !SOLO_LETRAS.test(ciudad)) || (!ciudad && intento)) e.ciudad = 'adminAirports.errCityInvalid';

    const pais = this.formPais().trim();
    if ((pais && !SOLO_LETRAS.test(pais)) || (!pais && intento)) e.pais = 'adminAirports.errCountryInvalid';

    const latStr = this.formLatitud().trim();
    const lonStr = this.formLongitud().trim();
    if ((latStr !== '') !== (lonStr !== '')) {
      if (!latStr) e.latitud = 'adminAirports.errCoordsPair';
      if (!lonStr) e.longitud = 'adminAirports.errCoordsPair';
    }
    if (latStr !== '') {
      const lat = Number(latStr);
      if (Number.isNaN(lat) || lat < -90 || lat > 90) e.latitud = 'adminAirports.errLatRange';
    }
    if (lonStr !== '') {
      const lon = Number(lonStr);
      if (Number.isNaN(lon) || lon < -180 || lon > 180) e.longitud = 'adminAirports.errLonRange';
    }

    return e;
  });

  ngOnInit(): void {
    this.cargar();
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.modalFormularioAbierto()) this.cerrarModalFormulario();
    if (this.modalBajaAbierto()) this.cancelarBaja();
  }

  cargar(): void {
    this.cargando.set(true);
    this.error.set(false);

    this.aeropuertoService.getTodos().subscribe({
      next: (lista) => {
        this.aeropuertos.set(lista ?? []);
        this.cargando.set(false);
      },
      error: () => {
        this.error.set(true);
        this.cargando.set(false);
      },
    });
  }

  limpiarAlertas(): void {
    this.mensajeExito.set(null);
  }

  limpiarFiltros(): void {
    this.nombre.set('');
    this.codigoIata.set('');
    this.ciudad.set('');
    this.pais.set('');
  }

  // ---- Handlers de inputs ----
  valor(event: Event): string {
    return (event.target as HTMLInputElement).value;
  }

  actualizarCoordenada(campo: 'lat' | 'lon', valor: unknown): void {
    const texto = valor === null || valor === undefined ? '' : String(valor);
    if (campo === 'lat') this.formLatitud.set(texto);
    else this.formLongitud.set(texto);
  }

  // ================= Alta y Modificación de Aeropuerto =================

  abrirModalAlta(): void {
    this.limpiarAlertas();
    this.formularioError.set(null);
   this.intentoGuardar.set(false);
    this.aeropuertoEnEdicion.set(null);
    this.formNombre.set('');
    this.formCodigoIata.set('');
    this.formCiudad.set('');
    this.formPais.set('');
    this.formLatitud.set('');
    this.formLongitud.set('');
    this.modalFormularioAbierto.set(true);
  }

  abrirModalEdicion(a: Aeropuerto): void {
    this.limpiarAlertas();
    this.formularioError.set(null);
    this.intentoGuardar.set(false);
    this.aeropuertoEnEdicion.set(a);
    this.formNombre.set(a.nombre);
    this.formCodigoIata.set(a.codigoIata);
    this.formCiudad.set(a.ciudad);
    this.formPais.set(a.pais);
    this.formLatitud.set(a.latitud != null ? String(a.latitud) : '');
    this.formLongitud.set(a.longitud != null ? String(a.longitud) : '');
    this.modalFormularioAbierto.set(true);
  }

  cerrarModalFormulario(): void {
    this.modalFormularioAbierto.set(false);
    this.aeropuertoEnEdicion.set(null);
    this.formularioError.set(null);
  }

  guardar(): void {
    const nombre = this.formNombre().trim();
    const codigoIata = this.formCodigoIata().trim().toUpperCase();
    const ciudad = this.formCiudad().trim();
    const pais = this.formPais().trim();

        this.intentoGuardar.set(true);
    // Los errores ya se muestran debajo de cada campo
    if (Object.keys(this.errores()).length > 0) return;

    this.guardando.set(true);
    this.formularioError.set(null);

    const dto: AeropuertoRequest = { nombre, codigoIata, ciudad, pais };
    const latStr = this.formLatitud().trim();
    const lonStr = this.formLongitud().trim();
    if (latStr !== '' && lonStr !== '') {
      dto.latitud = Number(latStr);
      dto.longitud = Number(lonStr);
    }
    const actual = this.aeropuertoEnEdicion();
    const peticion = actual
      ? this.aeropuertoService.actualizarAeropuerto(actual.id, dto)
      : this.aeropuertoService.crearAeropuerto(dto);

    peticion.subscribe({
      next: () => {
        this.guardando.set(false);
        this.cerrarModalFormulario();
        this.mensajeExito.set(
          this.i18n.t(actual ? 'adminAirports.successUpdated' : 'adminAirports.successCreated')
        );
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.guardando.set(false);
        const msg = err.error?.message || this.i18n.t('common.error');
        this.formularioError.set(msg);
      },
    });
  }

  // ================= Baja de Aeropuerto =================

  abrirModalBaja(a: Aeropuerto): void {
    this.limpiarAlertas();
    this.cerrandoBaja.set(false);
    this.aeropuertoAEliminar.set(a);
    this.modalBajaAbierto.set(true);
  }

  /** El usuario eligió no dar de baja: se cierra el aviso y se informa con un toast. */
  cancelarBaja(): void {
    const a = this.aeropuertoAEliminar();
    if (!a || this.eliminando() || this.cerrandoBaja()) return;
    this.cerrarAlertaBaja();
    this.mostrarToast(this.i18n.t('adminAirports.toastDeleteCancelled', { code: a.codigoIata }), 'info');
  }

  confirmarBaja(): void {
    const a = this.aeropuertoAEliminar();
    if (!a) return;

    this.eliminando.set(true);
    this.aeropuertoService.eliminarAeropuerto(a.id).subscribe({
      next: () => {
        this.eliminando.set(false);
        this.cerrarAlertaBaja();
        this.mostrarToast(this.i18n.t('adminAirports.successDeleted'), 'exito');
        this.cargar();
      },
      error: (err: HttpErrorResponse) => {
        this.eliminando.set(false);
        // 409: el backend no deja borrarlo porque hay vuelos que usan este aeropuerto
        const msg =
          err.status === 409
            ? this.i18n.t('adminAirports.errInUse')
            : err.error?.message || this.i18n.t('common.error');
        this.cerrarAlertaBaja();
        this.mostrarToast(msg, 'error');
      },
    });
  }

  private cerrarAlertaBaja(): void {
    this.cerrarConAnimacion(this.cerrandoBaja, () => {
      this.modalBajaAbierto.set(false);
      this.aeropuertoAEliminar.set(null);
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

  // ---- Toast ----
  private mostrarToast(texto: string, tipo: Toast['tipo']): void {
    clearTimeout(this.toastTimer);
    this.toast.set({ texto, tipo });
    this.toastTimer = setTimeout(() => this.toast.set(null), 4000);
  }

  cerrarToast(): void {
    clearTimeout(this.toastTimer);
    this.toast.set(null);
  }

  // ---- Helpers ----
  private normalizar(s: string): string {
    return s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
}
