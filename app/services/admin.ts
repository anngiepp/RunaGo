import { api } from '@/lib/api';
import type { EventoAdmin, ResumenAdmin, Rol, UsuarioAdmin } from '@/types';

export async function obtenerResumen() {
  return api<ResumenAdmin>('/admin/summary');
}

export async function listarUsuarios(rol?: Rol, texto?: string) {
  const parametros = new URLSearchParams();
  if (rol) parametros.set('rol', rol);
  if (texto) parametros.set('q', texto);
  const datos = await api<{ usuarios: UsuarioAdmin[] }>(`/admin/users?${parametros}`);
  return datos.usuarios;
}

export async function cambiarEstadoUsuario(id: number, activo: boolean) {
  await api(`/admin/users/${id}`, { method: 'PATCH', body: { activo } });
}

export async function listarEventosAdmin(texto?: string) {
  const parametros = new URLSearchParams();
  if (texto) parametros.set('q', texto);
  const datos = await api<{ eventos: EventoAdmin[] }>(`/admin/events?${parametros}`);
  return datos.eventos;
}

export async function cambiarEstadoEvento(id: number, estado: 'PUBLICADO' | 'OCULTO') {
  await api(`/admin/events/${id}`, { method: 'PATCH', body: { estado } });
}

export async function eliminarEventoAdmin(id: number) {
  await api(`/admin/events/${id}`, { method: 'DELETE' });
}
