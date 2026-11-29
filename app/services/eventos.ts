import { api } from '@/lib/api';
import type { Rango } from '@/lib/fechasBusqueda';
import type { Categoria, EventoDetalle, PaginaEventos, Recomendaciones } from '@/types';

const POR_PAGINA = 10;

export async function listarEventos({
  categoriaId,
  pagina = 1,
}: {
  categoriaId?: number;
  pagina?: number;
}) {
  const parametros = new URLSearchParams({ page: String(pagina), limit: String(POR_PAGINA) });
  if (categoriaId) {
    parametros.set('category', String(categoriaId));
  }
  return api<PaginaEventos>(`/events?${parametros}`);
}

export async function obtenerEvento(id: number) {
  const datos = await api<{ evento: EventoDetalle }>(`/events/${id}`, {
    mensajes: { 404: 'No encontramos ese evento' },
  });
  return datos.evento;
}

export async function listarCategorias() {
  const datos = await api<{ categorias: Categoria[] }>('/categories');
  return datos.categorias;
}

export type FiltrosBusqueda = {
  texto?: string;
  categoriaId?: number;
  distrito?: string;
  rango?: Rango;
};

// Se piden hasta 50 de una vez para que la lista y el mapa muestren los mismos eventos
export async function buscarEventos({ texto, categoriaId, distrito, rango }: FiltrosBusqueda) {
  const parametros = new URLSearchParams({ page: '1', limit: '50' });
  if (texto) parametros.set('q', texto);
  if (categoriaId) parametros.set('category', String(categoriaId));
  if (distrito) parametros.set('district', distrito);
  if (rango) {
    parametros.set('from', rango.desde);
    parametros.set('to', rango.hasta);
  }
  return api<PaginaEventos>(`/events?${parametros}`);
}

export async function listarDistritos() {
  const datos = await api<{ distritos: string[] }>('/districts');
  return datos.distritos;
}

export async function obtenerRecomendaciones() {
  return api<Recomendaciones>('/recommendations');
}
