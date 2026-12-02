import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: { findUnique: vi.fn() },
  evento: { findMany: vi.fn() },
  favorito: { findMany: vi.fn(), upsert: vi.fn(), count: vi.fn(), updateMany: vi.fn() },
  membresia: { findFirst: vi.fn() },
  interesUsuario: { findMany: vi.fn() },
  ruta: { findMany: vi.fn(), findFirst: vi.fn(), update: vi.fn() },
  rutaGuardada: { findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  rutaEnPlan: { findUnique: vi.fn(), findMany: vi.fn(), upsert: vi.fn(), deleteMany: vi.fn() },
  rutaEvento: { findMany: vi.fn() },
  $transaction: vi.fn(),
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';
import { distanciaKm } from '../src/lib/distancia';

const token = crearToken({ id: 7, rol: 'EXPLORADOR' });
const conToken = { Authorization: `Bearer ${token}` };

const barranco = { latitud: -12.1495, longitud: -77.0228 };
const miraflores = { latitud: -12.1211, longitud: -77.0296 };
const centro = { latitud: -12.0471, longitud: -77.036 };
// A unos 300 m de Barranco
const cercaDeBarranco = { latitud: -12.1468, longitud: -77.0228 };

function crearEvento(
  id: number,
  datos: {
    categoria?: string;
    etiquetas?: string[];
    punto?: typeof barranco;
    distrito?: string;
  } = {},
) {
  const punto = datos.punto ?? barranco;
  return {
    id,
    organizadorId: 2,
    categoriaId: 1,
    lugarId: 1,
    titulo: `Evento ${id}`,
    descripcion: 'Descripción de prueba',
    etiquetas: datos.etiquetas ?? [],
    fechaInicio: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    fechaFin: null,
    ...punto,
    imagenUrl: null,
    precioReferencia: null,
    estado: 'PUBLICADO',
    categoria: { id: 1, nombre: datos.categoria ?? 'Teatro' },
    organizador: { nombre: 'Colectivo de prueba' },
    lugar: {
      id: 1,
      nombre: 'Lugar de prueba',
      direccion: 'Dirección de prueba',
      distrito: datos.distrito ?? 'Barranco',
      ...punto,
      paraderoCercano: null,
      servicioTransporte: null,
      minutosAPie: null,
    },
  };
}

function crearRuta(
  id: number,
  datos: { eventos?: ReturnType<typeof crearEvento>[]; guardadas?: number; veces?: number } = {},
) {
  return {
    id,
    nombre: `Ruta ${id}`,
    descripcion: 'Una ruta de prueba.',
    activa: true,
    vecesAgregada: datos.veces ?? 0,
    creadaEn: new Date(),
    eventos: (datos.eventos ?? [crearEvento(id * 10)]).map((evento, i) => ({
      rutaId: id,
      eventoId: evento.id,
      orden: i + 1,
      evento,
    })),
    _count: { guardadas: datos.guardadas ?? 0 },
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.membresia.findFirst.mockResolvedValue(null);
  prismaMock.favorito.count.mockResolvedValue(0);
  prismaMock.interesUsuario.findMany.mockResolvedValue([]);
  prismaMock.rutaGuardada.findMany.mockResolvedValue([]);
  prismaMock.favorito.findMany.mockResolvedValue([]);
  prismaMock.$transaction.mockResolvedValue([]);
  prismaMock.rutaEnPlan.findUnique.mockResolvedValue(null);
  prismaMock.rutaEnPlan.upsert.mockResolvedValue({});
});

describe('GET /routes/popular', () => {
  it('ordena por guardadas × 2 + veces agregada y no trae esGuardada sin sesión', async () => {
    prismaMock.ruta.findMany.mockResolvedValue([
      crearRuta(1, { guardadas: 1, veces: 0 }), // 2
      crearRuta(2, { guardadas: 0, veces: 5 }), // 5
      crearRuta(3, { guardadas: 2, veces: 0 }), // 4
    ]);

    const res = await request(app).get('/routes/popular');

    expect(res.status).toBe(200);
    expect(res.body.rutas.map((r: { id: number }) => r.id)).toEqual([2, 3, 1]);
    expect(res.body.rutas[0]).toMatchObject({ popularidad: 5, totalEventos: 1, guardadas: 0 });
    expect(res.body.rutas[0]).not.toHaveProperty('esGuardada');
    expect(res.body.rutas[0].eventos[0]).toEqual({
      id: 20,
      titulo: 'Evento 20',
      categoria: { id: 1, nombre: 'Teatro' },
      fechaInicio: expect.any(String),
      distrito: 'Barranco',
      imagenUrl: null,
    });
    expect(prismaMock.ruta.findMany.mock.calls[0][0].where).toEqual({ activa: true });
  });

  it('con sesión suma las coincidencias con tus intereses y trae esGuardada', async () => {
    prismaMock.ruta.findMany.mockResolvedValue([
      crearRuta(1, { guardadas: 1 }), // 2
      crearRuta(2, {
        eventos: [
          crearEvento(21, { categoria: 'Rock' }),
          crearEvento(22, { etiquetas: ['indie'] }),
        ],
        veces: 1,
      }), // 1 + 2 coincidencias = 3
    ]);
    prismaMock.interesUsuario.findMany.mockResolvedValue([
      { categoria: { nombre: 'Rock' } },
      { categoria: { nombre: 'Indie' } },
    ]);
    prismaMock.rutaGuardada.findMany.mockResolvedValue([{ rutaId: 1 }]);

    const res = await request(app).get('/routes/popular').set(conToken);

    expect(res.body.rutas.map((r: { id: number }) => r.id)).toEqual([2, 1]);
    expect(res.body.rutas[0]).toMatchObject({ popularidad: 3, esGuardada: false });
    expect(res.body.rutas[1]).toMatchObject({ popularidad: 2, esGuardada: true });
  });

  it('pagina y oculta las rutas que ya no tienen eventos próximos', async () => {
    prismaMock.ruta.findMany.mockResolvedValue([
      crearRuta(1),
      crearRuta(2),
      crearRuta(3),
      crearRuta(4, { eventos: [] }),
    ]);

    const res = await request(app).get('/routes/popular?page=2&limit=2');

    expect(res.body).toMatchObject({ pagina: 2, porPagina: 2, total: 3, totalPaginas: 2 });
    expect(res.body.rutas.map((r: { id: number }) => r.id)).toEqual([3]);
  });
});

describe('GET /routes/suggested', () => {
  it('valida lat y lng', async () => {
    const sinLat = await request(app).get('/routes/suggested?lng=-77.02');
    expect(sinLat.status).toBe(400);
    expect(sinLat.body.error).toBe('lat debe ser un número');

    const fuera = await request(app).get('/routes/suggested?lat=-12.1&lng=-200');
    expect(fuera.status).toBe(400);
    expect(fuera.body.error).toBe('lng debe estar entre -180 y 180');
  });

  it('devuelve una lista vacía si no hay eventos cerca', async () => {
    prismaMock.evento.findMany.mockResolvedValue([crearEvento(1, { punto: centro })]);

    const res = await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, rutas: [], radioKm: 5 });
  });

  it('arma rutas de máximo 4 eventos; a la misma hora, por cercanía; con los tramos del modo correcto', async () => {
    prismaMock.evento.findMany.mockResolvedValue([
      crearEvento(1, { categoria: 'Cine', punto: miraflores, distrito: 'Miraflores' }),
      crearEvento(2, { punto: barranco }),
      crearEvento(3, { punto: cercaDeBarranco }),
      crearEvento(4, { punto: miraflores, distrito: 'Miraflores' }),
      crearEvento(5, { punto: barranco }),
      crearEvento(6, { punto: centro, distrito: 'Cercado de Lima' }), // a más de 5 km
    ]);

    const res = await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228');

    expect(res.body.rutas).toHaveLength(2);
    const [primera, segunda] = res.body.rutas;
    expect(primera.eventos).toHaveLength(4);
    expect(primera.eventos.map((e: { id: number }) => e.id)).toEqual([2, 5, 3, 1]);
    expect(primera.motivo).toBe('Cerca de ti');
    expect(primera.nombre).toMatch(
      /^Plan del (lunes|martes|miércoles|jueves|viernes|sábado|domingo) cerca de ti$/,
    );
    expect(primera).toMatchObject({ tipo: 'UN_DIA', dias: 1 });
    expect(segunda.eventos.map((e: { id: number }) => e.id)).toEqual([4]);

    expect(primera.tramos).toHaveLength(3);
    expect(primera.tramos[0]).toMatchObject({ desdeEventoId: 2, hastaEventoId: 5, modo: 'A_PIE' });
    expect(primera.tramos[1]).toMatchObject({ modo: 'A_PIE', minutos: 4 });
    const largo = primera.tramos[2];
    expect(largo.modo).toBe('TRANSPORTE_PUBLICO');
    expect(largo.minutos).toBe(Math.ceil((distanciaKm(cercaDeBarranco, miraflores) / 20) * 60));
    expect(primera.minutosTotales).toBe(1 + 4 + largo.minutos);
  });

  it('con sesión pone primero los que coinciden con tus intereses', async () => {
    prismaMock.interesUsuario.findMany.mockResolvedValue([
      { categoria: { nombre: 'Jazz' } },
      { categoria: { nombre: 'Indie' } },
    ]);
    prismaMock.evento.findMany.mockResolvedValue([
      crearEvento(1, { punto: barranco }),
      crearEvento(2, { categoria: 'Jazz', punto: miraflores, distrito: 'Miraflores' }),
      crearEvento(3, { etiquetas: ['indie'], punto: cercaDeBarranco }),
    ]);

    const res = await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228').set(conToken);

    const [porIntereses, cerca] = res.body.rutas;
    expect(porIntereses.eventos.map((e: { id: number }) => e.id)).toEqual([3, 2]);
    expect(porIntereses.motivo).toBe('Coincide con: indie, jazz');
    expect(porIntereses.nombre).toBe('Tu plan de indie y jazz');
    expect(cerca).toMatchObject({ motivo: 'Cerca de ti', totalEventos: 1 });
  });

  it('nombra la ruta con la categoría cuando todos los eventos la comparten', async () => {
    prismaMock.evento.findMany.mockResolvedValue([
      { ...crearEvento(1, { categoria: 'Jazz' }), fechaInicio: new Date('2030-01-05T20:00:00Z') },
    ]);

    const res = await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228');

    // 20:00 UTC son las 15:00 en Lima
    expect(res.body.rutas[0].nombre).toBe('Tarde de jazz en Barranco');
  });
});

describe('rutas de un día y de semana', () => {
  function conFecha(evento: ReturnType<typeof crearEvento>, iso: string) {
    return { ...evento, fechaInicio: new Date(iso) };
  }

  it('las sugeridas solo usan eventos de los próximos 7 días', async () => {
    prismaMock.evento.findMany.mockResolvedValue([]);

    await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228');

    const condiciones = prismaMock.evento.findMany.mock.calls[0][0].where.AND;
    const limite = condiciones.find((c: { fechaInicio?: unknown }) => c.fechaInicio).fechaInicio
      .lte;
    const dias = (limite.getTime() - Date.now()) / (24 * 60 * 60 * 1000);
    expect(dias).toBeGreaterThan(6.99);
    expect(dias).toBeLessThanOrEqual(7);
  });

  it('arma una ruta por día y deja los sueltos en una ruta de la semana', async () => {
    prismaMock.evento.findMany.mockResolvedValue([
      // Sábado 9: dos eventos
      conFecha(
        crearEvento(1, { categoria: 'Cine', punto: cercaDeBarranco }),
        '2030-03-09T20:00:00Z',
      ),
      conFecha(crearEvento(2, { categoria: 'Teatro', punto: barranco }), '2030-03-09T23:00:00Z'),
      // Sueltos: lunes 11 y miércoles 13
      conFecha(
        crearEvento(3, { punto: miraflores, distrito: 'Miraflores' }),
        '2030-03-13T20:00:00Z',
      ),
      conFecha(crearEvento(4, { categoria: 'Cine', punto: barranco }), '2030-03-11T20:00:00Z'),
    ]);

    const res = await request(app).get('/routes/suggested?lat=-12.1495&lng=-77.0228');

    const [deUnDia, deSemana] = res.body.rutas;
    expect(deUnDia).toMatchObject({
      tipo: 'UN_DIA',
      dias: 1,
      nombre: 'Plan del sábado cerca de ti',
    });
    // Dentro del día van por hora (15:00 y luego 18:00), aunque el segundo esté más cerca
    expect(deUnDia.eventos.map((e: { id: number }) => e.id)).toEqual([1, 2]);
    expect(deUnDia.tramos).toHaveLength(1);

    expect(deSemana).toMatchObject({ tipo: 'SEMANA', dias: 2, nombre: 'Tu semana cerca de ti' });
    // Primero por día: el lunes antes que el miércoles, aunque el del miércoles esté más lejos
    expect(deSemana.eventos.map((e: { id: number }) => e.id)).toEqual([4, 3]);
    // Entre días distintos no hay tramo
    expect(deSemana.tramos).toEqual([]);
    expect(deSemana.minutosTotales).toBe(0);
  });

  it('las populares traen el tipo y se ocultan si ya no entran en 7 días', async () => {
    prismaMock.ruta.findMany.mockResolvedValue([
      crearRuta(1, {
        eventos: [
          conFecha(crearEvento(11), '2030-03-09T20:00:00Z'),
          conFecha(crearEvento(12), '2030-03-09T23:00:00Z'),
        ],
      }),
      crearRuta(2, {
        eventos: [
          conFecha(crearEvento(21), '2030-03-09T20:00:00Z'),
          conFecha(crearEvento(22), '2030-03-15T20:00:00Z'),
        ],
      }),
      crearRuta(3, {
        eventos: [
          conFecha(crearEvento(31), '2030-03-09T20:00:00Z'),
          conFecha(crearEvento(32), '2030-03-16T20:00:00Z'),
        ],
      }),
    ]);

    const res = await request(app).get('/routes/popular');

    expect(
      res.body.rutas.map((r: { id: number; tipo: string; dias: number }) => [r.id, r.tipo, r.dias]),
    ).toEqual([
      [1, 'UN_DIA', 1],
      [2, 'SEMANA', 2],
    ]);
  });

  it('el detalle de una ruta de más de 7 días responde 409', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(
      crearRuta(3, {
        eventos: [
          conFecha(crearEvento(31), '2030-03-09T20:00:00Z'),
          conFecha(crearEvento(32), '2030-03-16T20:00:00Z'),
        ],
      }),
    );

    const res = await request(app).get('/routes/3');

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Esta ruta ya no entra en 7 días');
  });
});

describe('GET /routes/:id', () => {
  it('devuelve la ruta con sus eventos en orden, tramos y esGuardada', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(
      crearRuta(5, {
        eventos: [crearEvento(1, { punto: centro }), crearEvento(2, { punto: barranco })],
        guardadas: 3,
      }),
    );
    prismaMock.rutaGuardada.findMany.mockResolvedValue([{ rutaId: 5 }]);

    const res = await request(app).get('/routes/5').set(conToken);

    expect(res.status).toBe(200);
    expect(res.body.ruta).toMatchObject({ id: 5, guardadas: 3, esGuardada: true, totalEventos: 2 });
    expect(res.body.ruta.eventos.map((e: { id: number }) => e.id)).toEqual([1, 2]);
    expect(res.body.ruta.eventos[0].lugar.nombre).toBe('Lugar de prueba');
    expect(res.body.ruta.tramos).toEqual([
      expect.objectContaining({ desdeEventoId: 1, hastaEventoId: 2, modo: 'TRANSPORTE_PUBLICO' }),
    ]);
    expect(prismaMock.ruta.findFirst.mock.calls[0][0].where).toEqual({ id: 5, activa: true });
  });

  it('responde 404 en español si no existe y 400 si el id no es válido', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(null);

    const noExiste = await request(app).get('/routes/999');
    expect(noExiste.status).toBe(404);
    expect(noExiste.body).toEqual({ ok: false, error: 'No encontramos esa ruta' });

    const invalido = await request(app).get('/routes/abc');
    expect(invalido.status).toBe(400);
    expect(invalido.body.error).toBe('El id de la ruta no es válido');
  });
});

describe('guardar rutas', () => {
  it('responden 401 sin sesión', async () => {
    expect((await request(app).post('/routes/1/save')).status).toBe(401);
    expect((await request(app).delete('/routes/1/save')).status).toBe(401);
    expect((await request(app).post('/routes/1/plan')).status).toBe(401);
    expect((await request(app).get('/me/routes')).status).toBe(401);
  });

  it('POST /routes/:id/save guarda la ruta', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(crearRuta(3));

    const res = await request(app).post('/routes/3/save').set(conToken);

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ ok: true, rutaId: 3, esGuardada: true });
    expect(prismaMock.rutaGuardada.upsert.mock.calls[0][0].create).toEqual({
      usuarioId: 7,
      rutaId: 3,
    });
  });

  it('POST /routes/:id/save responde 404 si la ruta no existe', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(null);

    const res = await request(app).post('/routes/999/save').set(conToken);

    expect(res.status).toBe(404);
    expect(prismaMock.rutaGuardada.upsert).not.toHaveBeenCalled();
  });

  it('DELETE /routes/:id/save la quita', async () => {
    const res = await request(app).delete('/routes/3/save').set(conToken);

    expect(res.body).toEqual({ ok: true, rutaId: 3, esGuardada: false });
    expect(prismaMock.rutaGuardada.deleteMany).toHaveBeenCalledWith({
      where: { usuarioId: 7, rutaId: 3 },
    });
  });

  it('GET /me/routes lista las rutas guardadas', async () => {
    prismaMock.rutaGuardada.findMany.mockResolvedValue([
      { usuarioId: 7, rutaId: 3, creadaEn: new Date(), ruta: crearRuta(3) },
    ]);

    const res = await request(app).get('/me/routes').set(conToken);

    expect(res.body.total).toBe(1);
    expect(res.body.rutas[0]).toMatchObject({ id: 3, esGuardada: true, totalEventos: 1 });
  });
});

describe('POST /routes/:id/plan', () => {
  it('agrega al plan solo los eventos que faltaban y suma 1 a vecesAgregada', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(
      crearRuta(4, { eventos: [crearEvento(1), crearEvento(2), crearEvento(3)] }),
    );
    prismaMock.favorito.findMany.mockResolvedValue([{ eventoId: 2 }]);

    const res = await request(app).post('/routes/4/plan').set(conToken);

    expect(res.body).toEqual({ ok: true, rutaId: 4, agregados: [1, 3], yaEstaban: [2] });
    expect(prismaMock.favorito.upsert).toHaveBeenCalledTimes(2);
    expect(prismaMock.favorito.upsert.mock.calls[0][0]).toEqual({
      where: { usuarioId_eventoId: { usuarioId: 7, eventoId: 1 } },
      update: { enPlan: true },
      create: { usuarioId: 7, eventoId: 1, enPlan: true },
    });
    expect(prismaMock.ruta.update).toHaveBeenCalledWith({
      where: { id: 4 },
      data: { vecesAgregada: { increment: 1 } },
    });
  });

  it('si todos ya estaban en el plan no duplica ni suma', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(crearRuta(4, { eventos: [crearEvento(1)] }));
    prismaMock.favorito.findMany.mockResolvedValue([{ eventoId: 1 }]);

    const res = await request(app).post('/routes/4/plan').set(conToken);

    expect(res.body).toEqual({ ok: true, rutaId: 4, agregados: [], yaEstaban: [1] });
    expect(prismaMock.favorito.upsert).not.toHaveBeenCalled();
    expect(prismaMock.$transaction).not.toHaveBeenCalled();
  });

  it('recuerda que la ruta está en el plan aunque todos sus eventos ya estuvieran', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(crearRuta(4, { eventos: [crearEvento(1)] }));
    prismaMock.favorito.findMany.mockResolvedValue([{ eventoId: 1 }]);

    await request(app).post('/routes/4/plan').set(conToken);

    expect(prismaMock.rutaEnPlan.upsert).toHaveBeenCalledWith({
      where: { usuarioId_rutaId: { usuarioId: 7, rutaId: 4 } },
      update: {},
      create: { usuarioId: 7, rutaId: 4 },
    });
  });

  it('responde 409 si la ruta ya no tiene eventos próximos', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue(crearRuta(4, { eventos: [] }));

    const res = await request(app).post('/routes/4/plan').set(conToken);

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Esta ruta ya no tiene eventos próximos');
  });
});

describe('DELETE /routes/:id/plan', () => {
  it('saca del plan sus eventos, menos los de otra ruta que sigue en el plan', async () => {
    prismaMock.rutaEvento.findMany
      .mockResolvedValueOnce([{ eventoId: 1 }, { eventoId: 2 }]) // de esta ruta
      .mockResolvedValueOnce([{ eventoId: 2 }]); // de otras rutas en el plan
    prismaMock.$transaction.mockResolvedValue([{ count: 1 }, { count: 1 }]);

    const res = await request(app).delete('/routes/4/plan').set(conToken);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ rutaId: 4, quitados: 1 });
    expect(prismaMock.favorito.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: 7, eventoId: { in: [1] }, enPlan: true },
      data: { enPlan: false },
    });
    expect(prismaMock.rutaEnPlan.deleteMany).toHaveBeenCalledWith({
      where: { usuarioId: 7, rutaId: 4 },
    });
  });

  it('pide sesión', async () => {
    const res = await request(app).delete('/routes/4/plan');
    expect(res.status).toBe(401);
  });
});
