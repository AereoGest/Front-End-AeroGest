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

  it('valida la capacidad de carga disponible del avión al seleccionar equipaje', () => {
    service.equipajes.set([
      { id: 1, tipo: 'CABINA', peso: 10, precio: 5000 },
      { id: 2, tipo: 'BODEGA', peso: 25, precio: 15000 },
    ]);
    service.capacidadCarga.set({
      capacidadMaximaKg: 500,
      pesoOcupadoKg: 470,
      pesoDisponibleKg: 30,
    });
    service.pasajeros.set([
      {
        asiento: '12A',
        claseAsiento: 'Economica',
        precioAsiento: 0,
        nombre: 'Ana',
        apellido: 'Gomez',
        tipoDocumento: 'DNI',
        documento: '35111222',
        fechaNacimiento: '1990-01-01',
        email: '',
        equipajeIds: [2], // 25 kg
        asistenciaId: '',
      },
    ]);

    expect(service.pesoEquipajeSeleccionado()).toBe(25);
    expect(service.pesoRestanteCarga()).toBe(5);
    expect(service.excedeCapacidadCarga()).toBe(false);
    expect(service.puedeAgregarEquipaje({ id: 1, tipo: 'CABINA', peso: 10, precio: 5000 }, false)).toBe(false);
    expect(service.puedeAgregarEquipaje({ id: 2, tipo: 'BODEGA', peso: 25, precio: 15000 }, true)).toBe(true);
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

  it('aplica descuento promocional vigente sobre el precio base del vuelo', () => {
    service.vuelo.set({
      id: '15',
      precioVuelo: 100000,
    } as any);
    service.descuentoVuelo.set({
      id: 1,
      vueloId: 15,
      rutaVuelo: 'Buenos Aires (EZE) → Córdoba (COR)',
      fechaSalidaVuelo: '2026-12-20',
      precioOriginal: 100000,
      precioConDescuento: 80000,
      porcentaje: 20,
      descripcion: 'Promo verano',
      fechaInicio: '2026-12-01',
      fechaFin: '2026-12-31',
      activo: true,
      vigente: true,
    });
    service.tarifas.set({ tasaImpuesto: 0.21, tasaServicio: 0.05, tasaDescuentoPersonal: 0.4 });
    service.pasajeros.set([
      {
        asiento: '',
        claseAsiento: '',
        precioAsiento: 0,
        nombre: 'Sofía',
        apellido: 'López',
        tipoDocumento: 'DNI',
        documento: '38123456',
        fechaNacimiento: '1994-03-10',
        email: '',
        equipajeIds: [],
        asistenciaId: '',
      },
    ]);

    (auth as any).rolActual.set('ROLE_USUARIO');
    expect(service.precioUnitarioVuelo()).toBe(80000);
    expect(service.tarifaBase()).toBe(80000);
    // 80000 + 16800 (21%) = 96800; serv = round(96800 * 0.05) = 4840; total = 101640
    expect(service.impuestos()).toBe(16800);
    expect(service.servicio()).toBe(4840);
    expect(service.total()).toBe(101640);
  });
});
