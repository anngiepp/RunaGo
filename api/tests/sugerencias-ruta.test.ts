import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: { findUnique: vi.fn() },
  membresia: { findFirst: vi.fn() },
  evento: { findMany: vi.fn() },
  ruta: { findMany: vi.fn() },
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';
import { afinidad } from '../src/services/sugerencia-ruta.service';

const comoOrganizador = { Authorization: `Bearer ${crearToken({ id: 5, rol: 'ORGANIZADOR' })}` };

// Mañana a las 20:00 en Lima (01:00 UTC del día siguiente) más "dias"
function enDias(dias: number, hora = 20) {
  const base = new Date();
  base.setUTCHours(hora + 5, 0, 0, 0);
  return new Date(base.getTime() + (dias + 1) * 24 * 60 * 60 * 1000);
}

function evento(
  id: number,
  datos: { categoria?: string; etiquetas?: string[]; distrito?: string; dias?: number } = {},
) {
  return {
    id,
    titulo: `Evento ${id}`,
    fechaInicio: enDias(datos.dias ?? 0),
    etiquetas: datos.etiquetas ?? [],
    categoria: { nombre: datos.categoria ?? 'Rock' },
    lugar: { distrito: datos.distrito ?? 'Barranco' },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.usuario.findUnique.mockResolvedValue({ activo: true });
  prismaMock.membresia.findFirst.mockResolvedValue({ plan: 'ORGANIZADOR_PRO' });
  prismaMock.ruta.findMany.mockResolvedValue([]);
});

describe('afinidad entre eventos', () => {
  it('suma por categoría, hashtags en común, distrito y mismo día', () => {
    const a = evento(1, { etiquetas: ['gratis', 'envivo'] });
    const b = evento(2, { etiquetas: ['gratis', 'envivo'] });
    // 3 categoría + 2×2 hashtags + 2 distrito + 1 mismo día
    expect(afinidad(a, b)).toBe(10);
    expect(afinidad(a, evento(3, { categoria: 'Jazz', distrito: 'Miraflores', dias: 2 }))).toBe(0);
  });
});

describe('GET /organizer/routes/suggestions', () => {
  it('junta los eventos que más se parecen y propone nombre, descripción y motivo', async () => {
    prismaMock.evento.findMany.mockResolvedValue([
      evento(1),
      evento(2),
      evento(3, { categoria: 'Jazz', distrito: 'Miraflores', dias: 3 }),
    ]);

    const res = await request(app).get('/organizer/routes/suggestions').set(comoOrganizador);

    expect(res.status).toBe(200);
    expect(res.body.sugerencias).toHaveLength(1);
    expect(res.body.sugerencias[0]).toMatchObject({
      nombre: 'Noche de rock en Barranco',
      eventoIds: [1, 2],
      motivo: 'misma categoría (Rock) · todo en Barranco · el mismo día',
    });
    expect(res.body.sugerencias[0].descripcion).toBe(
      'Un día de rock en Barranco: Evento 1 y Evento 2.',
    );
  });

  it('numera el nombre si ya existe una ruta con ese nombre', async () => {
    prismaMock.evento.findMany.mockResolvedValue([evento(1), evento(2), evento(3)]);
    prismaMock.ruta.findMany.mockResolvedValue([
      { nombre: 'Noche de rock en Barranco', organizadorId: 9, eventos: [] },
    ]);

    const res = await request(app).get('/organizer/routes/suggestions').set(comoOrganizador);

    expect(res.body.sugerencias[0].nombre).toBe('Noche de rock en Barranco 2');
    expect(res.body.sugerencias[0].eventoIds).toEqual([1, 2, 3]);
  });

  it('no junta eventos que están a más de 7 días', async () => {
    prismaMock.evento.findMany.mockResolvedValue([evento(1), evento(2, { dias: 9 })]);

    const res = await request(app).get('/organizer/routes/suggestions').set(comoOrganizador);

    expect(res.body.sugerencias).toEqual([]);
  });

  it('es parte de los planes Básico y Pro', async () => {
    prismaMock.membresia.findFirst.mockResolvedValue(null);

    const res = await request(app).get('/organizer/routes/suggestions').set(comoOrganizador);

    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('LIMITE_PLAN');
    expect(prismaMock.evento.findMany).not.toHaveBeenCalled();
  });
});
