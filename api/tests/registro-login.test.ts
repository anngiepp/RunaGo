import bcrypt from 'bcryptjs';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// El acceso con Google se activa con un Client ID de prueba y su verificación es falsa
const { prismaMock, googleMock } = vi.hoisted(() => {
  process.env.GOOGLE_CLIENT_IDS = 'cliente-de-prueba.apps.googleusercontent.com';
  return {
    prismaMock: {
      usuario: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
      codigoVerificacion: {
        findFirst: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        deleteMany: vi.fn(),
      },
    },
    googleMock: vi.fn(),
  };
});

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));
vi.mock('../src/lib/google', () => ({ verificarTokenGoogle: googleMock }));

import app from '../src/app';

const CLAVE = 'clave-segura-123';
const ana = {
  id: 1,
  nombre: 'Ana Prueba',
  usuario: 'ana_prueba',
  correo: 'ana@correo.com',
  telefono: null,
  googleId: null,
  rol: 'EXPLORADOR',
  activo: true,
  creadoEn: new Date('2026-11-01T00:00:00Z'),
  contrasenaHash: bcrypt.hashSync(CLAVE, 4),
};

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.usuario.findUnique.mockResolvedValue(null);
  prismaMock.usuario.create.mockImplementation(async ({ data }) => ({
    id: 2,
    activo: true,
    ...data,
  }));
});

describe('POST /auth/login con usuario o correo', () => {
  it('entra con el usuario, con o sin @ y sin importar mayúsculas', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(ana);

    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: '@Ana_Prueba', contrasena: CLAVE });

    expect(res.status).toBe(200);
    expect(res.body.usuario.usuario).toBe('ana_prueba');
    expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
      where: { usuario: 'ana_prueba' },
    });
  });

  it('entra con el correo', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue(ana);

    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'ANA@correo.com', contrasena: CLAVE });

    expect(res.status).toBe(200);
    expect(prismaMock.usuario.findUnique).toHaveBeenCalledWith({
      where: { correo: 'ana@correo.com' },
    });
  });

  it('una cuenta creada con Google (sin contraseña) no entra con contraseña', async () => {
    prismaMock.usuario.findUnique.mockResolvedValue({ ...ana, contrasenaHash: null });

    const res = await request(app)
      .post('/auth/login')
      .send({ identificador: 'ana_prueba', contrasena: CLAVE });

    expect(res.status).toBe(401);
  });
});

describe('POST /auth/registro con usuario', () => {
  it('responde 409 si el usuario ya está en uso', async () => {
    prismaMock.usuario.findUnique.mockImplementation(async ({ where }) =>
      where.usuario ? ana : null,
    );

    const res = await request(app).post('/auth/registro').send({
      nombre: 'Otra Ana',
      usuario: 'ana_prueba',
      correo: 'otra@correo.com',
      contrasena: CLAVE,
      rol: 'EXPLORADOR',
    });

    expect(res.status).toBe(409);
    expect(res.body.error).toBe('Ese usuario ya está en uso, prueba con otro');
  });

  it('pide correo o celular', async () => {
    const res = await request(app).post('/auth/registro').send({
      nombre: 'Sin Contacto',
      usuario: 'sin_contacto',
      contrasena: CLAVE,
      rol: 'EXPLORADOR',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Ingresa tu correo o tu celular');
  });

  it('rechaza usuarios con espacios o símbolos', async () => {
    const res = await request(app).post('/auth/registro').send({
      nombre: 'Mica',
      usuario: 'mica en ruta!',
      correo: 'mica@correo.com',
      contrasena: CLAVE,
      rol: 'EXPLORADOR',
    });

    expect(res.status).toBe(400);
  });
});

describe('Registro con celular (SMS simulado)', () => {
  it('envía un código de prueba y guarda solo su versión cifrada', async () => {
    prismaMock.codigoVerificacion.findFirst.mockResolvedValue(null);
    vi.spyOn(console, 'info').mockImplementation(() => {});

    const res = await request(app).post('/auth/codigo').send({ telefono: '987 654 321' });

    expect(res.status).toBe(201);
    expect(res.body.codigoDePrueba).toMatch(/^\d{6}$/);
    const { data } = prismaMock.codigoVerificacion.create.mock.calls[0][0];
    expect(data.telefono).toBe('+51987654321');
    expect(data.codigoHash).not.toBe(res.body.codigoDePrueba);
  });

  it('no acepta números que no son celulares peruanos', async () => {
    const res = await request(app).post('/auth/codigo').send({ telefono: '12345' });
    expect(res.status).toBe(400);
  });

  it('con el código correcto crea la cuenta con el celular', async () => {
    prismaMock.codigoVerificacion.findFirst.mockResolvedValue({
      id: 5,
      telefono: '+51987654321',
      codigoHash: bcrypt.hashSync('482913', 4),
      intentos: 0,
      expiraEn: new Date(Date.now() + 60_000),
    });

    const res = await request(app).post('/auth/registro').send({
      nombre: 'Mica',
      usuario: 'mica_enruta',
      telefono: '+51 987-654-321',
      codigo: '482913',
      contrasena: CLAVE,
      rol: 'EXPLORADOR',
    });

    expect(res.status).toBe(201);
    expect(prismaMock.usuario.create.mock.calls[0][0].data.telefono).toBe('+51987654321');
    expect(prismaMock.codigoVerificacion.deleteMany).toHaveBeenCalled();
  });

  it('con un código equivocado no crea la cuenta y suma un intento', async () => {
    prismaMock.codigoVerificacion.findFirst.mockResolvedValue({
      id: 5,
      telefono: '+51987654321',
      codigoHash: bcrypt.hashSync('482913', 4),
      intentos: 0,
      expiraEn: new Date(Date.now() + 60_000),
    });

    const res = await request(app).post('/auth/registro').send({
      nombre: 'Mica',
      usuario: 'mica_enruta',
      telefono: '987654321',
      codigo: '000000',
      contrasena: CLAVE,
      rol: 'EXPLORADOR',
    });

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('El código no es correcto');
    expect(prismaMock.codigoVerificacion.update).toHaveBeenCalled();
    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });
});

describe('POST /auth/google', () => {
  it('crea la cuenta la primera vez, con un usuario sacado del correo', async () => {
    googleMock.mockResolvedValue({
      googleId: 'g-123',
      correo: 'mica.rojas@gmail.com',
      nombre: 'Mica Rojas',
    });

    const res = await request(app).post('/auth/google').send({ idToken: 'token-de-google' });

    expect(res.status).toBe(201);
    expect(res.body.nuevo).toBe(true);
    expect(res.body.token).toBeTruthy();
    const { data } = prismaMock.usuario.create.mock.calls[0][0];
    expect(data).toMatchObject({ usuario: 'mica.rojas', googleId: 'g-123', rol: 'EXPLORADOR' });
    expect(data.contrasenaHash).toBeUndefined();
  });

  it('si ya había una cuenta con ese correo, la vincula en vez de crear otra', async () => {
    googleMock.mockResolvedValue({ googleId: 'g-9', correo: ana.correo, nombre: ana.nombre });
    prismaMock.usuario.findUnique.mockImplementation(async ({ where }) =>
      where.correo ? ana : null,
    );
    prismaMock.usuario.update.mockResolvedValue({ ...ana, googleId: 'g-9' });

    const res = await request(app).post('/auth/google').send({ idToken: 'token-de-google' });

    expect(res.status).toBe(200);
    expect(prismaMock.usuario.update).toHaveBeenCalledWith({
      where: { id: 1 },
      data: { googleId: 'g-9' },
    });
    expect(prismaMock.usuario.create).not.toHaveBeenCalled();
  });

  it('rechaza un token que Google no confirma', async () => {
    googleMock.mockResolvedValue(null);
    const res = await request(app).post('/auth/google').send({ idToken: 'falso' });
    expect(res.status).toBe(401);
  });

  it('un administrador no puede entrar con Google', async () => {
    googleMock.mockResolvedValue({ googleId: 'g-1', correo: 'admin@runago.pe', nombre: 'Admin' });
    prismaMock.usuario.findUnique.mockImplementation(async ({ where }) =>
      where.correo ? { ...ana, rol: 'ADMIN' } : null,
    );

    const res = await request(app).post('/auth/google').send({ idToken: 'token' });

    expect(res.status).toBe(401);
    expect(prismaMock.usuario.update).not.toHaveBeenCalled();
  });
});
