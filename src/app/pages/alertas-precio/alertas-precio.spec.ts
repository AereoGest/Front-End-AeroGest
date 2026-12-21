import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AlertasPrecio } from './alertas-precio';
import { AlertaPrecio } from '../../Models/AlertaPrecio';
import { I18nService } from '../../services/i18n';
import { ThemeService } from '../../services/theme';

describe('AlertasPrecio', () => {
  let component: AlertasPrecio;
  let fixture: ComponentFixture<AlertasPrecio>;
  let httpMock: HttpTestingController;
  let i18n: I18nService;
  let theme: ThemeService;

  const alertaActiva: AlertaPrecio = {
    id: 1,
    vueloId: 10,
    origenCiudad: 'Buenos Aires',
    origenIata: 'EZE',
    destinoCiudad: 'Madrid',
    destinoIata: 'MAD',
    rutaVuelo: 'Buenos Aires (EZE) → Madrid (MAD)',
    fechaSalida: '2027-03-10',
    horaSalida: '18:30:00',
    horaLlegada: '10:45:00',
    escala: false,
    estadoVuelo: 'PROGRAMADO',
    precioActual: 780000,
    precioReferencia: 850000,
    precioObjetivo: 800000,
    diferenciaPrecio: -70000,
    activa: true,
    fechaCreacion: '2026-12-07T01:00:00',
    fechaActualizacion: null,
  };

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AlertasPrecio],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    i18n = TestBed.inject(I18nService);
    theme = TestBed.inject(ThemeService);

    fixture = TestBed.createComponent(AlertasPrecio);
    component = fixture.componentInstance;
    fixture.detectChanges();

    httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/activas') && r.method === 'GET').flush([alertaActiva]);
    httpMock.expectOne((r) => r.url.endsWith('/descuentos/vigentes') && r.method === 'GET').flush([]);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('carga y muestra las alertas activas con variación de precio', () => {
    expect((component as any).alertas().length).toBe(1);
    expect((component as any).cantidadActivas()).toBe(1);
    expect((component as any).cantidadBajaron()).toBe(1);
    const el: HTMLElement = fixture.nativeElement;
    expect(el.textContent).toContain('Buenos Aires (EZE) → Madrid (MAD)');
  });

  it('al pausar una alerta desde la pestaña Activas la quita del listado activo', () => {
    (component as any).alternarEstado(alertaActiva);

    const req = httpMock.expectOne((r) => r.url.endsWith('/alertas-precio/1/estado') && r.method === 'PATCH');
    expect(req.request.body).toEqual({ activa: false });
    req.flush({ ...alertaActiva, activa: false });
    fixture.detectChanges();

    expect((component as any).alertas().length).toBe(0);
  });

  it('al cambiar a Todas consulta /api/alertas-precio y soporta ES/EN y claro/oscuro', () => {
    (component as any).cambiarFiltro('todas');
    httpMock.expectOne((r) => r.url.endsWith('/alertas-precio') && r.method === 'GET').flush([
      alertaActiva,
      { ...alertaActiva, id: 2, vueloId: 11, activa: false },
    ]);
    httpMock.expectOne((r) => r.url.endsWith('/descuentos/vigentes') && r.method === 'GET').flush([]);
    fixture.detectChanges();

    expect((component as any).alertas().length).toBe(2);

    i18n.setLang('en');
    theme.set('dark');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('My price alerts');
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

    i18n.setLang('es');
    theme.set('light');
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Mis alertas de precios');
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });
});
