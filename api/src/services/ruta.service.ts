import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { distanciaKm, redondear, type Punto } from '../lib/distancia';
import type { Prisma } from '../generated/prisma/client';
import {
  eventosProximos,
  formatearEvento,
  idsFavoritos,
  incluirEvento,
  type EventoConDatos,
} from './evento.service';
import { calcularTramos } from './favorito.service';
import { normalizar, puntuarEvento } from './recommender.service';

export const RADIO_SUGERIDAS_KM = 5;
export const MAXIMO_RUTAS_SUGERIDAS = 3;
export const MAXIMO_EVENTOS_POR_RUTA = 4;

// Solo se muestran los eventos de la ruta que todavía no terminan, en su orden
function incluirRuta() {
  return {
    eventos: {
      where: { evento: eventosProximos() },
      orderBy: { orden: 'asc' as const },
      include: { evento: { include: incluirEvento } },
    },
    _count: { select: { guardadas: true } },
  } satisfies Prisma.RutaInclude;
}

type RutaConDatos = Prisma.RutaGetPayload<{ include: ReturnType<typeof incluirRuta> }>;

async function nombresIntereses(usuarioId?: number) {
  if (!usuarioId) return [];
  const intereses = await prisma.interesUsuario.findMany({
    where: { usuarioId },
    select: { categoria: { select: { nombre: true } } },
  });
  return intereses.map((interes) => interes.categoria.nombre);
}

async function idsRutasGuardadas(usuarioId?: number) {
  if (!usuarioId) return undefined;
  const guardadas = await prisma.rutaGuardada.findMany({
    where: { usuarioId },
    select: { rutaId: true },
  });
  return new Set(guardadas.map((guardada) => guardada.rutaId));
}

// Cuántos eventos de la ruta tocan algún interés del usuario (por categoría o etiqueta)
function coincidenciasConIntereses(ruta: RutaConDatos, intereses: string[]) {
  const buscados = new Set(intereses.map(normalizar));
  return ruta.eventos.filter(({ evento }) =>
    [evento.categoria.nombre, ...evento.etiquetas].some((tema) => buscados.has(normalizar(tema))),
  ).length;
}

function resumirRuta(ruta: RutaConDatos, guardadas?: Set<number>) {
  return {
    id: ruta.id,
    nombre: ruta.nombre,
    descripcion: ruta.descripcion,
    totalEventos: ruta.eventos.length,
    guardadas: ruta._count.guardadas,
    ...(guardadas && { esGuardada: guardadas.has(ruta.id) }),
    eventos: ruta.eventos.map(({ evento }) => ({
      id: evento.id,
      titulo: evento.titulo,
      categoria: evento.categoria,
      fechaInicio: evento.fechaInicio,
      distrito: evento.lugar.distrito,
    })),
  };
}

export async function listarPopulares(
  { page, limit }: { page: number; limit: number },
  usuarioId?: number,
) {
  const [rutas, intereses, guardadas] = await Promise.all([
    prisma.ruta.findMany({ where: { activa: true }, include: incluirRuta() }),
    nombresIntereses(usuarioId),
    idsRutasGuardadas(usuarioId),
  ]);

  // Popularidad = guardadas × 2 + veces agregada al plan + coincidencias con tus intereses
  const ordenadas = rutas
    .filter((ruta) => ruta.eventos.length > 0)
    .map((ruta) => ({
      ruta,
      popularidad:
        ruta._count.guardadas * 2 + ruta.vecesAgregada + coincidenciasConIntereses(ruta, intereses),
    }))
    .sort((a, b) => b.popularidad - a.popularidad || a.ruta.id - b.ruta.id);

  const total = ordenadas.length;
  const pagina = ordenadas.slice((page - 1) * limit, page * limit);

  return {
    rutas: pagina.map(({ ruta, popularidad }) => ({
      ...resumirRuta(ruta, guardadas),
      popularidad,
    })),
    pagina: page,
    porPagina: limit,
    total,
    totalPaginas: Math.ceil(total / limit),
  };
}

async function buscarRuta(id: number) {
  const ruta = await prisma.ruta.findFirst({
    where: { id, activa: true },
    include: incluirRuta(),
  });
  if (!ruta) {
    throw new HttpError(404, 'No encontramos esa ruta');
  }
  return ruta;
}

export async function obtenerRuta(id: number, usuarioId?: number) {
  const [ruta, guardadas, favoritos] = await Promise.all([
    buscarRuta(id),
    idsRutasGuardadas(usuarioId),
    idsFavoritos(usuarioId),
  ]);
  const eventos = ruta.eventos.map(({ evento }) => formatearEvento(evento, favoritos));
  const tramos = calcularTramos(eventos);

  return {
    ...resumirRuta(ruta, guardadas),
    eventos,
    tramos,
    minutosTotales: tramos.reduce((suma, tramo) => suma + tramo.minutos, 0),
  };
}

export async function guardarRuta(usuarioId: number, rutaId: number) {
  await buscarRuta(rutaId);
  await prisma.rutaGuardada.upsert({
    where: { usuarioId_rutaId: { usuarioId, rutaId } },
    update: {},
    create: { usuarioId, rutaId },
  });
  return { rutaId, esGuardada: true };
}

export async function quitarRuta(usuarioId: number, rutaId: number) {
  await prisma.rutaGuardada.deleteMany({ where: { usuarioId, rutaId } });
  return { rutaId, esGuardada: false };
}

export async function listarGuardadas(usuarioId: number) {
  const guardadas = await prisma.rutaGuardada.findMany({
    where: { usuarioId, ruta: { activa: true } },
    include: { ruta: { include: incluirRuta() } },
    orderBy: { creadaEn: 'desc' },
  });
  const ids = new Set(guardadas.map((guardada) => guardada.rutaId));
  return guardadas.map((guardada) => ({
    ...resumirRuta(guardada.ruta, ids),
    guardadaEn: guardada.creadaEn,
  }));
}

// Agrega todos los eventos de la ruta al plan (y a favoritos), sin duplicar los que ya estaban.
// vecesAgregada solo sube si entró al menos un evento nuevo
export async function agregarRutaAlPlan(usuarioId: number, rutaId: number) {
  const ruta = await buscarRuta(rutaId);
  const eventoIds = ruta.eventos.map(({ evento }) => evento.id);
  if (eventoIds.length === 0) {
    throw new HttpError(409, 'Esta ruta ya no tiene eventos próximos');
  }

  const yaEnPlan = await prisma.favorito.findMany({
    where: { usuarioId, eventoId: { in: eventoIds }, enPlan: true },
    select: { eventoId: true },
  });
  const yaEstaban = new Set(yaEnPlan.map((favorito) => favorito.eventoId));
  const nuevos = eventoIds.filter((id) => !yaEstaban.has(id));

  if (nuevos.length === 0) {
    return { rutaId, agregados: [], yaEstaban: [...yaEstaban] };
  }

  await prisma.$transaction([
    ...nuevos.map((eventoId) =>
      prisma.favorito.upsert({
        where: { usuarioId_eventoId: { usuarioId, eventoId } },
        update: { enPlan: true },
        create: { usuarioId, eventoId, enPlan: true },
      }),
    ),
    prisma.ruta.update({ where: { id: rutaId }, data: { vecesAgregada: { increment: 1 } } }),
  ]);

  return { rutaId, agregados: nuevos, yaEstaban: [...yaEstaban] };
}

// ---------- Rutas sugeridas (se calculan al momento, no se guardan) ----------

type Candidato = {
  evento: EventoConDatos;
  distancia: number;
  puntaje: number;
  tema?: string;
  temas: string[];
};

// Vecino más cercano: desde el usuario, siempre al evento más próximo que falta
export function ordenarPorCercania<T extends { evento: Punto }>(origen: Punto, items: T[]) {
  const pendientes = [...items];
  const orden: T[] = [];
  let actual = origen;
  while (pendientes.length > 0) {
    let mejor = 0;
    for (let i = 1; i < pendientes.length; i++) {
      if (
        distanciaKm(actual, pendientes[i].evento) < distanciaKm(actual, pendientes[mejor].evento)
      ) {
        mejor = i;
      }
    }
    const [siguiente] = pendientes.splice(mejor, 1);
    orden.push(siguiente);
    actual = siguiente.evento;
  }
  return orden;
}

function momentoDelDia(fecha: Date) {
  const horaLima = (fecha.getUTCHours() + 24 - 5) % 24;
  if (horaLima < 12) return 'Mañana';
  if (horaLima < 19) return 'Tarde';
  return 'Noche';
}

function unirConY(palabras: string[]) {
  return palabras.length > 1
    ? `${palabras.slice(0, -1).join(', ')} y ${palabras[palabras.length - 1]}`
    : palabras[0];
}

// "Tarde de jazz en Barranco" si todos comparten categoría; "Tu plan de rock e indie" si viene
// de tus intereses; si no, "Plan cerca de ti"
function nombreSugerido(eventos: EventoConDatos[], usados: Set<string>, temas: string[] = []) {
  const categorias = new Set(eventos.map((evento) => evento.categoria.nombre));
  const distritos = new Set(eventos.map((evento) => evento.lugar.distrito));
  const distrito = eventos[0].lugar.distrito;

  const opciones =
    categorias.size === 1
      ? [
          `${momentoDelDia(eventos[0].fechaInicio)} de ${eventos[0].categoria.nombre.toLowerCase()} en ${distrito}`,
        ]
      : [];
  if (temas.length > 0) opciones.push(`Tu plan de ${unirConY(temas)}`);
  opciones.push('Plan cerca de ti');
  if (distritos.size === 1) opciones.push(`Plan en ${distrito}`);
  opciones.push('Más planes cerca de ti', 'Otro plan cerca de ti');

  const nombre = opciones.find((opcion) => !usados.has(opcion)) ?? opciones[opciones.length - 1];
  usados.add(nombre);
  return nombre;
}

export async function sugerirRutas(ubicacion: Punto, usuarioId?: number) {
  const gradosLat = RADIO_SUGERIDAS_KM / 111;
  const gradosLng = RADIO_SUGERIDAS_KM / (111 * Math.cos((ubicacion.latitud * Math.PI) / 180));

  const [eventos, intereses, favoritos] = await Promise.all([
    prisma.evento.findMany({
      where: {
        AND: [
          eventosProximos(),
          { latitud: { gte: ubicacion.latitud - gradosLat, lte: ubicacion.latitud + gradosLat } },
          {
            longitud: { gte: ubicacion.longitud - gradosLng, lte: ubicacion.longitud + gradosLng },
          },
        ],
      },
      include: incluirEvento,
    }),
    nombresIntereses(usuarioId),
    idsFavoritos(usuarioId),
  ]);

  const cercanos: Candidato[] = eventos
    .map((evento) => {
      const resultado = puntuarEvento(evento, intereses, ubicacion);
      return {
        evento,
        distancia: distanciaKm(ubicacion, evento),
        puntaje: resultado.puntaje,
        tema: resultado.coincidencias[0],
        temas: resultado.coincidencias,
      };
    })
    .filter((candidato) => candidato.distancia <= RADIO_SUGERIDAS_KM);

  // Primera ruta: los que coinciden con tus intereses, mejor puntuados por el recomendador.
  // Las demás: los más cercanos que sobren, de a 4
  const grupos: { candidatos: Candidato[]; porIntereses: boolean }[] = [];
  const coinciden = cercanos
    .filter((candidato) => candidato.tema)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, MAXIMO_EVENTOS_POR_RUTA);
  if (coinciden.length > 0) {
    grupos.push({ candidatos: coinciden, porIntereses: true });
  }
  const usados = new Set(coinciden.map((candidato) => candidato.evento.id));
  const resto = cercanos
    .filter((candidato) => !usados.has(candidato.evento.id))
    .sort((a, b) => a.distancia - b.distancia || a.evento.id - b.evento.id);
  for (let i = 0; i < resto.length; i += MAXIMO_EVENTOS_POR_RUTA) {
    grupos.push({ candidatos: resto.slice(i, i + MAXIMO_EVENTOS_POR_RUTA), porIntereses: false });
  }

  const nombres = new Set<string>();
  return grupos.slice(0, MAXIMO_RUTAS_SUGERIDAS).map((grupo) => {
    const ordenados = ordenarPorCercania(ubicacion, grupo.candidatos);
    const temas = [...new Set(ordenados.flatMap((c) => c.temas))];
    const eventosRuta = ordenados.map((c) => ({
      ...formatearEvento(c.evento, favoritos),
      distanciaKm: redondear(c.distancia),
    }));
    const tramos = calcularTramos(eventosRuta);
    return {
      nombre: nombreSugerido(
        ordenados.map((c) => c.evento),
        nombres,
        grupo.porIntereses ? temas : [],
      ),
      motivo: grupo.porIntereses ? `Coincide con: ${temas.join(', ')}` : 'Cerca de ti',
      totalEventos: eventosRuta.length,
      eventos: eventosRuta,
      tramos,
      minutosTotales: tramos.reduce((suma, tramo) => suma + tramo.minutos, 0),
    };
  });
}
