import { describe, expect, it } from 'vitest';
import { construirUrlComoLlegar, construirUrlRutaPlan, type Coordenadas } from './urlComoLlegar';

const mali = { latitud: -12.0605, longitud: -77.0372 };
const parqueKennedy = { latitud: -12.1211, longitud: -77.0296 };

describe('construirUrlComoLlegar', () => {
  it('arma la URL de transporte público sin origen', () => {
    expect(construirUrlComoLlegar(mali)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-12.0605,-77.0372&travelmode=transit',
    );
  });

  it('agrega el origen cuando se envía', () => {
    expect(construirUrlComoLlegar(mali, parqueKennedy)).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-12.0605,-77.0372&travelmode=transit&origin=-12.1211,-77.0296',
    );
  });

  it('rechaza valores que no son números', () => {
    const conTexto = { latitud: '-12.06', longitud: -77.03 } as unknown as Coordenadas;
    expect(() => construirUrlComoLlegar(conTexto)).toThrow('destino no son válidas');
    expect(() => construirUrlComoLlegar({ latitud: NaN, longitud: -77.03 })).toThrow();
    expect(() => construirUrlComoLlegar({ latitud: -12.06, longitud: Infinity })).toThrow();
  });

  it('rechaza un origen inválido', () => {
    const origen = { latitud: null, longitud: -77.03 } as unknown as Coordenadas;
    expect(() => construirUrlComoLlegar(mali, origen)).toThrow('origen no son válidas');
  });

  it('rechaza coordenadas fuera de rango', () => {
    expect(() => construirUrlComoLlegar({ latitud: 95, longitud: -77.03 })).toThrow();
    expect(() => construirUrlComoLlegar({ latitud: -12.06, longitud: -190 })).toThrow();
  });
});

describe('construirUrlRutaPlan', () => {
  const barranco = { latitud: -12.1495, longitud: -77.0228 };

  it('pone las paradas intermedias en orden y la última como destino', () => {
    expect(construirUrlRutaPlan([mali, parqueKennedy, barranco])).toBe(
      'https://www.google.com/maps/dir/?api=1&destination=-12.1495,-77.0228&waypoints=-12.0605,-77.0372%7C-12.1211,-77.0296',
    );
  });

  it('con una sola parada usa la ruta en transporte público', () => {
    expect(construirUrlRutaPlan([mali])).toBe(construirUrlComoLlegar(mali));
  });

  it('rechaza un plan vacío, demasiadas paradas o coordenadas inválidas', () => {
    expect(() => construirUrlRutaPlan([])).toThrow('no tiene paradas');
    expect(() => construirUrlRutaPlan(Array(11).fill(mali))).toThrow('hasta 10 paradas');
    expect(() => construirUrlRutaPlan([mali, { latitud: NaN, longitud: -77 }])).toThrow(
      'no son válidas',
    );
  });
});
