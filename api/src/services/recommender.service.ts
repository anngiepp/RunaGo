import { prisma } from '../lib/prisma';
import { distanciaKm, redondear, type Punto } from '../lib/distancia';
import { eventosProximos, formatearEvento, idsFavoritos, incluirEvento } from './evento.service';
import type { EventoConDatos } from './evento.service';

// Pesos del recomendador por contenido
export const PUNTOS_POR_INTERES = 3;
export const PUNTOS_MAX_CERCANIA = 3; // a 0 km; baja hasta 0 a los 20 km
export const KM_SIN_PUNTOS = 20;
export const PUNTOS_MAX_FECHA = 2; // hoy; baja hasta 0 a los 30 días
export const DIAS_SIN_PUNTOS = 30;
export const CANTIDAD = 10;

const DIA_MS = 24 * 60 * 60 * 1000;

// "Electrónica" y "electronica" cuentan como lo mismo
export function normalizar(texto: string) {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').trim().toLowerCase();
}

export function puntuarEvento(
  evento: EventoConDatos,
  intereses: string[],
  ubicacion?: Punto,
  ahora = new Date(),
) {
  const temasDelEvento = new Set([evento.categoria.nombre, ...evento.etiquetas].map(normalizar));
  const coincidencias = intereses.filter((interes) => temasDelEvento.has(normalizar(interes)));

  const distancia = ubicacion ? distanciaKm(ubicacion, evento) : undefined;
  const puntosCercania =
    distancia === undefined
      ? 0
      : Math.max(0, PUNTOS_MAX_CERCANIA * (1 - distancia / KM_SIN_PUNTOS));

  const dias = Math.max(0, (evento.fechaInicio.getTime() - ahora.getTime()) / DIA_MS);
  const puntosFecha = Math.max(0, PUNTOS_MAX_FECHA * (1 - dias / DIAS_SIN_PUNTOS));

  let motivo = 'Es pronto';
  if (coincidencias.length > 0) {
    motivo = `Coincide con: ${coincidencias.map((interes) => interes.toLowerCase()).join(', ')}`;
  } else if (distancia !== undefined && distancia < 2) {
    motivo = 'Está cerca de ti';
  }

  return {
    puntaje: redondear(coincidencias.length * PUNTOS_POR_INTERES + puntosCercania + puntosFecha),
    motivo,
    coincidencias: coincidencias.map((interes) => interes.toLowerCase()),
    distanciaKm: distancia === undefined ? undefined : redondear(distancia),
  };
}

// Más guardados primero; si empatan, el más pronto
function porPopularidad(eventos: EventoConFavoritos[]) {
  return [...eventos].sort(
    (a, b) =>
      (b._count?.favoritos ?? 0) - (a._count?.favoritos ?? 0) ||
      a.fechaInicio.getTime() - b.fechaInicio.getTime(),
  );
}

type EventoConFavoritos = EventoConDatos & { _count?: { favoritos: number } };

export async function recomendar(usuarioId: number, ubicacion?: Punto) {
  const [intereses, eventos, favoritos] = await Promise.all([
    prisma.interesUsuario.findMany({
      where: { usuarioId },
      select: { categoria: { select: { nombre: true } } },
    }),
    prisma.evento.findMany({
      where: eventosProximos(),
      include: { ...incluirEvento, _count: { select: { favoritos: true } } },
    }),
    idsFavoritos(usuarioId),
  ]);

  const nombresIntereses = intereses.map((interes) => interes.categoria.nombre);
  const puntuados = eventos.map((evento) => ({
    evento,
    ...puntuarEvento(evento, nombresIntereses, ubicacion),
  }));

  // Sin intereses o sin ninguna coincidencia: se muestran los populares
  if (!puntuados.some((item) => item.coincidencias.length > 0)) {
    return {
      fuente: 'populares' as const,
      eventos: porPopularidad(eventos)
        .slice(0, CANTIDAD)
        .map((evento) => ({
          ...formatearEvento(evento, favoritos),
          motivo: 'Popular en RunaGo',
          coincidencias: [],
        })),
    };
  }

  return {
    fuente: 'intereses' as const,
    eventos: puntuados
      .sort(
        (a, b) =>
          b.puntaje - a.puntaje || a.evento.fechaInicio.getTime() - b.evento.fechaInicio.getTime(),
      )
      .slice(0, CANTIDAD)
      .map(({ evento, ...puntos }) => ({ ...formatearEvento(evento, favoritos), ...puntos })),
  };
}
