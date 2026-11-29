import { describe, expect, it } from 'vitest';
import {
  aDatosEvento,
  fechaLimaIso,
  separarFechaLima,
  validarEvento,
  valoresIniciales,
  type ValoresEvento,
} from './formularioEvento';
import { formatearNumeroTarjeta, formatearVence, precioPlan, validarTarjeta } from './tarjeta';

const ahora = new Date('2026-11-29T15:00:00Z'); // domingo 10:00 en Lima

const completo: ValoresEvento = {
  ...valoresIniciales(ahora),
  titulo: 'Jam de jazz',
  descripcion: 'Una tarde de jazz al aire libre.',
  categoriaId: 3,
  lugar: 'Parque Kennedy',
  direccion: 'Av. Larco s/n',
  distrito: 'Miraflores',
  latitud: '-12.1211',
  longitud: '-77.0297',
};

describe('fechas del formulario en hora de Lima', () => {
  it('arma la fecha ISO y la vuelve a separar', () => {
    expect(fechaLimaIso('2026-12-05', '19:30')).toBe('2026-12-06T00:30:00.000Z');
    expect(separarFechaLima('2026-12-06T00:30:00.000Z')).toEqual({
      fecha: '2026-12-05',
      hora: '19:30',
    });
  });

  it('rechaza formatos y días que no existen', () => {
    expect(fechaLimaIso('05/12/2026', '19:30')).toBeNull();
    expect(fechaLimaIso('2026-12-05', '7pm')).toBeNull();
    expect(fechaLimaIso('2026-02-31', '10:00')).toBeNull();
  });

  it('el valor inicial es mañana a las 19:00', () => {
    expect(valoresIniciales(ahora)).toMatchObject({
      fecha: '2026-11-30',
      hora: '19:00',
      gratis: true,
    });
  });
});

describe('validarEvento', () => {
  it('un formulario completo no tiene errores', () => {
    expect(validarEvento(completo, ahora)).toEqual({});
  });

  it('marca los campos vacíos y la fecha pasada', () => {
    const errores = validarEvento(
      { ...valoresIniciales(ahora), fecha: '2026-11-28', latitud: '40', longitud: '' },
      ahora,
    );
    expect(Object.keys(errores).sort()).toEqual(
      [
        'categoriaId',
        'descripcion',
        'direccion',
        'distrito',
        'fecha',
        'latitud',
        'longitud',
        'lugar',
        'titulo',
      ].sort(),
    );
    expect(errores.fecha).toBe('La fecha y hora deben ser futuras');
  });

  it('pide precio si no es gratis, y hora de fin después del inicio', () => {
    const errores = validarEvento(
      { ...completo, gratis: false, precio: '0', horaFin: '18:00', imagenUrl: 'foto.jpg' },
      ahora,
    );
    expect(errores.precio).toBe('Escribe un precio mayor que 0 o marca Gratis');
    expect(errores.horaFin).toBe('La hora de fin debe ser después del inicio');
    expect(errores.imagenUrl).toBe('La URL debe empezar con http:// o https://');
  });

  it('convierte a los datos de la API (Gratis = precio null, coma decimal)', () => {
    expect(aDatosEvento(completo)).toMatchObject({
      precio: null,
      fechaFin: null,
      imagenUrl: null,
      latitud: -12.1211,
      fechaInicio: '2026-12-01T00:00:00.000Z',
    });
    expect(aDatosEvento({ ...completo, gratis: false, precio: '25,50' }).precio).toBe(25.5);
  });
});

describe('tarjeta de prueba', () => {
  it('ordena el número y la fecha mientras se escriben', () => {
    expect(formatearNumeroTarjeta('4242424242424242999')).toBe('4242 4242 4242 4242');
    expect(formatearVence('1230')).toBe('12/30');
    expect(formatearVence('1')).toBe('1');
  });

  it('revisa solo el formato', () => {
    const buena = {
      nombre: 'Ani Prueba',
      numero: '4242 4242 4242 4242',
      vence: '12/30',
      cvc: '123',
    };
    expect(validarTarjeta(buena, ahora)).toEqual({});
    expect(validarTarjeta({ ...buena, vence: '10/26', numero: '4242', cvc: '1' }, ahora)).toEqual({
      vence: 'La tarjeta está vencida',
      numero: 'Deben ser 16 dígitos',
      cvc: '3 o 4 dígitos',
    });
  });

  it('muestra el precio con coma', () => {
    expect(precioPlan(9.9)).toBe('S/ 9,90');
    expect(precioPlan(0)).toBe('S/ 0');
  });
});
