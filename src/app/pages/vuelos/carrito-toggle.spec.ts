import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Vuelos } from './vuelos';
import { Auth } from '../../services/auth';
import { Vuelo } from '../../Models/Vuelo';

const vuelo = { id: '10' } as unknown as Vuelo;

describe('Botón de carrito en la lista de vuelos', () => {
  let c: any;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
    vi.spyOn(TestBed.inject(Auth), 'estaAutenticado').mockReturnValue(true);
    http = TestBed.inject(HttpTestingController);
    c = TestBed.createComponent(Vuelos).componentInstance;
  });

  function cargarCarrito(items: object[]) {
    c.cargarCarrito();
    http.match((r) => r.method === 'GET' && r.url.endsWith('/carrito')).forEach((r) => r.flush({ id: 1, personaId: 1, items }));
  }

  it('si el vuelo no está en el carrito, lo agrega', () => {
    cargarCarrito([]);
    expect(c.enCarrito(10)).toBe(false);
    c.toggleCarrito(vuelo);
    http.expectOne((r) => r.method === 'POST' && r.url.endsWith('/carrito/items')).flush({ id: 55, vueloId: 10, cantidad: 1 });
    expect(c.enCarrito(10)).toBe(true);
  });

  it('si el vuelo ya está en el carrito, lo quita en vez de sumar otro', () => {
    cargarCarrito([{ id: 55, vueloId: 10, cantidad: 2 }]);
    expect(c.enCarrito(10)).toBe(true);
    c.toggleCarrito(vuelo);
    http.expectNone((r) => r.method === 'POST');
    http.expectOne((r) => r.method === 'DELETE' && r.url.endsWith('/carrito/items/55')).flush(null);
    expect(c.enCarrito(10)).toBe(false);
  });

  it('Elegir un vuelo que ya está en el carrito no suma otro pasaje', () => {
    cargarCarrito([{ id: 55, vueloId: 10, cantidad: 1 }]);
    c.elegirVuelo(vuelo);
    http.expectNone((r) => r.method === 'POST');
  });
});