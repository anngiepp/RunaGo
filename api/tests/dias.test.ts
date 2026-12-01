import { describe, expect, it } from 'vitest';
import { contarDias, diaLima, tipoDeRuta } from '../src/lib/dias';

describe('tipoDeRuta', () => {
  it('es UN_DIA si todos los eventos caen el mismo día en Lima', () => {
    expect(tipoDeRuta([new Date('2030-03-09T14:00:00Z'), new Date('2030-03-10T03:00:00Z')])).toBe(
      'UN_DIA',
    );
  });

  it('es SEMANA si los eventos entran en 7 días seguidos', () => {
    expect(tipoDeRuta([new Date('2030-03-09T20:00:00Z'), new Date('2030-03-15T20:00:00Z')])).toBe(
      'SEMANA',
    );
  });

  it('es FUERA_DE_RANGO si pasa de 7 días', () => {
    expect(tipoDeRuta([new Date('2030-03-09T20:00:00Z'), new Date('2030-03-16T20:00:00Z')])).toBe(
      'FUERA_DE_RANGO',
    );
  });

  it('usa la hora de Lima y no la de UTC', () => {
    // 23:30 del 9 en Lima ya es 10 en UTC
    expect(diaLima(new Date('2030-03-10T04:30:00Z'))).toBe('2030-03-09');
    expect(tipoDeRuta([new Date('2030-03-09T20:00:00Z'), new Date('2030-03-10T04:30:00Z')])).toBe(
      'UN_DIA',
    );
  });

  it('cuenta los días distintos', () => {
    expect(
      contarDias([
        new Date('2030-03-09T20:00:00Z'),
        new Date('2030-03-09T23:00:00Z'),
        new Date('2030-03-12T20:00:00Z'),
      ]),
    ).toBe(2);
  });
});
