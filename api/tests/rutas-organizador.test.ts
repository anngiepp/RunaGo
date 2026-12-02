import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: { findUnique: vi.fn() },
  evento: { findMany: vi.fn() },
  ruta: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUniqueOrThrow: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    deleteMany: vi.fn(),
  },
  rutaEvento: { deleteMany: vi.fn() },
  $transaction: vi.fn((operaciones: Promise<unknown>[]) => Promise.all(operaciones)),
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';

const comoOrganizador = { Authorization: `Bearer ${crearToken({ id: 5, rol: 'ORGANIZADOR' })}` };
const comoExplorador = { Authorization: `Bearer ${crearToken({ id: 7, rol: 'EXPLORADOR' })}` };

const DIA = 24 * 60 * 60 * 1000;
const enDias = (dias: number) => new Date(Date.now() + dias * DIA);

function evento(id: number, dias: number, organizadorId = 5) {
  return { id, organizadorId, fechaInicio: enDias(dias) };
}

// Lo que devuelve la base al pedir la ruta con sus eventos (para el resumen)
function rutaGuardada(id: number, eventoIds: number[]) {
  return {
    id,
    nombre: 'Noche de rock en Barranco',
    descripcion: 'Dos conciertos seguidos para cerrar la semana.',
    vecesAgregada: 0,
    _count: { guardadas: 0 },
    organizador: { id: 5, nombre: 'Colectivo Sonido Lima' },
    eventos: eventoIds.map((eventoId) => ({
      evento: {
        id: eventoId,
        titulo: `Evento ${eventoId}`,
        fechaInicio: enDias(2),
        categoria: { id: 1, nombre: 'Rock' },
        lugar: { distrito: 'Barranco' },
      },
    })),
  };
}

const datos = {
  nombre: 'Noche de rock en Barranco',
  descripcion: 'Dos conciertos seguidos para cerrar la semana.',
  eventoIds: [11, 10],
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.usuario.findUnique.mockResolvedValue({ activo: true });
  prismaMock.ruta.findFirst.mockResolvedValue(null);
  prismaMock.ruta.create.mockResolvedValue({ id: 30 });
  prismaMock.ruta.findUniqueOrThrow.mockResolvedValue(rutaGuardada(30, [10, 11]));
});

describe('POST /organizer/routes', () => {
  it('crea la ruta con sus eventos en orden de fecha y a su nombre', async () => {
    // La base los devuelve ya ordenados por fecha: primero el 10
    prismaMock.evento.findMany.mockResolvedValue([evento(10, 1), evento(11, 2)]);

    const res = await request(app).post('/organizer/routes').set(comoOrganizador).send(datos);

    expect(res.status).toBe(201);
    expect(prismaMock.ruta.create).toHaveBeenCalledWith({
      data: {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        organizadorId: 5,
        eventos: {
          create: [
            { eventoId: 10, orden: 1 },
            { eventoId: 11, orden: 2 },
          ],
        },
      },
    });
    expect(res.body.ruta.organizador).toEqual({ id: 5, nombre: 'Colectivo Sonido Lima' });
  });

  it('no deja usar eventos de otro organizador', async () => {
    prismaMock.evento.findMany.mockResolvedValue([evento(10, 1), evento(11, 2, 9)]);

    const res = await request(app).post('/organizer/routes').set(comoOrganizador).send(datos);

    expect(res.status).toBe(403);
    expect(res.body.error).toBe('Solo puedes armar rutas con tus propios eventos');
    expect(prismaMock.ruta.create).not.toHaveBeenCalled();
  });

  it('rechaza eventos ocultos o que ya pasaron', async () => {
    prismaMock.evento.findMany.mockResolvedValue([evento(10, 1)]);

    const res = await request(app).post('/organizer/routes').set(comoOrganizador).send(datos);

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Elige eventos publicados que todavía no hayan pasado');
  });

  it('rechaza eventos que no entran en una semana', async () => {
    prismaMock.evento.findMany.mockResolvedValue([evento(10, 1), evento(11, 12)]);

    const res = await request(app).post('/organizer/routes').set(comoOrganizador).send(datos);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/7 días o menos/);
  });

  it('rechaza un nombre que ya existe', async () => {
    prismaMock.ruta.findFirst.mockResolvedValue({ id: 2 });

    const res = await request(app).post('/organizer/routes').set(comoOrganizador).send(datos);

    expect(res.status).toBe(409);
  });

  it('pide de 2 a 4 eventos sin repetir', async () => {
    const uno = await request(app)
      .post('/organizer/routes')
      .set(comoOrganizador)
      .send({ ...datos, eventoIds: [10] });
    const repetidos = await request(app)
      .post('/organizer/routes')
      .set(comoOrganizador)
      .send({ ...datos, eventoIds: [10, 10] });

    expect(uno.status).toBe(400);
    expect(uno.body.error).toBe('Elige al menos 2 eventos');
    expect(repetidos.body.error).toBe('No repitas eventos en la ruta');
  });

  it('solo los organizadores crean rutas', async () => {
    const res = await request(app).post('/organizer/routes').set(comoExplorador).send(datos);
    expect(res.status).toBe(403);
  });
});

describe('PUT y DELETE /organizer/routes/:id', () => {
  it('al editar mantiene eventos que ya estaban en la ruta aunque sean de otro organizador', async () => {
    prismaMock.ruta.findFirst
      .mockResolvedValueOnce({ id: 30, eventos: [{ evento: { id: 11 } }] }) // su ruta
      .mockResolvedValueOnce(null); // nombre libre
    prismaMock.evento.findMany.mockResolvedValue([evento(10, 1), evento(11, 2, 9)]);

    const res = await request(app).put('/organizer/routes/30').set(comoOrganizador).send(datos);

    expect(res.status).toBe(200);
    expect(prismaMock.rutaEvento.deleteMany).toHaveBeenCalledWith({ where: { rutaId: 30 } });
  });

  it('no deja editar la ruta de otro organizador', async () => {
    const res = await request(app).put('/organizer/routes/30').set(comoOrganizador).send(datos);
    expect(res.status).toBe(404);
  });

  it('elimina solo sus rutas', async () => {
    prismaMock.ruta.deleteMany.mockResolvedValue({ count: 0 });
    const res = await request(app).delete('/organizer/routes/30').set(comoOrganizador);

    expect(res.status).toBe(404);
    expect(prismaMock.ruta.deleteMany).toHaveBeenCalledWith({
      where: { id: 30, organizadorId: 5 },
    });
  });
});
