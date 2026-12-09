import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { describe, expect, it, beforeEach, afterEach } from 'vitest';
import { DescuentosAdmin } from './descuentos-admin';
import { DescuentoVuelo } from '../../../Models/DescuentoVuelo';

describe('DescuentosAdmin', () => {
  let component: DescuentosAdmin;
  let fixture: ComponentFixture<DescuentosAdmin>;
  let httpMock: HttpTestingController;

  const descuentoMock: DescuentoVuelo = {
    id: 1,
    vueloId: 10,
    rutaVuelo: 'Buenos Aires (EZE) → Mendoza (MDZ)',
    fechaSalidaVuelo: '2027-01-15',
    precioOriginal: 100000,
    precioConDescuento: 80000,
    porcentaje: 20,
    descripcion: 'Promo verano',
    fechaInicio: '2026-12-01',
    fechaFin: '2027-01-31',
    activo: true,
    vigente: true,
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [DescuentosAdmin],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(DescuentosAdmin);
    component = fixture.componentInstance;
    httpMock = TestBed.inject(HttpTestingController);
    fixture.detectChanges();

    httpMock.expectOne((req) => req.url.endsWith('/descuentos') && req.method === 'GET').flush([descuentoMock]);
    httpMock.expectOne((req) => req.url.includes('/vuelos') && req.method === 'GET').flush([]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('carga y lista los descuentos existentes', () => {
    expect((component as any).descuentos().length).toBe(1);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Buenos Aires (EZE) → Mendoza (MDZ)');
    expect(el.textContent).toContain('20%');
  });

  it('valida rango de porcentaje y orden de fechas antes de enviar', () => {
    (component as any).abrirModalNuevo();
    (component as any).formVueloId.set(10);
    (component as any).formPorcentaje.set(95);
    (component as any).guardar();
    expect((component as any).errorFormulario()).toBeTruthy();

    (component as any).formPorcentaje.set(25);
    (component as any).formFechaInicio.set('2027-02-10');
    (component as any).formFechaFin.set('2027-02-01');
    (component as any).guardar();
    expect((component as any).errorFormulario()).toBeTruthy();
  });

  it('crea un descuento nuevo y lo agrega a la tabla', () => {
    (component as any).abrirModalNuevo();
    (component as any).formVueloId.set(12);
    (component as any).formPorcentaje.set(15);
    (component as any).formDescripcion.set('Escapada');
    (component as any).formFechaInicio.set('2027-01-01');
    (component as any).formFechaFin.set('2027-01-10');
    (component as any).guardar();

    const req = httpMock.expectOne((r) => r.url.endsWith('/descuentos') && r.method === 'POST');
    expect(req.request.body.vueloId).toBe(12);
    expect(req.request.body.porcentaje).toBe(15);
    req.flush({ ...descuentoMock, id: 2, vueloId: 12, porcentaje: 15, descripcion: 'Escapada' });

    expect((component as any).descuentos().length).toBe(2);
    expect((component as any).modalAbierto()).toBe(false);
  });

  it('elimina un descuento al confirmar', () => {
    (component as any).confirmarEliminacion(descuentoMock);
    (component as any).ejecutarEliminacion();

    const req = httpMock.expectOne((r) => r.url.endsWith('/descuentos/1') && r.method === 'DELETE');
    req.flush(null);

    expect((component as any).descuentos().length).toBe(0);
  });
});
