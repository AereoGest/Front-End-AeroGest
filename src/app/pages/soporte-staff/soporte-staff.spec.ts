import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SoporteStaff } from './soporte-staff';

describe('SoporteStaff', () => {
  let component: SoporteStaff;
  let fixture: ComponentFixture<SoporteStaff>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SoporteStaff],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(SoporteStaff);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/soporte/staff/conversaciones') && r.method === 'GET').flush([
      {
        id: 1,
        asunto: 'Equipaje',
        estado: 'ABIERTA',
        usuarioEmail: 'cli@test.com',
        usuarioNombre: 'Ana',
        agenteEmail: null,
        agenteNombre: null,
        fechaCreacion: '2026-12-17T10:00:00',
        fechaActualizacion: '2026-12-17T10:00:00',
        fechaCierre: null,
      },
    ]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('lista conversaciones para staff y permite responder', () => {
    expect((component as any).conversaciones().length).toBe(1);

    (component as any).abrir(1);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones/1')).flush({
      id: 1,
      asunto: 'Equipaje',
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

    (component as any).respuesta.set('Hola Ana, ya te ayudamos.');
    (component as any).responder();

    const postReq = httpMock.expectOne((r) => r.url.endsWith('/soporte/staff/conversaciones/1/responder') && r.method === 'POST');
    expect(postReq.request.body.contenido).toBe('Hola Ana, ya te ayudamos.');
    postReq.flush({
      id: 99,
      tipoRemitente: 'STAFF',
      remitenteNombre: 'Sofia (Soporte)',
      contenido: 'Hola Ana, ya te ayudamos.',
      fechaEnvio: '2026-12-17T10:05:00',
    });
    httpMock.expectOne((r) => r.url.endsWith('/soporte/staff/conversaciones')).flush([]);
    httpMock.expectOne((r) => r.url.endsWith('/soporte/conversaciones/1')).flush({
      id: 1,
      asunto: 'Equipaje',
      estado: 'EN_ATENCION',
      usuarioEmail: 'cli@test.com',
      usuarioNombre: 'Ana',
      agenteEmail: 'staff@test.com',
      agenteNombre: 'Sofia',
      fechaCreacion: '2026-12-17T10:00:00',
      fechaActualizacion: '2026-12-17T10:05:00',
      fechaCierre: null,
      mensajes: [],
    });

    expect((component as any).conversacionActiva()?.estado).toBe('EN_ATENCION');
  });
});
