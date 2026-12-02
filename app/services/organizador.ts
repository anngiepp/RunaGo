import { api } from '@/lib/api';
import type {
  DatosEvento,
  DatosRuta,
  EventoOrganizador,
  MiRuta,
  MiRutaEditable,
  SugerenciaRuta,
} from '@/types';

const noEncontrado = { 404: 'No encontramos ese evento' };

export async function listarMisEventos() {
  const datos = await api<{ eventos: EventoOrganizador[] }>('/organizer/events');
  return datos.eventos;
}

export async function obtenerMiEvento(id: number) {
  const datos = await api<{ evento: EventoOrganizador }>(`/organizer/events/${id}`, {
    mensajes: noEncontrado,
  });
  return datos.evento;
}

export async function crearEvento(evento: DatosEvento) {
  const datos = await api<{ evento: EventoOrganizador }>('/organizer/events', {
    method: 'POST',
    body: evento,
  });
  return datos.evento;
}

export async function actualizarEvento(id: number, evento: DatosEvento) {
  const datos = await api<{ evento: EventoOrganizador }>(`/organizer/events/${id}`, {
    method: 'PUT',
    body: evento,
    mensajes: noEncontrado,
  });
  return datos.evento;
}

export async function eliminarEvento(id: number) {
  await api(`/organizer/events/${id}`, { method: 'DELETE', mensajes: noEncontrado });
}

// Sube una foto elegida del dispositivo y devuelve su URL pública
export async function subirFoto(uri: string, tipo: string) {
  const contenido = await (await fetch(uri)).blob();
  const datos = await api<{ url: string }>('/organizer/photos', {
    method: 'POST',
    archivo: { contenido, tipo },
  });
  return datos.url;
}

// Rutas del organizador: recorridos con sus eventos para impulsarlos
export async function listarMisRutas() {
  const datos = await api<{ rutas: MiRuta[] }>('/organizer/routes');
  return datos.rutas;
}

export async function obtenerMiRuta(id: number) {
  const datos = await api<{ ruta: MiRutaEditable }>(`/organizer/routes/${id}`, {
    mensajes: { 404: 'No encontramos esa ruta' },
  });
  return datos.ruta;
}

export async function crearRuta(ruta: DatosRuta) {
  await api('/organizer/routes', { method: 'POST', body: ruta });
}

export async function actualizarRuta(id: number, ruta: DatosRuta) {
  await api(`/organizer/routes/${id}`, {
    method: 'PUT',
    body: ruta,
    mensajes: { 404: 'No encontramos esa ruta' },
  });
}

export async function eliminarRuta(id: number) {
  await api(`/organizer/routes/${id}`, {
    method: 'DELETE',
    mensajes: { 404: 'No encontramos esa ruta' },
  });
}

export async function sugerirRutas() {
  const datos = await api<{ sugerencias: SugerenciaRuta[] }>('/organizer/routes/suggestions');
  return datos.sugerencias;
}
