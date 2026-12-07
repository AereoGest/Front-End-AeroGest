import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AlertaPrecioService } from './alerta-precio-service';
import { AlertaPrecio } from '../Models/AlertaPrecio';

describe('AlertaPrecioService', () => {
  let service: AlertaPrecioService;
  let httpMock: HttpTestingController;

  const alertaMock: AlertaPrecio = {
    id: 1,
    vueloId: 10,
    origenCiudad: 'Buenos Aires',
    origenIata: 'EZE',
    destinoCiudad: 'Córdoba',
    destinoIata: 'COR',
    rutaVuelo: 'Buenos Aires (EZE) → Córdoba (COR)',
    fechaSalida: '2027-01-15',
    horaSalida: '10:00:00',
    horaLlegada: '11:30:00',
    escala: false,
    estadoVuelo: 'PROGRAMADO',
    precioActual: 95000,
    precioReferencia: 110000,
    precioObjetivo: 100000,
    diferenciaPrecio: -15000,
    activa: true,
    fechaCreacion: '2026-12-07T01:00:00',
    fechaActualizacion: null,
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(AlertaPrecioService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('consulta alertas activas del usuario', () => {
    let resultado: AlertaPrecio[] = [];
    service.obtenerActivas().subscribe((res) => (resultado = res));

    const req = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/activas') && r.method === 'GET');
    req.flush([alertaMock]);
    expect(resultado.length).toBe(1);
    expect(resultado[0].vueloId).toBe(10);
  });

  it('crea o actualiza una alerta para un vuelo específico', () => {
    let resultado: AlertaPrecio | undefined;
    service.crearOActualizar(10, { precioObjetivo: 90000, activa: true }).subscribe((res) => (resultado = res));

    const req = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/vuelos/10') && r.method === 'POST');
    expect(req.request.body).toEqual({ precioObjetivo: 90000, activa: true });
    req.flush(alertaMock);
    expect(resultado?.id).toBe(1);
  });

  it('cambia estado y elimina una alerta por id', () => {
    service.cambiarEstado(1, false).subscribe();
    const patchReq = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/1/estado') && r.method === 'PATCH');
    expect(patchReq.request.body).toEqual({ activa: false });
    patchReq.flush({ ...alertaMock, activa: false });

    service.eliminar(1).subscribe();
    const delReq = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/1') && r.method === 'DELETE');
    delReq.flush(null);
  });
});
