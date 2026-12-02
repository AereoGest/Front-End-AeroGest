import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CheckoutService } from './checkout-service';

describe('CheckoutService', () => {
  let service: CheckoutService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(CheckoutService);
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
});
