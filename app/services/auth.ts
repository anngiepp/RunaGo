import { api } from '@/lib/api';
import type { Rol, Usuario } from '@/types';

export type DatosRegistro = {
  nombre: string;
  usuario: string;
  // Con correo o con celular (el celular lleva el código que le llegó)
  correo?: string;
  telefono?: string;
  codigo?: string;
  contrasena: string;
  rol: Exclude<Rol, 'ADMIN'>;
};

// identificador: el usuario (con o sin @) o el correo
export async function login(identificador: string, contrasena: string) {
  const datos = await api<{ token: string }>('/auth/login', {
    method: 'POST',
    body: { identificador, contrasena },
    mensajes: { 401: 'Usuario, correo o contraseña incorrectos' },
  });
  return datos.token;
}

// El SMS es simulado: la API devuelve el código para poder probar el registro
export async function enviarCodigo(telefono: string) {
  return api<{ codigoDePrueba: string; minutos: number }>('/auth/codigo', {
    method: 'POST',
    body: { telefono },
  });
}

export async function loginGoogle(idToken: string, rol: Exclude<Rol, 'ADMIN'> = 'EXPLORADOR') {
  const datos = await api<{ token: string }>('/auth/google', {
    method: 'POST',
    body: { idToken, rol },
  });
  return datos.token;
}

// Acceso de administración. Los mensajes (credenciales incorrectas o demasiados intentos) vienen de la API
export async function loginAdmin(correo: string, contrasena: string) {
  const datos = await api<{ token: string }>('/auth/admin/login', {
    method: 'POST',
    body: { correo, contrasena },
  });
  return datos.token;
}

export async function registrar(datos: DatosRegistro) {
  await api('/auth/registro', {
    method: 'POST',
    body: datos,
  });
}

export async function obtenerPerfil() {
  const datos = await api<{ usuario: Usuario }>('/me');
  return datos.usuario;
}
