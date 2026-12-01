import bcrypt from 'bcryptjs';
import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { crearToken } from '../lib/jwt';
import type { LoginInput, RegistroInput } from '../validators/auth.validator';

export const datosPublicos = {
  id: true,
  nombre: true,
  correo: true,
  rol: true,
  creadoEn: true,
} as const;

export async function registrar(datos: RegistroInput) {
  const existente = await prisma.usuario.findUnique({ where: { correo: datos.correo } });
  if (existente) {
    throw new HttpError(409, 'Ya existe una cuenta con ese correo');
  }

  return prisma.usuario.create({
    data: {
      nombre: datos.nombre,
      correo: datos.correo,
      contrasenaHash: await bcrypt.hash(datos.contrasena, 10),
      rol: datos.rol,
    },
    select: datosPublicos,
  });
}

// Devuelve el usuario solo si existe y la contraseña es correcta
async function revisarCredenciales(datos: LoginInput) {
  const usuario = await prisma.usuario.findUnique({ where: { correo: datos.correo } });
  const contrasenaValida = usuario
    ? await bcrypt.compare(datos.contrasena, usuario.contrasenaHash)
    : false;
  return usuario && contrasenaValida ? usuario : null;
}

function respuestaDeLogin(usuario: NonNullable<Awaited<ReturnType<typeof revisarCredenciales>>>) {
  const { id, nombre, correo, rol, creadoEn } = usuario;
  return { token: crearToken(usuario), usuario: { id, nombre, correo, rol, creadoEn } };
}

// Login de exploradores y organizadores. Un administrador aquí es como si no existiera:
// tiene su propio acceso en /auth/admin/login
export async function login(datos: LoginInput) {
  const usuario = await revisarCredenciales(datos);
  if (!usuario || usuario.rol === 'ADMIN') {
    throw new HttpError(401, 'Correo o contraseña incorrectos');
  }
  // Se revisa después de la contraseña, para no contarle a cualquiera qué cuentas existen
  if (!usuario.activo) {
    throw new HttpError(
      403,
      'Tu cuenta está desactivada. Si crees que es un error, escribe al equipo de RunaGo.',
    );
  }
  return respuestaDeLogin(usuario);
}

// Login solo para administradores activos. Cualquier otro caso responde lo mismo,
// para no revelar qué cuentas existen ni de qué rol son
export async function loginAdmin(datos: LoginInput) {
  const usuario = await revisarCredenciales(datos);
  if (!usuario || usuario.rol !== 'ADMIN' || !usuario.activo) {
    throw new HttpError(401, 'Credenciales incorrectas');
  }
  return respuestaDeLogin(usuario);
}
