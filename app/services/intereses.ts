import { api } from '@/lib/api';
import type { Categoria, Usuario } from '@/types';

// Los intereses son las categorías de la API
export async function listarIntereses() {
  const datos = await api<{ categorias: Categoria[] }>('/categories');
  return datos.categorias;
}

export async function guardarIntereses(categoriaIds: number[]) {
  const datos = await api<{ usuario: Usuario }>('/me/interests', {
    method: 'PUT',
    body: { categoriaIds },
    mensajes: { 400: 'Alguno de los intereses ya no existe. Recarga e inténtalo de nuevo' },
  });
  return datos.usuario;
}
