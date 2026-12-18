import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Soporte } from './soporte';
import { Auth } from '../../services/auth';
import { I18nService } from '../../services/i18n';
import { ThemeService } from '../../services/theme';

describe('Soporte', () => {
  let component: Soporte;
  let fixture: ComponentFixture<Soporte>;
  let httpMock: HttpTestingController;
  let auth: Auth;
  let i18n: I18nService;
  let theme: ThemeService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [Soporte],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(Auth);
    i18n = TestBed.inject(I18nService);
    theme = TestBed.inject(ThemeService);

    fixture = TestBed.createComponent(Soporte);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/soporte/faqs') && r.method === 'GET').flush([
      {
        id: 1,
        pregunta: '¿Cómo hago check-in?',
        respuesta: 'Desde Mis reservas.',
        categoria: 'Check-in',
        palabrasClave: 'checkin',
        orden: 1,
        activa: true,
        fechaCreacion: '2026-12-17T10:00:00',
        fechaActualizacion: null,
      },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('carga las FAQs activas desde la BDD y permite filtrarlas', () => {
    expect((component as any).faqs().length).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('¿Cómo hago check-in?');

    (component as any).busquedaFaq.set('millas');
    expect((component as any).faqsFiltradas().length).toBe(0);
  });

  it('envía una consulta al asistente IA y muestra la respuesta', () => {
    (component as any).seleccionarTab('ia');
    (component as any).enviarPreguntaIa('¿Qué vuelos hay?');

    const req = httpMock.expectOne((r) => r.url.endsWith('/soporte/ia/chat') && r.method === 'POST');
    expect(req.request.body.mensaje).toBe('¿Qué vuelos hay?');
    req.flush({
      respuesta: 'Hay vuelos disponibles a Bariloche.',
      proveedor: 'OPENROUTER',
      sugerirSoporteHumano: false,
      sugerencias: [],
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Hay vuelos disponibles a Bariloche.');
  });

  it('permite crear una conversación de soporte humano cuando el usuario está autenticado y soporta ES/EN y tema', () => {
    (auth as any).sesion.set(true);
    (component as any).seleccionarTab('humano');
    httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones/mias')).flush([]);

    (component as any).iniciarNuevaConsulta();
    (component as any).nuevoAsunto.set('Consulta equipaje');
    (component as any).nuevoMensaje.set('¿Cuántos kilos permite bodega?');
    (component as any).crearConversacion();

    const postReq = httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones') && r.method === 'POST');
    postReq.flush({
      id: 10,
      asunto: 'Consulta equipaje',
      estado: 'ABIERTA',
      usuarioEmail: 'cli@test.com',
      usuarioNombre: 'Ana',
      agenteEmail: null,
      agenteNombre: null,
      fechaCreacion: '2026-12-17T10:00:00',
      fechaActualizacion: '2026-12-17T10:00:00',
      fechaCierre: null,
      mensajes: [],
    });
    httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones/mias')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones/10')).flush({
      id: 10,
      asunto: 'Consulta equipaje',
      estado: 'ABIERTA',
      usuarioEmail: 'cli@test.com',
      usuarioNombre: 'Ana',
      agenteEmail: null,
      agenteNombre: null,
      fechaCreacion: '2026-12-17T10:00:00',
      fechaActualizacion: '2026-12-17T10:00:00',
      fechaCierre: null,
      mensajes: [],
    });

    i18n.setLang('en');
    theme.set('dark');
    fixture.detectChanges();
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(fixture.nativeElement.textContent).toContain('How can we help you?');
  });
});
