import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it, beforeEach, vi } from 'vitest';
import { Vuelos } from './vuelos';
import { Auth } from '../../services/auth';
import { Vuelo } from '../../Models/Vuelo';

describe('Vuelos', () => {
  let component: Vuelos;
  let fixture: ComponentFixture<Vuelos>;
  let httpMock: HttpTestingController;
  let auth: Auth;

  const vueloEjemplo = {
    id: '10',
    fechaSalida: '2027-02-10',
    horaSalida: '10:00:00',
    fechaLlegada: '2027-02-10',
    horaLlegada: '12:00:00',
    precioVuelo: 120000,
    escala: false,
    estado: 'PROGRAMADO',
    aeropuertoOrigen: { id: 1, ciudad: 'Buenos Aires', codigoIata: 'EZE', nombre: 'Ezeiza', pais: 'Argentina' },
    aeropuertoDestino: { id: 2, ciudad: 'Córdoba', codigoIata: 'COR', nombre: 'Ambrosio', pais: 'Argentina' },
  } as unknown as Vuelo;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Vuelos],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    }).compileComponents();

    auth = TestBed.inject(Auth);
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Vuelos);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('debería crearse correctamente', () => {
    expect(component).toBeTruthy();
  });

  it('exige sesión iniciada para abrir el modal de alerta de precio', () => {
    vi.spyOn(auth, 'estaAutenticado').mockReturnValue(false);
    (component as any).abrirModalAlerta(vueloEjemplo);
    expect((component as any).alertaModalVuelo()).toBeNull();
    expect((component as any).mensajeError()).toBeTruthy();
  });

  it('valida precio objetivo y guarda alerta de precio cuando el usuario está autenticado', () => {
    vi.spyOn(auth, 'estaAutenticado').mockReturnValue(true);
    (component as any).abrirModalAlerta(vueloEjemplo);
    expect((component as any).alertaModalVuelo()).toBe(vueloEjemplo);

    (component as any).alertaPrecioObjetivo.set('-50');
    (component as any).guardarAlerta();
    expect((component as any).alertaError()).toBeTruthy();

    (component as any).alertaPrecioObjetivo.set('95000');
    (component as any).guardarAlerta();

    const req = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/vuelos/10') && r.method === 'POST');
    expect(req.request.body).toEqual({ precioObjetivo: 95000, activa: true });
    req.flush({
      id: 7,
      vueloId: 10,
      origenCiudad: 'Buenos Aires',
      origenIata: 'EZE',
      destinoCiudad: 'Córdoba',
      destinoIata: 'COR',
      rutaVuelo: 'Buenos Aires (EZE) → Córdoba (COR)',
      fechaSalida: '2027-02-10',
      horaSalida: '10:00:00',
      horaLlegada: '12:00:00',
      escala: false,
      estadoVuelo: 'PROGRAMADO',
      precioActual: 120000,
      precioReferencia: 120000,
      precioObjetivo: 95000,
      diferenciaPrecio: 0,
      activa: true,
      fechaCreacion: '2026-12-07T01:00:00',
      fechaActualizacion: null,
    });

    expect((component as any).tieneAlertaActiva(10)).toBe(true);
    expect((component as any).alertaModalVuelo()).toBeNull();
  });
});
