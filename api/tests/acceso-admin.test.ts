import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Prisma falso: las pruebas nunca se conectan a una base real
const prismaMock = vi.hoisted(() => ({
  usuario: { findUnique: vi.fn(), create: vi.fn() },
}));

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));

import app from '../src/app';

const CLAVE = 'clave-segura-123';
const hash = bcrypt.hashSync(CLAVE, 4);

function cuenta(rol: 'ADMIN' | 'EXPLORADOR' | 'ORGANIZADOR', activo = true) {
  return {
    id: rol === 'ADMIN' ? 1 : 7,
    nombre: 'Persona de prueba',
    correo: 'persona@runago.pe',
    rol,
    activo,
    creadoEn: new Date('2026-11-01T00:00:00Z'),
    contrasenaHash: hash,
  };
}

// Cada prueba usa su propia IP para que el límite de intentos de una no afecte a otra
let ip = 0;
function loginAdmin(correo: string, contrasena: string, desde = `10.0.0.${ip}`) {
  return request(app)
    .post('/auth/admin/login')
    .set('X-Forwarded-For', desde)
    .send({ correo, contrasena });
}

beforeEach(() => {
  vi.clearAllMocks();
  ip += 1;
});

describe('POST /auth/admin/login', () => {
  it('un administrador activo entra y recibe su token', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(cuenta('ADMIN'));
    const res = await loginAdmin('persona@runago.pe', CLAVE);

    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.usuario).toMatchObject({ id: 1, rol: 'ADMIN' });
    expect(res.body.usuario).not.toHaveProperty('contrasenaHash');
  });

  it('responde siempre "Credenciales incorrectas" (401), sin revelar el motivo', async () => {
    const casos = [
      {
        nombre: 'explorador con su contraseña correcta',
        usuario: cuenta('EXPLORADOR'),
        clave: CLAVE,
      },
      {
        nombre: 'organizador con su contraseña correcta',
        usuario: cuenta('ORGANIZADOR'),
        clave: CLAVE,
      },
      { nombre: 'admin con contraseña mala', usuario: cuenta('ADMIN'), clave: 'otra-clave-999' },
      { nombre: 'admin desactivado', usuario: cuenta('ADMIN', false), clave: CLAVE },
      { nombre: 'correo que no existe', usuario: null, clave: CLAVE },
    ];

    for (const caso of casos) {
      prismaMock.usuario.findUnique.mockResolvedValue(caso.usuario);
      // Una IP por caso, para no llegar al límite de intentos
      const res = await loginAdmin(
        'persona@runago.pe',
        caso.clave,
        `10.1.0.${casos.indexOf(caso)}`,
      );

      expect(res.status, caso.nombre).toBe(401);
      expect(res.body, caso.nombre).toEqual({ ok: false, error: 'Credenciales incorrectas' });
    }
  });

  it('después de 5 intentos fallidos responde 429 por 15 minutos', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(cuenta('ADMIN'));

    for (let intento = 1; intento <= 5; intento++) {
      expect((await loginAdmin('persona@runago.pe', 'mala')).status).toBe(401);
    }
    const bloqueado = await loginAdmin('persona@runago.pe', CLAVE);

    expect(bloqueado.status).toBe(429);
    expect(bloqueado.body.error).toBe(
      'Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo.',
    );
    // Desde otra IP sí se puede
    expect((await loginAdmin('persona@runago.pe', CLAVE, '10.9.9.9')).status).toBe(200);
  });

  it('los intentos correctos no cuentan para el límite', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(cuenta('ADMIN'));

    for (let intento = 1; intento <= 4; intento++) {
      await loginAdmin('persona@runago.pe', 'mala');
    }
    expect((await loginAdmin('persona@runago.pe', CLAVE)).status).toBe(200);
    expect((await loginAdmin('persona@runago.pe', 'mala')).status).toBe(401);
    expect((await loginAdmin('persona@runago.pe', CLAVE)).status).toBe(429);
  });
});

describe('POST /auth/login con un administrador', () => {
  it('lo rechaza con el mensaje genérico, como si no existiera', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(cuenta('ADMIN'));
    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'persona@runago.pe', contrasena: CLAVE });

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ ok: false, error: 'Usuario, correo o contraseña incorrectos' });
  });

  it('exploradores y organizadores siguen entrando normalmente', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(cuenta('ORGANIZADOR'));
    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'persona@runago.pe', contrasena: CLAVE });
    expect(res.status).toBe(200);
    expect(res.body.usuario.rol).toBe('ORGANIZADOR');
  });
});

describe('POST /auth/registro', () => {
  it('no deja crear cuentas ADMIN ni con otro rol inventado', async () => {
    for (const rol of ['ADMIN', 'SUPERADMIN', 'admin']) {
      const res = await request(app)
        .post('/auth/registro')
        .send({
          nombre: 'Intruso',
          usuario: 'intruso',
          correo: 'intruso@runago.pe',
          contrasena: CLAVE,
          rol,
        });

      expect(res.status, rol).toBe(400);
      expect(res.body.error).toBe('El rol debe ser EXPLORADOR u ORGANIZADOR');
    }
    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });
});
