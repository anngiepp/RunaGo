import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: {
    findUnique: vi.fn(),
    findMany: vi.fn(),
    update: vi.fn(),
    count: vi.fn(),
    groupBy: vi.fn(),
  },
  evento: {
    findMany: vi.fn(),
    findFirst: vi.fn(),
    findUnique: vi.fn(),
    count: vi.fn(),
    update: vi.fn(),
    delete: vi.fn(),
  },
  ruta: { findMany: vi.fn() },
  membresia: { groupBy: vi.fn() },
  pago: { aggregate: vi.fn() },
  resena: { aggregate: vi.fn() },
  favorito: { findMany: vi.fn(), findUnique: vi.fn() },
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';
import { inicioDeMesLima } from '../src/lib/planes';

const comoAdmin = { Authorization: `Bearer ${crearToken({ id: 1, rol: 'ADMIN' })}` };
const comoExplorador = { Authorization: `Bearer ${crearToken({ id: 7, rol: 'EXPLORADOR' })}` };
const comoOrganizador = { Authorization: `Bearer ${crearToken({ id: 5, rol: 'ORGANIZADOR' })}` };

beforeEach(() => {
  vi.clearAllMocks();
  // Por defecto todas las cuentas están activas
  prismaMock.usuario.findUnique.mockResolvedValue({ id: 7, activo: true });
  prismaMock.evento.findUnique.mockResolvedValue({ id: 5 });
  prismaMock.evento.findMany.mockResolvedValue([]);
  prismaMock.evento.count.mockResolvedValue(0);
  prismaMock.ruta.findMany.mockResolvedValue([]);
  prismaMock.favorito.findMany.mockResolvedValue([]);
});

describe('permisos del panel de administración', () => {
  const rutas = [
    ['get', '/admin/summary'],
    ['get', '/admin/users'],
    ['patch', '/admin/users/7'],
    ['get', '/admin/events'],
    ['patch', '/admin/events/5'],
    ['delete', '/admin/events/5'],
  ] as const;

  it('sin sesión responde 401', async () => {
    for (const [metodo, ruta] of rutas) {
      expect((await request(app)[metodo](ruta)).status).toBe(401);
    }
  });

  it('explorador y organizador reciben 403 en todas las rutas', async () => {
    for (const cabecera of [comoExplorador, comoOrganizador]) {
      for (const [metodo, ruta] of rutas) {
        const res = await request(app)[metodo](ruta).set(cabecera).send({ activo: false });
        expect(res.status).toBe(403);
      }
    }
    expect(prismaMock.usuario.update).not.toHaveBeenCalled();
    expect(prismaMock.evento.update).not.toHaveBeenCalled();
    expect(prismaMock.evento.delete).not.toHaveBeenCalled();
  });
});

describe('resumen', () => {
  it('cuenta usuarios por rol, eventos, membresías activas e ingresos simulados del mes', async () => {
    prismaMock.usuario.groupBy.mockResolvedValue([
      { rol: 'EXPLORADOR', _count: { _all: 8 } },
      { rol: 'ORGANIZADOR', _count: { _all: 5 } },
      { rol: 'ADMIN', _count: { _all: 1 } },
    ]);
    prismaMock.usuario.count.mockResolvedValue(2);
    prismaMock.evento.count.mockResolvedValueOnce(30).mockResolvedValueOnce(1);
    prismaMock.membresia.groupBy.mockResolvedValue([
      { plan: 'ORGANIZADOR_BASICO', _count: { _all: 1 } },
      { plan: 'ORGANIZADOR_PRO', _count: { _all: 3 } },
    ]);
    prismaMock.pago.aggregate.mockResolvedValue({ _sum: { monto: '45.80' }, _count: { _all: 2 } });

    const res = await request(app).get('/admin/summary').set(comoAdmin);

    expect(res.status).toBe(200);
    expect(res.body.usuarios).toEqual({
      EXPLORADOR: 8,
      ORGANIZADOR: 5,
      ADMIN: 1,
      total: 14,
      desactivados: 2,
    });
    expect(res.body.eventos).toEqual({ publicados: 30, ocultos: 1 });
    expect(res.body.membresias).toEqual({
      EXPLORADOR_PREMIUM: 0,
      ORGANIZADOR_BASICO: 1,
      ORGANIZADOR_PRO: 3,
      total: 4,
    });
    expect(res.body.ingresosDelMes).toMatchObject({ total: 45.8, pagos: 2 });
    expect(prismaMock.pago.aggregate.mock.calls[0][0].where).toEqual({
      estado: 'SIMULADO',
      creadoEn: { gte: inicioDeMesLima() },
    });
  });

  it('sin pagos este mes, los ingresos son 0', async () => {
    prismaMock.usuario.groupBy.mockResolvedValue([]);
    prismaMock.usuario.count.mockResolvedValue(0);
    prismaMock.membresia.groupBy.mockResolvedValue([]);
    prismaMock.pago.aggregate.mockResolvedValue({ _sum: { monto: null }, _count: { _all: 0 } });

    const res = await request(app).get('/admin/summary').set(comoAdmin);
    expect(res.body.ingresosDelMes).toMatchObject({ total: 0, pagos: 0 });
  });
});

describe('usuarios', () => {
  it('lista con filtro por rol, búsqueda por texto y el nombre del plan', async () => {
    prismaMock.usuario.findMany.mockResolvedValue([
      {
        id: 5,
        nombre: 'Org',
        correo: 'o@x.pe',
        rol: 'ORGANIZADOR',
        activo: true,
        membresias: [{ plan: 'ORGANIZADOR_BASICO' }],
      },
      { id: 7, nombre: 'Exp', correo: 'e@x.pe', rol: 'EXPLORADOR', activo: false, membresias: [] },
      { id: 1, nombre: 'Admin', correo: 'a@x.pe', rol: 'ADMIN', activo: true, membresias: [] },
    ]);

    const res = await request(app).get('/admin/users?rol=ORGANIZADOR&q=ana').set(comoAdmin);

    expect(res.status).toBe(200);
    expect(res.body.usuarios.map((u: { plan: string | null }) => u.plan)).toEqual([
      'Básico',
      'Gratuito',
      null,
    ]);
    expect(res.body.usuarios[0]).not.toHaveProperty('membresias');
    const where = prismaMock.usuario.findMany.mock.calls[0][0].where;
    expect(where.rol).toBe('ORGANIZADOR');
    expect(where.OR[0]).toEqual({ nombre: { contains: 'ana', mode: 'insensitive' } });
  });

  it('desactiva y vuelve a activar una cuenta', async () => {
    prismaMock.usuario.update.mockImplementation(({ data }) =>
      Promise.resolve({ id: 7, nombre: 'Exp', correo: 'e@x.pe', rol: 'EXPLORADOR', ...data }),
    );

    const desactivar = await request(app)
      .patch('/admin/users/7')
      .set(comoAdmin)
      .send({ activo: false });
    expect(desactivar.status).toBe(200);
    expect(desactivar.body.usuario.activo).toBe(false);
    expect(prismaMock.usuario.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 7 }, data: { activo: false } }),
    );

    const activar = await request(app)
      .patch('/admin/users/7')
      .set(comoAdmin)
      .send({ activo: true });
    expect(activar.body.usuario.activo).toBe(true);
  });

  it('el administrador no puede desactivarse a sí mismo', async () => {
    const res = await request(app).patch('/admin/users/1').set(comoAdmin).send({ activo: false });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe('No puedes desactivar tu propia cuenta');
    expect(prismaMock.usuario.update).not.toHaveBeenCalled();
  });

  it('valida el cuerpo y responde 404 si el usuario no existe', async () => {
    const malo = await request(app).patch('/admin/users/7').set(comoAdmin).send({ activo: 'no' });
    expect(malo.status).toBe(400);

    prismaMock.usuario.findUnique
      .mockResolvedValueOnce({ id: 1, activo: true }) // el admin que hace la petición
      .mockResolvedValueOnce(null);
    const noExiste = await request(app)
      .patch('/admin/users/99')
      .set(comoAdmin)
      .send({ activo: false });
    expect(noExiste.status).toBe(404);
  });
});

describe('cuentas desactivadas', () => {
  it('no pueden iniciar sesión, con un mensaje claro', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: 7,
      nombre: 'Exp',
      correo: 'e@x.pe',
      rol: 'EXPLORADOR',
      activo: false,
      contrasenaHash: bcrypt.hashSync('clave-segura-123', 4),
    });

    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'e@x.pe', contrasena: 'clave-segura-123' });

    expect(res.status).toBe(403);
    expect(res.body.error).toBe(
      'Tu cuenta está desactivada. Si crees que es un error, escribe al equipo de RunaGo.',
    );
    expect(res.body).not.toHaveProperty('token');
  });

  it('con la contraseña equivocada no se revela que la cuenta existe', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({
      id: 7,
      activo: false,
      contrasenaHash: bcrypt.hashSync('clave-segura-123', 4),
    });
    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'e@x.pe', contrasena: 'otra-clave-999' });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Usuario, correo o contraseña incorrectos');
  });

  it('su token deja de servir apenas se desactiva', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({ activo: false });
    const res = await request(app).get('/organizer/events').set(comoOrganizador);

    expect(res.status).toBe(401);
    expect(res.body.error).toBe('Tu cuenta fue desactivada por un administrador');
    expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
      where: { id: 5 },
      select: { activo: true },
    });
  });

  it('con token opcional se le trata como visitante', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({ activo: false });
    const res = await request(app).get('/events').set(comoExplorador);
    expect(res.status).toBe(200);
    expect(prismaMock.favorito.findMany).not.toHaveBeenCalled();
  });
});

describe('eventos', () => {
  it('lista todos los eventos con su estado y busca por título u organizador', async () => {
    await request(app).get('/admin/events?q=jazz').set(comoAdmin);
    const where = prismaMock.evento.findMany.mock.calls[0][0].where;
    expect(where.OR).toEqual([
      { titulo: { contains: 'jazz', mode: 'insensitive' } },
      { organizador: { nombre: { contains: 'jazz', mode: 'insensitive' } } },
    ]);
    // Sin filtro de estado: el admin ve también los ocultos y los pasados
    expect(where).not.toHaveProperty('estado');
  });

  it('oculta y vuelve a mostrar un evento', async () => {
    prismaMock.evento.update.mockImplementation(({ data }) =>
      Promise.resolve({ id: 5, titulo: 'Jazz', ...data }),
    );

    const ocultar = await request(app)
      .patch('/admin/events/5')
      .set(comoAdmin)
      .send({ estado: 'OCULTO' });
    expect(ocultar.status).toBe(200);
    expect(ocultar.body.evento.estado).toBe('OCULTO');

    const mostrar = await request(app)
      .patch('/admin/events/5')
      .set(comoAdmin)
      .send({ estado: 'PUBLICADO' });
    expect(mostrar.body.evento.estado).toBe('PUBLICADO');

    const malo = await request(app)
      .patch('/admin/events/5')
      .set(comoAdmin)
      .send({ estado: 'BORRADO' });
    expect(malo.status).toBe(400);
  });

  it('elimina un evento, y responde 404 si no existe', async () => {
    expect((await request(app).delete('/admin/events/5').set(comoAdmin)).status).toBe(200);
    expect(prismaMock.evento.delete).toHaveBeenCalledWith({ where: { id: 5 } });

    prismaMock.evento.findUnique.mockResolvedValue(null);
    expect((await request(app).delete('/admin/events/404').set(comoAdmin)).status).toBe(404);
  });

  it('un evento oculto no sale en la búsqueda, el detalle, las rutas ni planes nuevos', async () => {
    // Buscar y mapa: solo eventos PUBLICADO
    await request(app).get('/events?q=jazz');
    expect(prismaMock.evento.findMany.mock.calls[0][0].where.AND[0].estado).toBe('PUBLICADO');

    // Detalle: un oculto responde 404
    prismaMock.evento.findFirst.mockResolvedValue(null);
    expect((await request(app).get('/events/5')).status).toBe(404);
    expect(prismaMock.evento.findFirst.mock.calls[0][0].where).toMatchObject({
      estado: 'PUBLICADO',
    });

    // Rutas: los eventos de cada ruta se filtran por PUBLICADO
    await request(app).get('/routes/popular');
    expect(JSON.stringify(prismaMock.ruta.findMany.mock.calls[0][0])).toContain(
      '"estado":"PUBLICADO"',
    );

    // Plan: no se puede agregar un evento oculto
    const plan = await request(app)
      .put('/favorites/5/plan')
      .set(comoExplorador)
      .send({ enPlan: true });
    expect(plan.status).toBe(404);
  });
});
