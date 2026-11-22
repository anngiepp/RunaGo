import { api } from '@/lib/api';
import type { EventoFavorito } from '@/types';

export async function listarFavoritos() {
  const datos = await api<{ favoritos: EventoFavorito[] }>('/favorites');
  return datos.favoritos;
}

export async function agregarFavorito(eventoId: number) {
  await api(`/favorites/${eventoId}`, {
    method: 'POST',
    mensajes: { 404: 'Este evento ya no está disponible' },
  });
}

export async function quitarFavorito(eventoId: number) {
  await api(`/favorites/${eventoId}`, { method: 'DELETE' });
}
