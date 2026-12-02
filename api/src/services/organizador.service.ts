import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import type { EventoOrganizadorInput } from '../validators/organizador.validator';
import { formatearEvento, incluirEvento } from './evento.service';
import { verificarLimite } from './membresia.service';

async function miEvento(organizadorId: number, id: number) {
  const evento = await prisma.evento.findUnique({ where: { id }, include: incluirEvento });
  if (!evento) {
    throw new HttpError(404, 'No encontramos ese evento');
  }
  if (evento.organizadorId !== organizadorId) {
    throw new HttpError(403, 'Solo puedes gestionar tus propios eventos');
  }
  return evento;
}

// Si ya existe un lugar con los mismos datos se reutiliza; así no se cambia el lugar de otros eventos
async function buscarOCrearLugar(datos: EventoOrganizadorInput) {
  const lugar = {
    nombre: datos.lugar,
    direccion: datos.direccion,
    distrito: datos.distrito,
    latitud: datos.latitud,
    longitud: datos.longitud,
  };
  const existente = await prisma.lugar.findFirst({ where: lugar });
  return existente ?? prisma.lugar.create({ data: lugar });
}

async function datosDelEvento(datos: EventoOrganizadorInput) {
  const categoria = await prisma.categoria.findUnique({ where: { id: datos.categoriaId } });
  if (!categoria) {
    throw new HttpError(400, 'La categoría elegida no existe');
  }
  const lugar = await buscarOCrearLugar(datos);
  return {
    titulo: datos.titulo,
    descripcion: datos.descripcion,
    categoriaId: datos.categoriaId,
    lugarId: lugar.id,
    fechaInicio: datos.fechaInicio,
    fechaFin: datos.fechaFin ?? null,
    precioReferencia: datos.precio,
    imagenUrl: datos.imagenUrl ?? null,
    etiquetas: datos.etiquetas,
    latitud: datos.latitud,
    longitud: datos.longitud,
  };
}

function formatear(evento: Awaited<ReturnType<typeof miEvento>>) {
  return { ...formatearEvento(evento), estado: evento.estado, creadoEn: evento.creadoEn };
}

export async function listarMisEventos(organizadorId: number) {
  const eventos = await prisma.evento.findMany({
    where: { organizadorId },
    include: incluirEvento,
    orderBy: [{ fechaInicio: 'desc' }, { id: 'desc' }],
  });
  return eventos.map(formatear);
}

export async function obtenerMiEvento(organizadorId: number, id: number) {
  return formatear(await miEvento(organizadorId, id));
}

export async function crearEvento(organizadorId: number, datos: EventoOrganizadorInput) {
  await verificarLimite(organizadorId, 'ORGANIZADOR');
  const evento = await prisma.evento.create({
    data: { ...(await datosDelEvento(datos)), organizadorId },
    include: incluirEvento,
  });
  return formatear(evento);
}

export async function actualizarEvento(
  organizadorId: number,
  id: number,
  datos: EventoOrganizadorInput,
) {
  await miEvento(organizadorId, id);
  const evento = await prisma.evento.update({
    where: { id },
    data: await datosDelEvento(datos),
    include: incluirEvento,
  });
  return formatear(evento);
}

export async function eliminarEvento(organizadorId: number, id: number) {
  await miEvento(organizadorId, id);
  await prisma.evento.delete({ where: { id } });
}
