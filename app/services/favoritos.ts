import { api } from '@/lib/api';
import type { EventoFavorito, Plan } from '@/types';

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

// Agregar al plan también guarda el evento en favoritos
export async function cambiarPlan(eventoId: number, enPlan: boolean) {
  await api(`/favorites/${eventoId}/plan`, {
    method: 'PUT',
    body: { enPlan },
    mensajes: { 404: 'Este evento ya no está disponible' },
  });
}

export async function obtenerPlan() {
  return api<Plan>('/plan');
}
