import { api } from '@/lib/api';
import type { Usuario } from '@/types';

export async function actualizarNombre(nombre: string) {
  const datos = await api<{ usuario: Usuario }>('/me', {
    method: 'PATCH',
    body: { nombre },
  });
  return datos.usuario;
}
