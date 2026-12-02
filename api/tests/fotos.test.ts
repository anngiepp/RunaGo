import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Storage con datos de prueba; fetch es falso, así que nunca se sube nada de verdad
const { prismaMock, fetchMock } = vi.hoisted(() => {
  process.env.SUPABASE_URL = 'https://proyecto-prueba.supabase.co';
  process.env.SUPABASE_SERVICE_ROLE_KEY = 'clave-de-prueba';
  return {
    prismaMock: { usuario: { findUnique: vi.fn() } },
    fetchMock: vi.fn(),
  };
});

vi.mock('../src/lib/prisma', () => ({ prisma: prismaMock }));
vi.stubGlobal('fetch', fetchMock);

import app from '../src/app';
import { crearToken } from '../src/lib/jwt';

const comoOrganizador = { Authorization: `Bearer ${crearToken({ id: 5, rol: 'ORGANIZADOR' })}` };
const comoExplorador = { Authorization: `Bearer ${crearToken({ id: 7, rol: 'EXPLORADOR' })}` };

const jpg = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]);

beforeEach(() => {
  vi.clearAllMocks();
  prismaMock.usuario.findUnique.mockResolvedValue({ activo: true });
  fetchMock.mockResolvedValue(new Response('{}', { status: 200 }));
});

describe('POST /organizer/photos', () => {
  it('sube la foto al bucket y devuelve su URL pública', async () => {
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoOrganizador)
      .set('Content-Type', 'image/jpeg')
      .send(jpg);

    expect(res.status).toBe(201);
    expect(res.body.url).toMatch(
      /^https:\/\/proyecto-prueba\.supabase\.co\/storage\/v1\/object\/public\/fotos-eventos\/eventos\/5\/.+\.jpg$/,
    );
    const [url, opciones] = fetchMock.mock.calls[0];
    expect(url).toMatch(/\/storage\/v1\/object\/fotos-eventos\/eventos\/5\/.+\.jpg$/);
    expect(opciones.headers.Authorization).toBe('Bearer clave-de-prueba');
  });

  it('rechaza un archivo que dice ser imagen pero no lo es', async () => {
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoOrganizador)
      .set('Content-Type', 'image/png')
      .send(Buffer.from('esto no es una foto'));

    expect(res.status).toBe(400);
    expect(res.body.error).toBe('Sube una imagen JPG, PNG o WEBP');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rechaza formatos que no son JPG, PNG o WEBP', async () => {
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoOrganizador)
      .set('Content-Type', 'image/gif')
      .send(Buffer.from('GIF89a'));

    expect(res.status).toBe(400);
  });

  it('rechaza fotos de más de 5 MB', async () => {
    const grande = Buffer.concat([jpg, Buffer.alloc(5 * 1024 * 1024)]);
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoOrganizador)
      .set('Content-Type', 'image/jpeg')
      .send(grande);

    expect(res.status).toBe(413);
    expect(res.body.error).toMatch(/5 MB/);
  });

  it('avisa si Storage no pudo guardar la foto', async () => {
    fetchMock.mockResolvedValue(new Response('error', { status: 500 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoOrganizador)
      .set('Content-Type', 'image/jpeg')
      .send(jpg);

    expect(res.status).toBe(502);
  });

  it('solo los organizadores pueden subir fotos', async () => {
    const res = await request(app)
      .post('/organizer/photos')
      .set(comoExplorador)
      .set('Content-Type', 'image/jpeg')
      .send(jpg);

    expect(res.status).toBe(403);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
