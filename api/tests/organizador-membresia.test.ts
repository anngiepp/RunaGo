import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: { findUnique: vi.fn() },
  evento: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  categoria: { findUnique: vi.fn() },
  lugar: { findFirst: vi.fn(), create: vi.fn() },
  membresia: { findFirst: vi.fn(), updateMany: vi.fn(), create: vi.fn() },
  pago: { create: vi.fn() },
  favorito: { findUnique: vi.fn(), count: vi.fn(), upsert: vi.fn() },
  $transaction: vi.fn((operaciones: Promise<unknown>[]) => Promise.all(operaciones)),
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';
import { inicioDeMesLima } from '../src/lib/planes';

const comoOrganizador = { Authorization: `Bearer ${crearToken({ id: 5, rol: 'ORGANIZADOR' })}` };
const comoExplorador = { Authorization: `Bearer ${crearToken({ id: 7, rol: 'EXPLORADOR' })}` };
const comoAdmin = { Authorization: `Bearer ${crearToken({ id: 1, rol: 'ADMIN' })}` };

const manana = new Date(Date.now() + 24 * 60 * 60 * 1000);

function eventoGuardado(id: number, organizadorId = 5) {
  return {
    id,
    organizadorId,
    categoriaId: 3,
    lugarId: 9,
    titulo: `Evento ${id}`,
    descripcion: 'Descripción de prueba',
    etiquetas: [],
    fechaInicio: manana,
    fechaFin: null,
    latitud: -12.12,
    longitud: -77.03,
    imagenUrl: null,
    precioReferencia: null,
    estado: 'PUBLICADO',
    creadoEn: new Date(),
    categoria: { id: 3, nombre: 'Jazz' },
    organizador: { nombre: 'Colectivo de prueba' },
    lugar: {
      id: 9,
      nombre: 'Parque Kennedy',
      direccion: 'Av. Larco s/n',
      distrito: 'Miraflores',
      latitud: -12.12,
      longitud: -77.03,
      paraderoCercano: null,
      servicioTransporte: null,
      minutosAPie: null,
    },
  };
}

const nuevoEvento = {
  titulo: 'Jam de jazz en el parque',
  descripcion: 'Una tarde de jazz al aire libre para todos.',
  categoriaId: 3,
  lugar: 'Parque Kennedy',
  direccion: 'Av. Larco s/n',
  distrito: 'Miraflores',
  fechaInicio: manana.toISOString(),
  fechaFin: null,
  precio: null,
  imagenUrl: null,
  latitud: -12.12,
  longitud: -77.03,
};

const tarjeta = { nombre: 'Ani Prueba', numero: '4242 4242 4242 4242', vence: '12/30', cvc: '123' };

function conPlan(plan: string | null) {
  prismaMock.membresia.findFirst.mockResolvedValue(
    plan ? { id: 1, plan, fechaFin: new Date('2030-01-01') } : null,
  );
}

beforeEach(() => {
  vi.clearAllMocks();
  conPlan(null);
  prismaMock.evento.count.mockResolvedValue(0);
  prismaMock.evento.findMany.mockResolvedValue([]);
  prismaMock.evento.findUnique.mockResolvedValue(eventoGuardado(10));
  prismaMock.evento.create.mockResolvedValue(eventoGuardado(11));
  prismaMock.evento.update.mockResolvedValue(eventoGuardado(10));
  prismaMock.categoria.findUnique.mockResolvedValue({ id: 3, nombre: 'Jazz' });
  prismaMock.lugar.findFirst.mockResolvedValue({ id: 9 });
  prismaMock.favorito.count.mockResolvedValue(0);
  prismaMock.favorito.findUnique.mockResolvedValue(null);
  prismaMock.evento.findFirst.mockResolvedValue({ id: 20 });
  prismaMock.membresia.updateMany.mockResolvedValue({ count: 0 });
  prismaMock.membresia.create.mockResolvedValue({ id: 2 });
  prismaMock.pago.create.mockImplementation(({ data }) =>
    Promise.resolve({ id: 1, ...data, estado: 'SIMULADO', creadoEn: new Date() }),
  );
});

describe('permisos por rol', () => {
  it('sin sesión responde 401', async () => {
    expect((await request(app).get('/organizer/events')).status).toBe(401);
    expect((await request(app).get('/me/membership')).status).toBe(401);
  });

  it('un explorador no puede entrar a los endpoints del organizador', async () => {
    const lista = await request(app).get('/organizer/events').set(comoExplorador);
    const crear = await request(app)
      .post('/organizer/events')
      .set(comoExplorador)
      .send(nuevoEvento);
    const borrar = await request(app).delete('/organizer/events/10').set(comoExplorador);

    for (const res of [lista, crear, borrar]) {
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('No tienes permiso para realizar esta acción');
    }
    expect(prismaMock.evento.create).not.toHaveBeenCalled();
    expect(prismaMock.evento.delete).not.toHaveBeenCalled();
  });

  it('un administrador no tiene membresía', async () => {
    expect((await request(app).get('/me/membership').set(comoAdmin)).status).toBe(403);
  });
});

describe('eventos del organizador', () => {
  it('lista solo sus eventos, con su estado', async () => {
    prismaMock.evento.findMany.mockResolvedValue([eventoGuardado(10)]);
    const res = await request(app).get('/organizer/events').set(comoOrganizador);

    expect(res.status).toBe(200);
    expect(res.body.eventos[0]).toMatchObject({ id: 10, estado: 'PUBLICADO' });
    expect(prismaMock.evento.findMany.mock.calls[0][0].where).toEqual({ organizadorId: 5 });
  });

  it('crea un evento a su nombre y reutiliza el lugar si ya existe', async () => {
    const res = await request(app).post('/organizer/events').set(comoOrganizador).send(nuevoEvento);

    expect(res.status).toBe(201);
    const datos = prismaMock.evento.create.mock.calls[0][0].data;
    expect(datos).toMatchObject({ organizadorId: 5, lugarId: 9, precioReferencia: null });
    expect(prismaMock.lugar.create).not.toHaveBeenCalled();
  });

  it('guarda los hashtags sin #, sin espacios, en minúsculas y sin repetir', async () => {
    const res = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, etiquetas: ['#Jazz', 'aire libre', 'jazz'] });

    expect(res.status).toBe(201);
    const datos = prismaMock.evento.create.mock.calls[0][0].data;
    expect(datos.etiquetas).toEqual(['jazz', 'airelibre']);
  });

  it('rechaza hashtags con símbolos', async () => {
    const res = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, etiquetas: ['¡fiesta!'] });

    expect(res.status).toBe(400);
  });

  it('valida los datos con mensajes en español', async () => {
    const pasada = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, fechaInicio: '2020-01-01T10:00:00-05:00' });
    expect(pasada.status).toBe(400);
    expect(pasada.body.error).toBe('La fecha y hora deben ser futuras');

    const lejos = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, latitud: 40.4 });
    expect(lejos.body.error).toBe('La ubicación debe estar en Perú');

    const sinTitulo = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, titulo: '' });
    expect(sinTitulo.body.error).toBe('El título debe tener al menos 3 caracteres');
  });

  it('edita y elimina sus propios eventos', async () => {
    const editar = await request(app)
      .put('/organizer/events/10')
      .set(comoOrganizador)
      .send({ ...nuevoEvento, precio: 25 });
    expect(editar.status).toBe(200);
    expect(prismaMock.evento.update.mock.calls[0][0].data.precioReferencia).toBe(25);

    const borrar = await request(app).delete('/organizer/events/10').set(comoOrganizador);
    expect(borrar.status).toBe(200);
    expect(prismaMock.evento.delete).toHaveBeenCalledWith({ where: { id: 10 } });
  });

  it('no puede ver, editar ni eliminar eventos de otro organizador (403)', async () => {
    prismaMock.evento.findUnique.mockResolvedValue(eventoGuardado(10, 99));

    const ver = await request(app).get('/organizer/events/10').set(comoOrganizador);
    const editar = await request(app)
      .put('/organizer/events/10')
      .set(comoOrganizador)
      .send(nuevoEvento);
    const borrar = await request(app).delete('/organizer/events/10').set(comoOrganizador);

    for (const res of [ver, editar, borrar]) {
      expect(res.status).toBe(403);
      expect(res.body.error).toBe('Solo puedes gestionar tus propios eventos');
    }
    expect(prismaMock.evento.update).not.toHaveBeenCalled();
    expect(prismaMock.evento.delete).not.toHaveBeenCalled();
  });

  it('responde 404 si el evento no existe', async () => {
    prismaMock.evento.findUnique.mockResolvedValue(null);
    const res = await request(app).delete('/organizer/events/404').set(comoOrganizador);
    expect(res.status).toBe(404);
  });
});

describe('límites por plan', () => {
  it('organizador Gratuito: 2 eventos por mes', async () => {
    prismaMock.evento.count.mockResolvedValue(2);
    const res = await request(app).post('/organizer/events').set(comoOrganizador).send(nuevoEvento);

    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('LIMITE_PLAN');
    expect(res.body.error).toBe(
      'Con el plan Gratuito puedes publicar 2 eventos por mes. Mejora tu plan para publicar más.',
    );
    expect(prismaMock.evento.create).not.toHaveBeenCalled();
    // Cuenta los eventos creados desde el inicio del mes en Lima
    expect(prismaMock.evento.count.mock.calls[0][0].where).toEqual({
      organizadorId: 5,
      creadoEn: { gte: inicioDeMesLima() },
    });
  });

  it('organizador Básico: puede llegar a 5 y Pro no tiene límite', async () => {
    conPlan('ORGANIZADOR_BASICO');
    prismaMock.evento.count.mockResolvedValue(4);
    expect(
      (await request(app).post('/organizer/events').set(comoOrganizador).send(nuevoEvento)).status,
    ).toBe(201);

    prismaMock.evento.count.mockResolvedValue(5);
    const lleno = await request(app)
      .post('/organizer/events')
      .set(comoOrganizador)
      .send(nuevoEvento);
    expect(lleno.status).toBe(403);
    expect(lleno.body.codigo).toBe('LIMITE_PLAN');

    conPlan('ORGANIZADOR_PRO');
    prismaMock.evento.count.mockResolvedValue(80);
    expect(
      (await request(app).post('/organizer/events').set(comoOrganizador).send(nuevoEvento)).status,
    ).toBe(201);
  });

  it('editar no cuenta para el límite', async () => {
    prismaMock.evento.count.mockResolvedValue(2);
    const res = await request(app)
      .put('/organizer/events/10')
      .set(comoOrganizador)
      .send(nuevoEvento);
    expect(res.status).toBe(200);
  });

  it('explorador Gratuito: hasta 5 eventos en Mi plan', async () => {
    prismaMock.favorito.count.mockResolvedValue(5);
    const res = await request(app)
      .put('/favorites/20/plan')
      .set(comoExplorador)
      .send({ enPlan: true });

    expect(res.status).toBe(403);
    expect(res.body.codigo).toBe('LIMITE_PLAN');
    expect(res.body.error).toContain('hasta 5 eventos en Mi plan');
    expect(prismaMock.favorito.upsert).not.toHaveBeenCalled();
  });

  it('explorador: un evento que ya estaba en el plan no choca con el límite', async () => {
    prismaMock.favorito.count.mockResolvedValue(5);
    prismaMock.favorito.findUnique.mockResolvedValue({ enPlan: true });
    const repetido = await request(app)
      .put('/favorites/20/plan')
      .set(comoExplorador)
      .send({ enPlan: true });
    expect(repetido.status).toBe(200);
  });

  it('explorador Premium: sin límite', async () => {
    conPlan('EXPLORADOR_PREMIUM');
    prismaMock.favorito.count.mockResolvedValue(30);
    const res = await request(app)
      .put('/favorites/20/plan')
      .set(comoExplorador)
      .send({ enPlan: true });
    expect(res.status).toBe(200);
  });
});

describe('membresía y cambio de plan', () => {
  it('muestra el plan actual, el uso y los planes de su rol', async () => {
    prismaMock.favorito.count.mockResolvedValue(3);
    const res = await request(app).get('/me/membership').set(comoExplorador);

    expect(res.status).toBe(200);
    expect(res.body.plan).toMatchObject({ codigo: 'GRATUITO', limite: 5 });
    expect(res.body.uso).toEqual({ usados: 3, limite: 5 });
    expect(res.body.planes.map((plan: { codigo: string }) => plan.codigo)).toEqual([
      'GRATUITO',
      'EXPLORADOR_PREMIUM',
    ]);

    const organizador = await request(app).get('/me/membership').set(comoOrganizador);
    expect(organizador.body.planes.map((plan: { precio: number }) => plan.precio)).toEqual([
      0, 15.9, 29.9,
    ]);
  });

  it('cambia a Premium con el pago de prueba y no guarda la tarjeta', async () => {
    const res = await request(app)
      .post('/me/membership')
      .set(comoExplorador)
      .send({ plan: 'EXPLORADOR_PREMIUM', tarjeta });

    expect(res.status).toBe(200);
    expect(res.body.pago).toMatchObject({
      plan: 'EXPLORADOR_PREMIUM',
      monto: 9.9,
      estado: 'SIMULADO',
    });
    expect(prismaMock.membresia.updateMany).toHaveBeenCalledWith({
      where: { usuarioId: 7, estado: 'ACTIVA' },
      data: { estado: 'CANCELADA' },
    });
    expect(prismaMock.membresia.create.mock.calls[0][0].data.plan).toBe('EXPLORADOR_PREMIUM');
    expect(prismaMock.pago.create.mock.calls[0][0].data).toEqual({
      usuarioId: 7,
      plan: 'EXPLORADOR_PREMIUM',
      monto: 9.9,
    });
    expect(JSON.stringify(prismaMock.pago.create.mock.calls)).not.toContain('4242');
  });

  it('un plan de pago pide la tarjeta de prueba y revisa su formato', async () => {
    const sinTarjeta = await request(app)
      .post('/me/membership')
      .set(comoOrganizador)
      .send({ plan: 'ORGANIZADOR_BASICO' });
    expect(sinTarjeta.status).toBe(400);
    expect(sinTarjeta.body.error).toBe('Completa los datos de la tarjeta de prueba');

    const vencida = await request(app)
      .post('/me/membership')
      .set(comoOrganizador)
      .send({ plan: 'ORGANIZADOR_BASICO', tarjeta: { ...tarjeta, vence: '01/20' } });
    expect(vencida.body.error).toBe('La tarjeta está vencida');

    const corta = await request(app)
      .post('/me/membership')
      .set(comoOrganizador)
      .send({ plan: 'ORGANIZADOR_BASICO', tarjeta: { ...tarjeta, numero: '4242' } });
    expect(corta.body.error).toBe('El número de tarjeta debe tener 16 dígitos');
    expect(prismaMock.pago.create).not.toHaveBeenCalled();
  });

  it('no deja elegir un plan de otro rol ni repetir el actual', async () => {
    const otroRol = await request(app)
      .post('/me/membership')
      .set(comoExplorador)
      .send({ plan: 'ORGANIZADOR_PRO', tarjeta });
    expect(otroRol.status).toBe(400);
    expect(otroRol.body.error).toBe('Ese plan no es para tu tipo de cuenta');

    conPlan('ORGANIZADOR_BASICO');
    const repetido = await request(app)
      .post('/me/membership')
      .set(comoOrganizador)
      .send({ plan: 'ORGANIZADOR_BASICO', tarjeta });
    expect(repetido.status).toBe(409);
  });

  it('volver a Gratuito cancela la membresía sin pago', async () => {
    conPlan('ORGANIZADOR_PRO');
    const res = await request(app)
      .post('/me/membership')
      .set(comoOrganizador)
      .send({ plan: 'GRATUITO' });

    expect(res.status).toBe(200);
    expect(res.body.pago).toBeNull();
    expect(prismaMock.membresia.updateMany).toHaveBeenCalled();
    expect(prismaMock.pago.create).not.toHaveBeenCalled();
  });
});
