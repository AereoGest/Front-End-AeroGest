import { describe, expect, it } from 'vitest';
import {
  calcularMejorDescuentoReserva,
  calcularMejorDescuentoUnitario,
} from './descuentos.util';
import {
  esCuitCuilValido,
  esDniValido,
  esEmailValido,
  esIdFiscalExteriorValido,
  esMayorDeEdad,
  esNombreValido,
  esPasaporteValido,
  esPasswordValida,
  esTelefonoInternacionalValido,
  MODELO_AVION_REGEX,
  normalizarEmail,
  sanitizarDni,
  sanitizarPasaporte,
  sanitizarTelefonoInternacional,
  sanitizarVencimientoTarjeta,
  tipoComprobantePara,
  webpCloudinaryUrl,
} from './validaciones.util';
import {
  ddMmAaaaAIso,
  formatearDuracionVuelo,
  formatearFechaArg,
} from './fechas.util';
import { DescuentoVuelo } from '../Models/DescuentoVuelo';

describe('Auditoría integral - Utilidades de frontend', () => {
  describe('Selección del mejor descuento único (no acumulativo)', () => {
    const promo60: DescuentoVuelo = {
      id: 1,
      vueloId: 10,
      rutaVuelo: 'EZE → COR',
      fechaSalidaVuelo: '2026-06-15',
      porcentaje: 60,
      descripcion: 'Promo 60%',
      fechaInicio: '2026-01-01',
      fechaFin: '2026-12-31',
      activo: true,
      vigente: true,
      precioOriginal: 100000,
      precioConDescuento: 40000,
    };

    const promo20: DescuentoVuelo = {
      ...promo60,
      id: 2,
      porcentaje: 20,
      descripcion: 'Promo 20%',
      precioConDescuento: 80000,
    };

    it('elige 60% promocional sobre 40% personal para un empleado (unitario)', () => {
      const res = calcularMejorDescuentoUnitario(100000, promo60, true, 0.4);
      expect(res.tipo).toBe('PROMOCIONAL');
      expect(res.porcentajeAplicado).toBe(60);
      expect(res.precioFinal).toBe(40000);
    });

    it('elige 40% personal sobre 20% promocional para un empleado (unitario)', () => {
      const res = calcularMejorDescuentoUnitario(100000, promo20, true, 0.4);
      expect(res.tipo).toBe('PERSONAL');
      expect(res.porcentajeAplicado).toBe(40);
      expect(res.precioFinal).toBe(60000);
    });

    it('nunca acumula descuentos en el cálculo de reserva', () => {
      const res60 = calcularMejorDescuentoReserva({
        precioOriginalUnitario: 100000,
        cantidadPasajes: 1,
        extras: 0,
        tasaImpuesto: 0.21,
        tasaServicio: 0.05,
        promoVigente: promo60,
        esPersonal: true,
        tasaPersonal: 0.4,
      });
      expect(res60.tipo).toBe('PROMOCIONAL');
      expect(res60.porcentajePromocional).toBe(60);
      expect(res60.montoDescuentoPersonal).toBe(0);

      const res20 = calcularMejorDescuentoReserva({
        precioOriginalUnitario: 100000,
        cantidadPasajes: 1,
        extras: 0,
        tasaImpuesto: 0.21,
        tasaServicio: 0.05,
        promoVigente: promo20,
        esPersonal: true,
        tasaPersonal: 0.4,
      });
      expect(res20.tipo).toBe('PERSONAL');
      expect(res20.porcentajePersonal).toBe(40);
      expect(res20.montoDescuentoPromocional).toBe(0);
    });
  });

  describe('Validaciones de datos personales, aeronaves y facturación (Hojas QA)', () => {
    it('valida emails estrictos rechazando espacios y dominios sin extensión', () => {
      expect(esEmailValido('usuario@dominio.com.ar')).toBe(true);
      expect(esEmailValido('nombre.apellido@org.org')).toBe(true);
      expect(esEmailValido('a@b')).toBe(false);
      expect(esEmailValido(' user@test.com')).toBe(false);
      expect(esEmailValido('user @test.com')).toBe(false);
      expect(normalizarEmail('  User@Test.COM  ')).toBe('user@test.com');
    });

    it('valida contraseñas de 8 a 64 ASCII sin espacios ni emojis', () => {
      expect(esPasswordValida('Clave$2026')).toBe(true);
      expect(esPasswordValida('Clave$2026😀')).toBe(false);
      expect(esPasswordValida('Clave $2026')).toBe(false);
      expect(esPasswordValida('A$a' + 'x'.repeat(62))).toBe(false);
    });

    it('valida nombres/apellidos con tildes, diéresis, guion y apóstrofe, mínimo 2 letras', () => {
      expect(esNombreValido("O'Connor")).toBe(true);
      expect(esNombreValido('Agüero-Pérez')).toBe(true);
      expect(esNombreValido('A')).toBe(false);
      expect(esNombreValido(' - ')).toBe(false);
      expect(esNombreValido('Juan123')).toBe(false);
    });

    it('valida DNI (sin 00000000), pasaporte (6-9 alnum) y sanitización de pegado', () => {
      expect(esDniValido('47666666')).toBe(true);
      expect(esDniValido('00000000')).toBe(false);
      expect(sanitizarDni('47.666.666')).toBe('47666666');
      expect(sanitizarDni('47 666 666')).toBe('47666666');
      expect(esPasaporteValido('AB123456')).toBe(true);
      expect(esPasaporteValido('AB-12345')).toBe(false);
      expect(sanitizarPasaporte('ab-123 456')).toBe('AB123456');
    });

    it('valida teléfono internacional (+ seguido de 8 a 15 dígitos)', () => {
      expect(esTelefonoInternacionalValido('+5491112345678')).toBe(true);
      expect(esTelefonoInternacionalValido('1112345678')).toBe(false);
      expect(esTelefonoInternacionalValido('+54 911 1234')).toBe(false);
      expect(sanitizarTelefonoInternacional('+54 (911) 1234-5678')).toBe('+5491112345678');
    });

    it('valida CUIT/CUIL argentino (prefijo + módulo 11) e ID fiscal exterior', () => {
      expect(esCuitCuilValido('20351234564')).toBe(true);
      expect(esCuitCuilValido('20-35123456-4')).toBe(true);
      expect(esCuitCuilValido('20351234561')).toBe(false);
      expect(esCuitCuilValido('99351234564')).toBe(false);
      expect(esIdFiscalExteriorValido('US99887766')).toBe(true);
      expect(tipoComprobantePara('Responsable Inscripto')).toBe('Factura A');
      expect(tipoComprobantePara('Monotributista')).toBe('Factura A');
      expect(tipoComprobantePara('Consumidor Final')).toBe('Factura B');
    });

    it('valida vencimiento de tarjeta pegado, modelo de avión y mayoría de edad', () => {
      expect(sanitizarVencimientoTarjeta('11/30')).toBe('11/30');
      expect(sanitizarVencimientoTarjeta('11/2030')).toBe('11/30');
      expect(MODELO_AVION_REGEX.test('Boeing 737-800')).toBe(true);
      expect(MODELO_AVION_REGEX.test(' - ')).toBe(false);
      expect(esMayorDeEdad('1995-05-10')).toBe(true);
      expect(esMayorDeEdad('2020-01-01')).toBe(false);
    });

    it('optimiza URLs de Cloudinary a WebP sin alterar otras URLs', () => {
      const orig = 'https://res.cloudinary.com/demo/image/upload/v123/foto.jpg';
      expect(webpCloudinaryUrl(orig)).toBe(
        'https://res.cloudinary.com/demo/image/upload/f_webp,q_auto/v123/foto.jpg'
      );
      expect(webpCloudinaryUrl('https://res.cloudinary.com/demo/image/upload/f_webp,q_auto/v123/foto.jpg')).toBe(
        'https://res.cloudinary.com/demo/image/upload/f_webp,q_auto/v123/foto.jpg'
      );
      expect(webpCloudinaryUrl('https://example.com/img.png')).toBe('https://example.com/img.png');
    });
  });

  describe('Fechas unificadas DD/MM/AAAA y duración de vuelos', () => {
    it('formatea y parsea DD/MM/AAAA validando días reales y bisiestos', () => {
      expect(formatearFechaArg('2026-12-25')).toBe('25/12/2026');
      expect(ddMmAaaaAIso('29/02/2024')).toBe('2024-02-29');
      expect(ddMmAaaaAIso('29/02/2026')).toBeNull();
      expect(ddMmAaaaAIso('31/04/2026')).toBeNull();
    });

    it('formatea duración de vuelo desde minutos o rango fecha/hora', () => {
      expect(formatearDuracionVuelo({ duracionMinutos: 135 })).toBe('2h 15m');
      expect(
        formatearDuracionVuelo({
          fechaSalida: '2026-12-25',
          horaSalida: '22:30',
          fechaLlegada: '2026-12-26',
          horaLlegada: '01:00',
        })
      ).toBe('2h 30m');
    });
  });
});
