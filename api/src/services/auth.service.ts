import { randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { env } from '../config/env';
import type { Usuario } from '../generated/prisma/client';
import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { crearToken } from '../lib/jwt';
import { verificarTokenGoogle } from '../lib/google';
import type {
  GoogleInput,
  LoginAdminInput,
  LoginInput,
  RegistroInput,
} from '../validators/auth.validator';

export const datosPublicos = {
  id: true,
  nombre: true,
  usuario: true,
  correo: true,
  telefono: true,
  rol: true,
  creadoEn: true,
} as const;

const MINUTOS_CODIGO = 10;
const INTENTOS_CODIGO = 5;
const SEGUNDOS_ENTRE_CODIGOS = 30;

export async function registrar(datos: RegistroInput) {
  if (await prisma.usuario.findUnique({ where: { usuario: datos.usuario } })) {
    throw new HttpError(409, 'Ese usuario ya está en uso, prueba con otro');
  }
  if (datos.correo && (await prisma.usuario.findUnique({ where: { correo: datos.correo } }))) {
    throw new HttpError(409, 'Ya existe una cuenta con ese correo');
  }
  if (datos.telefono) {
    if (await prisma.usuario.findUnique({ where: { telefono: datos.telefono } })) {
      throw new HttpError(409, 'Ya existe una cuenta con ese celular');
    }
    await revisarCodigo(datos.telefono, datos.codigo ?? '');
  }

  const usuario = await prisma.usuario.create({
    data: {
      nombre: datos.nombre,
      usuario: datos.usuario,
      correo: datos.correo,
      telefono: datos.telefono,
      contrasenaHash: await bcrypt.hash(datos.contrasena, 10),
      rol: datos.rol,
    },
    select: datosPublicos,
  });
  if (datos.telefono) {
    await prisma.codigoVerificacion.deleteMany({ where: { telefono: datos.telefono } });
  }
  return usuario;
}

// "SMS" simulado: se guarda el código (cifrado) y se devuelve en la respuesta para la demo
export async function enviarCodigo(telefono: string) {
  if (await prisma.usuario.findUnique({ where: { telefono } })) {
    throw new HttpError(409, 'Ya existe una cuenta con ese celular');
  }
  const ultimo = await prisma.codigoVerificacion.findFirst({
    where: { telefono },
    orderBy: { creadoEn: 'desc' },
  });
  if (ultimo && Date.now() - ultimo.creadoEn.getTime() < SEGUNDOS_ENTRE_CODIGOS * 1000) {
    throw new HttpError(429, 'Espera unos segundos antes de pedir otro código');
  }

  const codigo = String(randomInt(100000, 1000000));
  await prisma.codigoVerificacion.create({
    data: {
      telefono,
      codigoHash: await bcrypt.hash(codigo, 10),
      expiraEn: new Date(Date.now() + MINUTOS_CODIGO * 60 * 1000),
    },
  });
  console.info(`[SMS simulado] Código para ${telefono}: ${codigo}`);
  return { codigoDePrueba: codigo, minutos: MINUTOS_CODIGO };
}

// Revisa el último código vigente de ese celular; cada error suma un intento
async function revisarCodigo(telefono: string, codigo: string) {
  const vigente = await prisma.codigoVerificacion.findFirst({
    where: { telefono, expiraEn: { gt: new Date() } },
    orderBy: { creadoEn: 'desc' },
  });
  if (!vigente || vigente.intentos >= INTENTOS_CODIGO) {
    throw new HttpError(400, 'El código ya venció o tuvo muchos intentos. Pide uno nuevo.');
  }
  if (!(await bcrypt.compare(codigo, vigente.codigoHash))) {
    await prisma.codigoVerificacion.update({
      where: { id: vigente.id },
      data: { intentos: { increment: 1 } },
    });
    throw new HttpError(400, 'El código no es correcto');
  }
}

// Con @ y algo antes es un correo; si no, es un usuario ("@mica" o "mica")
function buscarPorIdentificador(identificador: string) {
  const esCorreo = identificador.includes('@') && !identificador.startsWith('@');
  return prisma.usuario.findUnique({
    where: esCorreo ? { correo: identificador } : { usuario: identificador.replace(/^@/, '') },
  });
}

// Devuelve el usuario solo si existe, tiene contraseña y es correcta
async function revisarContrasena(usuario: Usuario | null, contrasena: string) {
  const valida = usuario?.contrasenaHash
    ? await bcrypt.compare(contrasena, usuario.contrasenaHash)
    : false;
  return usuario && valida ? usuario : null;
}

function respuestaDeLogin(usuario: Usuario) {
  const { id, nombre, correo, telefono, rol, creadoEn } = usuario;
  return {
    token: crearToken(usuario),
    usuario: { id, nombre, usuario: usuario.usuario, correo, telefono, rol, creadoEn },
  };
}

function revisarActivo(usuario: Usuario) {
  if (!usuario.activo) {
    throw new HttpError(
      403,
      'Tu cuenta está desactivada. Si crees que es un error, escribe al equipo de RunaGo.',
    );
  }
}

// Login de exploradores y organizadores. Un administrador aquí es como si no existiera:
// tiene su propio acceso en /auth/admin/login
export async function login(datos: LoginInput) {
  const usuario = await revisarContrasena(
    await buscarPorIdentificador(datos.identificador),
    datos.contrasena,
  );
  if (!usuario || usuario.rol === 'ADMIN') {
    throw new HttpError(401, 'Usuario, correo o contraseña incorrectos');
  }
  // Se revisa después de la contraseña, para no contarle a cualquiera qué cuentas existen
  revisarActivo(usuario);
  return respuestaDeLogin(usuario);
}

// Login solo para administradores activos. Cualquier otro caso responde lo mismo,
// para no revelar qué cuentas existen ni de qué rol son
export async function loginAdmin(datos: LoginAdminInput) {
  const usuario = await revisarContrasena(
    await prisma.usuario.findUnique({ where: { correo: datos.correo } }),
    datos.contrasena,
  );
  if (!usuario || usuario.rol !== 'ADMIN' || !usuario.activo) {
    throw new HttpError(401, 'Credenciales incorrectas');
  }
  return respuestaDeLogin(usuario);
}

// Usuario libre a partir del correo: "mica.rojas@gmail.com" → "mica.rojas" (o "mica.rojas482")
async function usuarioLibre(correo: string) {
  const base =
    correo
      .split('@')[0]
      .toLowerCase()
      .replace(/[^a-z0-9._]/g, '')
      .slice(0, 16) || 'runa';
  let candidato = base.length >= 3 ? base : `${base}go`;
  while (await prisma.usuario.findUnique({ where: { usuario: candidato } })) {
    candidato = `${base}${randomInt(100, 1000)}`;
  }
  return candidato;
}

// Entrar (o crear la cuenta) con Google. Si ya había una cuenta con ese correo, se vincula
export async function loginGoogle(datos: GoogleInput) {
  if (env.GOOGLE_CLIENT_IDS.length === 0) {
    throw new HttpError(503, 'El acceso con Google todavía no está configurado');
  }
  const google = await verificarTokenGoogle(datos.idToken);
  if (!google) {
    throw new HttpError(401, 'No pudimos confirmar tu cuenta de Google. Inténtalo de nuevo.');
  }

  let usuario =
    (await prisma.usuario.findUnique({ where: { googleId: google.googleId } })) ??
    (await prisma.usuario.findUnique({ where: { correo: google.correo } }));
  const nuevo = !usuario;
  if (usuario?.rol === 'ADMIN') {
    throw new HttpError(401, 'Esta cuenta no puede entrar con Google');
  }

  if (usuario && !usuario.googleId) {
    usuario = await prisma.usuario.update({
      where: { id: usuario.id },
      data: { googleId: google.googleId },
    });
  }
  if (!usuario) {
    usuario = await prisma.usuario.create({
      data: {
        nombre: google.nombre,
        usuario: await usuarioLibre(google.correo),
        correo: google.correo,
        googleId: google.googleId,
        rol: datos.rol,
      },
    });
  }

  revisarActivo(usuario);
  return { ...respuestaDeLogin(usuario), nuevo };
}
