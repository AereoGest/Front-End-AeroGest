import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SoporteAdmin } from './soporte-admin';

describe('SoporteAdmin', () => {
  let component: SoporteAdmin;
  let fixture: ComponentFixture<SoporteAdmin>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoporteAdmin],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SoporteAdmin);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/faqs')).flush([
      {
        id: 1,
        pregunta: '¿Cómo hago check-in?',
        respuesta: 'Desde Mis reservas.',
        categoria: 'Check-in',
        palabrasClave: null,
        orden: 1,
        activa: true,
        fechaCreacion: '2026-12-17T10:00:00',
        fechaActualizacion: null,
      },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/conocimiento')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/ia-keys')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/legal')).flush([]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('permite crear una nueva FAQ en la BDD desde el panel admin', () => {
    (component as any).abrirNuevaFaq();
    (component as any).fPregunta.set('¿Aceptan mascotas?');
    (component as any).fRespuesta.set('Sí, hasta 8 kg en cabina.');
    (component as any).fCategoria.set('Mascotas');
    (component as any).guardarFaq();

    const req = httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/faqs') && r.method === 'POST');
    expect(req.request.body.pregunta).toBe('¿Aceptan mascotas?');
    req.flush({
      id: 2,
      pregunta: '¿Aceptan mascotas?',
      respuesta: 'Sí, hasta 8 kg en cabina.',
      categoria: 'Mascotas',
      palabrasClave: null,
      orden: 2,
      activa: true,
      fechaCreacion: '2026-12-17T10:05:00',
      fechaActualizacion: null,
    });

    expect((component as any).faqs().length).toBe(2);
    expect((component as any).modalFaqAbierto()).toBe(false);
  });

  it('permite crear conocimiento personalizado para la IA', () => {
    (component as any).abrirNuevoConocimiento();
    (component as any).kTitulo.set('Equipaje especial');
    (component as any).kContenido.set('Instrumentos musicales pueden viajar en cabina.');
    (component as any).guardarConocimiento();

    const req = httpMock.expectOne((r) => r.url.endsWith('/soporte/admin/conocimiento') && r.method === 'POST');
    expect(req.request.body.titulo).toBe('Equipaje especial');
    req.flush({
      id: 10,
      titulo: 'Equipaje especial',
      contenido: 'Instrumentos musicales pueden viajar en cabina.',
      activo: true,
      fechaCreacion: '2026-12-17T10:05:00',
      fechaActualizacion: null,
    });

    expect((component as any).conocimiento().length).toBe(1);
  });
});
