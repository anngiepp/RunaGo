import { describe, expect, it } from 'vitest';
import {
  hoyEnLima,
  proximosDias,
  rangoDeFecha,
  rangoFinDeSemana,
  rangoHoy,
} from './fechasBusqueda';

// Miércoles 25 de noviembre de 2026, 10:00 en Lima
const miercoles = new Date('2026-11-25T15:00:00Z');

describe('fechas de búsqueda en hora de Lima', () => {
  it('hoy usa el día de Lima aunque en UTC ya sea el día siguiente', () => {
    // 23:30 del miércoles en Lima son las 04:30 del jueves en UTC
    expect(hoyEnLima(new Date('2026-11-26T04:30:00Z'))).toBe('2026-11-25');
    expect(rangoHoy(miercoles)).toEqual({ desde: '2026-11-25', hasta: '2026-11-25' });
  });

  it('el fin de semana de un día de semana es el sábado y domingo que vienen', () => {
    expect(rangoFinDeSemana(miercoles)).toEqual({ desde: '2026-11-28', hasta: '2026-11-29' });
  });

  it('si ya es sábado o domingo, toma el fin de semana que está pasando', () => {
    expect(rangoFinDeSemana(new Date('2026-11-28T15:00:00Z'))).toEqual({
      desde: '2026-11-28',
      hasta: '2026-11-29',
    });
    expect(rangoFinDeSemana(new Date('2026-11-29T15:00:00Z'))).toEqual({
      desde: '2026-11-29',
      hasta: '2026-11-29',
    });
  });

  it('lista los próximos días cruzando de mes', () => {
    expect(proximosDias(7, miercoles)).toEqual([
      '2026-11-25',
      '2026-11-26',
      '2026-11-27',
      '2026-11-28',
      '2026-11-29',
      '2026-11-30',
      '2026-12-01',
    ]);
  });

  it('convierte cada filtro en un rango, o en nada si es cualquier fecha', () => {
    expect(rangoDeFecha('todas', undefined, miercoles)).toBeUndefined();
    expect(rangoDeFecha('dia', '2026-12-03', miercoles)).toEqual({
      desde: '2026-12-03',
      hasta: '2026-12-03',
    });
    expect(rangoDeFecha('dia', undefined, miercoles)).toBeUndefined();
  });
});
