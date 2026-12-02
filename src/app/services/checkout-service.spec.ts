import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CheckoutService } from './checkout-service';
import { Auth } from './auth';

describe('CheckoutService', () => {
  let service: CheckoutService;
  let auth: Auth;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CheckoutService);
    auth = TestBed.inject(Auth);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('envía ECONOMICA y sin asientoId cuando el pasajero no seleccionó asiento (random)', () => {
    service.item.set({ id: 1, carritoId: 1, vueloId: 10, cantidad: 1, claseVuelo: 'PRIMERA' });
    service.pasajeros.set([
      {
        asiento: '',
        claseAsiento: '',
        categoriaAsiento: undefined,
        precioAsiento: 0,
        asientoBackendId: null,
        nombre: 'Juan',
        apellido: 'Pérez',
        tipoDocumento: 'DNI',
        documento: '35123456',
        fechaNacimiento: '1990-05-15',
        email: 'juan@test.com',
        equipajeIds: [],
        asistenciaId: '',
      },
    ]);

    const req = (service as any).armarReserva();
    expect(req.pasajes[0].asientoId).toBeUndefined();
    expect(req.pasajes[0].clasesVuelo).toBe('ECONOMICA');
  });

  it('aplica 40% de descuento automático para ROLE_EMPLEADO y ROLE_ADMIN, y 0% para ROLE_USUARIO', () => {
    service.vuelo.set({
      id: '10',
      precioVuelo: 100000,
    } as any);
    service.tarifas.set({ tasaImpuesto: 0.21, tasaServicio: 0.05, tasaDescuentoPersonal: 0.4 });
    service.pasajeros.set([
      {
        asiento: '',
        claseAsiento: '',
        precioAsiento: 0,
        nombre: 'Juan',
        apellido: 'Pérez',
        tipoDocumento: 'DNI',
        documento: '35123456',
        fechaNacimiento: '1990-05-15',
        email: '',
        equipajeIds: [],
        asistenciaId: '',
      },
    ]);

    // Base 100000 + 21000 imp + 6050 serv = 127050 bruto
    (auth as any).rolActual.set('ROLE_USUARIO');
    expect(service.aplicaDescuentoPersonal()).toBe(false);
    expect(service.descuentoPersonal()).toBe(0);
    expect(service.total()).toBe(127050);

    (auth as any).rolActual.set('ROLE_EMPLEADO');
    expect(service.aplicaDescuentoPersonal()).toBe(true);
    expect(service.descuentoPersonal()).toBe(50820);
    expect(service.total()).toBe(76230);

    (auth as any).rolActual.set('ROLE_ADMIN');
    expect(service.aplicaDescuentoPersonal()).toBe(true);
    expect(service.descuentoPersonal()).toBe(50820);
    expect(service.total()).toBe(76230);
  });
});
