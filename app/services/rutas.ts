import { api } from '@/lib/api';
import type {
  PaginaRutas,
  ResultadoPlanRuta,
  RutaDetalle,
  RutaResumen,
  RutaSugerida,
} from '@/types';

export async function listarPopulares(pagina = 1) {
  return api<PaginaRutas>(`/routes/popular?page=${pagina}&limit=50`);
}

export async function listarSugeridas(latitud: number, longitud: number) {
  const datos = await api<{ rutas: RutaSugerida[] }>(
    `/routes/suggested?lat=${latitud}&lng=${longitud}`,
  );
  return datos.rutas;
}

export async function obtenerRuta(id: number) {
  const datos = await api<{ ruta: RutaDetalle }>(`/routes/${id}`, {
    mensajes: { 404: 'No encontramos esa ruta' },
  });
  return datos.ruta;
}

export async function listarGuardadas() {
  const datos = await api<{ rutas: (RutaResumen & { guardadaEn: string })[] }>('/me/routes');
  return datos.rutas;
}

export async function guardarRuta(id: number) {
  await api(`/routes/${id}/save`, {
    method: 'POST',
    mensajes: { 404: 'Esta ruta ya no está disponible' },
  });
}

export async function quitarRuta(id: number) {
  await api(`/routes/${id}/save`, { method: 'DELETE' });
}

export async function agregarRutaAlPlan(id: number) {
  return api<ResultadoPlanRuta>(`/routes/${id}/plan`, {
    method: 'POST',
    mensajes: { 404: 'Esta ruta ya no está disponible' },
  });
}

// Saca del plan los eventos de la ruta (menos los que son de otra ruta que sigue en el plan)
export async function quitarRutaDelPlan(id: number) {
  return api<{ rutaId: number; quitados: number }>(`/routes/${id}/plan`, { method: 'DELETE' });
}

// Las rutas sugeridas no se guardan en la API: se recuerdan aquí mientras la app está abierta,
// para que el detalle se arme con los mismos datos que llegaron en la lista
let ultimasSugeridas: RutaSugerida[] = [];

export function recordarSugeridas(rutas: RutaSugerida[]) {
  ultimasSugeridas = rutas;
}

export function obtenerSugerida(indice: number): RutaSugerida | undefined {
  return ultimasSugeridas[indice];
}
