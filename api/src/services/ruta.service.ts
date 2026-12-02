import { prisma } from '../lib/prisma';
import type { Rol } from '../generated/prisma/client';
import { verificarLimite } from './membresia.service';
import type { DatosRuta } from '../validators/organizador.validator';
import { HttpError } from '../lib/http-error';
import { distanciaKm, redondear, type Punto } from '../lib/distancia';
import { contarDias, diaLima, MAXIMO_DIAS_RUTA, tipoDeRuta } from '../lib/dias';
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
    organizador: { select: { id: true, nombre: true } },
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

function tipoDe(ruta: RutaConDatos) {
  return tipoDeRuta(ruta.eventos.map(({ evento }) => evento.fechaInicio));
}

function resumirRuta(ruta: RutaConDatos, guardadas?: Set<number>) {
  const fechas = ruta.eventos.map(({ evento }) => evento.fechaInicio);
  return {
    id: ruta.id,
    nombre: ruta.nombre,
    descripcion: ruta.descripcion,
    tipo: tipoDeRuta(fechas),
    dias: contarDias(fechas),
    totalEventos: ruta.eventos.length,
    guardadas: ruta._count.guardadas,
    // null si la armó RunaGo; si no, el organizador que la creó
    organizador: ruta.organizador ?? null,
    ...(guardadas && { esGuardada: guardadas.has(ruta.id) }),
    eventos: ruta.eventos.map(({ evento }) => ({
      id: evento.id,
      titulo: evento.titulo,
      categoria: evento.categoria,
      fechaInicio: evento.fechaInicio,
      distrito: evento.lugar.distrito,
      imagenUrl: evento.imagenUrl,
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
    // Una ruta que ya no entra en una semana no se muestra
    .filter((ruta) => ruta.eventos.length > 0 && tipoDe(ruta) !== 'FUERA_DE_RANGO')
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
  if (tipoDe(ruta) === 'FUERA_DE_RANGO') {
    throw new HttpError(409, `Esta ruta ya no entra en ${MAXIMO_DIAS_RUTA} días`);
  }
  return ruta;
}

export async function obtenerRuta(id: number, usuarioId?: number) {
  const [ruta, guardadas, favoritos, enPlan] = await Promise.all([
    buscarRuta(id),
    idsRutasGuardadas(usuarioId),
    idsFavoritos(usuarioId),
    usuarioId
      ? prisma.rutaEnPlan.findUnique({ where: { usuarioId_rutaId: { usuarioId, rutaId: id } } })
      : null,
  ]);
  const eventos = ruta.eventos.map(({ evento }) => formatearEvento(evento, favoritos));
  const tramos = calcularTramos(eventos);

  return {
    ...resumirRuta(ruta, guardadas),
    ...(usuarioId && { enPlan: Boolean(enPlan) }),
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
  const todas = await prisma.rutaGuardada.findMany({
    where: { usuarioId, ruta: { activa: true } },
    include: { ruta: { include: incluirRuta() } },
    orderBy: { creadaEn: 'desc' },
  });
  const guardadas = todas.filter((guardada) => tipoDe(guardada.ruta) !== 'FUERA_DE_RANGO');
  const ids = new Set(guardadas.map((guardada) => guardada.rutaId));
  return guardadas.map((guardada) => ({
    ...resumirRuta(guardada.ruta, ids),
    guardadaEn: guardada.creadaEn,
  }));
}

// Agrega todos los eventos de la ruta al plan (y a favoritos), sin duplicar los que ya estaban.
// vecesAgregada solo sube si entró al menos un evento nuevo
export async function agregarRutaAlPlan(usuarioId: number, rutaId: number, rol: Rol) {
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

  const registrar = prisma.rutaEnPlan.upsert({
    where: { usuarioId_rutaId: { usuarioId, rutaId } },
    update: {},
    create: { usuarioId, rutaId },
  });

  if (nuevos.length === 0) {
    await registrar;
    return { rutaId, agregados: [], yaEstaban: [...yaEstaban] };
  }
  await verificarLimite(usuarioId, rol, nuevos.length);

  await prisma.$transaction([
    ...nuevos.map((eventoId) =>
      prisma.favorito.upsert({
        where: { usuarioId_eventoId: { usuarioId, eventoId } },
        update: { enPlan: true },
        create: { usuarioId, eventoId, enPlan: true },
      }),
    ),
    prisma.ruta.update({ where: { id: rutaId }, data: { vecesAgregada: { increment: 1 } } }),
    registrar,
  ]);

  return { rutaId, agregados: nuevos, yaEstaban: [...yaEstaban] };
}

// Deshace "Agregar a mi plan": saca del plan los eventos de la ruta, menos los que también
// son de otra ruta que sigue en el plan (siguen en favoritos)
export async function quitarRutaDelPlan(usuarioId: number, rutaId: number) {
  const [deLaRuta, otras] = await Promise.all([
    prisma.rutaEvento.findMany({ where: { rutaId }, select: { eventoId: true } }),
    prisma.rutaEvento.findMany({
      where: { rutaId: { not: rutaId }, ruta: { enPlanes: { some: { usuarioId } } } },
      select: { eventoId: true },
    }),
  ]);
  const deOtras = new Set(otras.map((r) => r.eventoId));
  const eventoIds = deLaRuta.map((r) => r.eventoId).filter((id) => !deOtras.has(id));

  const [quitados] = await prisma.$transaction([
    prisma.favorito.updateMany({
      where: { usuarioId, eventoId: { in: eventoIds }, enPlan: true },
      data: { enPlan: false },
    }),
    prisma.rutaEnPlan.deleteMany({ where: { usuarioId, rutaId } }),
  ]);
  return { rutaId, quitados: quitados.count };
}

// Rutas que el usuario agregó a su plan y que todavía tienen algún evento en él
export async function listarRutasEnPlan(usuarioId: number, idsEnPlan: Set<number>) {
  const enPlan = await prisma.rutaEnPlan.findMany({
    where: { usuarioId, ruta: { activa: true } },
    include: { ruta: { include: incluirRuta() } },
    orderBy: { agregadaEn: 'desc' },
  });
  return enPlan
    .map(({ ruta }) => resumirRuta(ruta))
    .filter((ruta) => ruta.eventos.some((evento) => idsEnPlan.has(evento.id)));
}

// ---------- Rutas sugeridas (se calculan al momento, no se guardan) ----------

type Candidato = {
  evento: EventoConDatos;
  distancia: number;
  puntaje: number;
  temas: string[];
};

const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

// Una salida se hace en orden de fecha y hora; si dos eventos empiezan a la vez, va primero
// el más cercano al usuario
export function ordenarParaSalir<T extends { distancia: number; evento: { fechaInicio: Date } }>(
  items: T[],
) {
  return [...items].sort(
    (a, b) =>
      a.evento.fechaInicio.getTime() - b.evento.fechaInicio.getTime() || a.distancia - b.distancia,
  );
}

function momentoDelDia(fecha: Date) {
  const horaLima = (fecha.getUTCHours() + 24 - 5) % 24;
  if (horaLima < 12) return 'Mañana';
  if (horaLima < 19) return 'Tarde';
  return 'Noche';
}

function nombreDelDia(fecha: Date) {
  return DIAS_SEMANA[new Date(Date.parse(diaLima(fecha))).getUTCDay()];
}

function unirConY(palabras: string[]) {
  return palabras.length > 1
    ? `${palabras.slice(0, -1).join(', ')} y ${palabras[palabras.length - 1]}`
    : palabras[0];
}

// De un día: "Tarde de jazz en Barranco", "Tu plan de rock e indie" o "Plan del sábado cerca de ti".
// De semana: "Tu semana de rock e indie" o "Tu semana cerca de ti"
function nombreSugerido(eventos: EventoConDatos[], usados: Set<string>, temas: string[]) {
  const unDia = tipoDeRuta(eventos.map((evento) => evento.fechaInicio)) === 'UN_DIA';
  const categorias = new Set(eventos.map((evento) => evento.categoria.nombre));
  const primero = eventos[0];

  const opciones: string[] = [];
  if (unDia && categorias.size === 1) {
    opciones.push(
      `${momentoDelDia(primero.fechaInicio)} de ${primero.categoria.nombre.toLowerCase()} en ${primero.lugar.distrito}`,
    );
  }
  if (temas.length > 0) {
    opciones.push(`Tu ${unDia ? 'plan' : 'semana'} de ${unirConY(temas)}`);
  }
  opciones.push(
    unDia ? `Plan del ${nombreDelDia(primero.fechaInicio)} cerca de ti` : 'Tu semana cerca de ti',
    'Más planes cerca de ti',
    'Otro plan cerca de ti',
  );

  const nombre = opciones.find((opcion) => !usados.has(opcion)) ?? opciones[opciones.length - 1];
  usados.add(nombre);
  return nombre;
}

export async function sugerirRutas(ubicacion: Punto, usuarioId?: number) {
  const gradosLat = RADIO_SUGERIDAS_KM / 111;
  const gradosLng = RADIO_SUGERIDAS_KM / (111 * Math.cos((ubicacion.latitud * Math.PI) / 180));
  // Solo eventos de los próximos 7 días, para que cada ruta se pueda hacer en una semana
  const limite = new Date(Date.now() + MAXIMO_DIAS_RUTA * 24 * 60 * 60 * 1000);

  const [eventos, intereses, favoritos] = await Promise.all([
    prisma.evento.findMany({
      where: {
        AND: [
          eventosProximos(),
          { fechaInicio: { lte: limite } },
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
        temas: resultado.coincidencias,
      };
    })
    .filter((candidato) => candidato.distancia <= RADIO_SUGERIDAS_KM);

  const grupos: { candidatos: Candidato[]; porIntereses: boolean }[] = [];

  // 1. Con sesión: los que coinciden con tus intereses, mejor puntuados por el recomendador
  const coinciden = cercanos
    .filter((candidato) => candidato.temas.length > 0)
    .sort((a, b) => b.puntaje - a.puntaje)
    .slice(0, MAXIMO_EVENTOS_POR_RUTA);
  if (coinciden.length > 0) {
    grupos.push({ candidatos: coinciden, porIntereses: true });
  }

  // 2. Rutas de un día: los días con 2 o más eventos cerca, primero los que tienen más
  const usados = new Set(coinciden.map((candidato) => candidato.evento.id));
  const porDia = new Map<string, Candidato[]>();
  for (const candidato of cercanos) {
    if (usados.has(candidato.evento.id)) continue;
    const dia = diaLima(candidato.evento.fechaInicio);
    porDia.set(dia, [...(porDia.get(dia) ?? []), candidato]);
  }
  const dias = [...porDia.entries()]
    .filter(([, candidatos]) => candidatos.length >= 2)
    .sort(([diaA, a], [diaB, b]) => b.length - a.length || diaA.localeCompare(diaB));
  for (const [, candidatos] of dias) {
    const masCercanos = [...candidatos]
      .sort((a, b) => a.distancia - b.distancia || a.evento.id - b.evento.id)
      .slice(0, MAXIMO_EVENTOS_POR_RUTA);
    grupos.push({ candidatos: masCercanos, porIntereses: false });
    masCercanos.forEach((candidato) => usados.add(candidato.evento.id));
  }

  // 3. Con lo que sobra, una ruta de la semana con los más cercanos
  const resto = cercanos
    .filter((candidato) => !usados.has(candidato.evento.id))
    .sort((a, b) => a.distancia - b.distancia || a.evento.id - b.evento.id)
    .slice(0, MAXIMO_EVENTOS_POR_RUTA);
  if (resto.length > 0) {
    grupos.push({ candidatos: resto, porIntereses: false });
  }

  const nombres = new Set<string>();
  return grupos.slice(0, MAXIMO_RUTAS_SUGERIDAS).map((grupo) => {
    const ordenados = ordenarParaSalir(grupo.candidatos);
    const temas = [...new Set(ordenados.flatMap((c) => c.temas))];
    const eventosRuta = ordenados.map((c) => ({
      ...formatearEvento(c.evento, favoritos),
      distanciaKm: redondear(c.distancia),
    }));
    const fechas = eventosRuta.map((evento) => evento.fechaInicio);
    const tramos = calcularTramos(eventosRuta);
    return {
      nombre: nombreSugerido(
        ordenados.map((c) => c.evento),
        nombres,
        grupo.porIntereses ? temas : [],
      ),
      motivo: grupo.porIntereses ? `Coincide con: ${temas.join(', ')}` : 'Cerca de ti',
      tipo: tipoDeRuta(fechas),
      dias: contarDias(fechas),
      totalEventos: eventosRuta.length,
      eventos: eventosRuta,
      tramos,
      minutosTotales: tramos.reduce((suma, tramo) => suma + tramo.minutos, 0),
    };
  });
}

// ---------- Rutas de los organizadores (para impulsar sus eventos) ----------

export async function listarMisRutas(organizadorId: number) {
  const rutas = await prisma.ruta.findMany({
    where: { organizadorId },
    include: incluirRuta(),
    orderBy: { creadaEn: 'desc' },
  });
  return rutas.map((ruta) => ({
    ...resumirRuta(ruta),
    vecesAgregada: ruta.vecesAgregada,
    // Se ve en la app mientras tenga eventos próximos que entren en una semana
    visible: ruta.eventos.length > 0 && tipoDe(ruta) !== 'FUERA_DE_RANGO',
  }));
}

async function buscarMiRuta(organizadorId: number, id: number) {
  const ruta = await prisma.ruta.findFirst({
    where: { id, organizadorId },
    include: {
      eventos: {
        orderBy: { orden: 'asc' },
        select: { evento: { select: { id: true, titulo: true, fechaInicio: true } } },
      },
    },
  });
  if (!ruta) throw new HttpError(404, 'No encontramos esa ruta');
  return ruta;
}

export async function obtenerMiRuta(organizadorId: number, id: number) {
  const ruta = await buscarMiRuta(organizadorId, id);
  return {
    id: ruta.id,
    nombre: ruta.nombre,
    descripcion: ruta.descripcion,
    eventos: ruta.eventos.map(({ evento }) => evento),
  };
}

// Revisa que los eventos sean del organizador, estén publicados, no hayan pasado y entren en
// una semana. "permitidos" son los que ya estaban en la ruta (las del seed pueden tener otros).
// Devuelve los ids en orden de fecha: así se recorre la ruta
async function revisarEventos(
  organizadorId: number,
  eventoIds: number[],
  permitidos: number[] = [],
) {
  const eventos = await prisma.evento.findMany({
    where: { AND: [{ id: { in: eventoIds } }, eventosProximos()] },
    select: { id: true, organizadorId: true, fechaInicio: true },
    orderBy: { fechaInicio: 'asc' },
  });
  if (eventos.length !== eventoIds.length) {
    throw new HttpError(400, 'Elige eventos publicados que todavía no hayan pasado');
  }
  if (eventos.some((e) => e.organizadorId !== organizadorId && !permitidos.includes(e.id))) {
    throw new HttpError(403, 'Solo puedes armar rutas con tus propios eventos');
  }
  if (tipoDeRuta(eventos.map((e) => e.fechaInicio)) === 'FUERA_DE_RANGO') {
    throw new HttpError(
      400,
      `Los eventos de la ruta deben caer en ${MAXIMO_DIAS_RUTA} días o menos`,
    );
  }
  return eventos.map((e) => e.id);
}

async function revisarNombre(nombre: string, id?: number) {
  const otra = await prisma.ruta.findFirst({
    where: { nombre: { equals: nombre, mode: 'insensitive' }, ...(id && { NOT: { id } }) },
    select: { id: true },
  });
  if (otra) throw new HttpError(409, 'Ya existe una ruta con ese nombre');
}

async function resumenDeRuta(id: number) {
  const ruta = await prisma.ruta.findUniqueOrThrow({ where: { id }, include: incluirRuta() });
  return resumirRuta(ruta);
}

export async function crearMiRuta(organizadorId: number, datos: DatosRuta) {
  await revisarNombre(datos.nombre);
  const ids = await revisarEventos(organizadorId, datos.eventoIds);
  const ruta = await prisma.ruta.create({
    data: {
      nombre: datos.nombre,
      descripcion: datos.descripcion,
      organizadorId,
      eventos: { create: ids.map((eventoId, i) => ({ eventoId, orden: i + 1 })) },
    },
  });
  return resumenDeRuta(ruta.id);
}

export async function actualizarMiRuta(organizadorId: number, id: number, datos: DatosRuta) {
  const actual = await buscarMiRuta(organizadorId, id);
  await revisarNombre(datos.nombre, id);
  const ids = await revisarEventos(
    organizadorId,
    datos.eventoIds,
    actual.eventos.map(({ evento }) => evento.id),
  );
  await prisma.$transaction([
    prisma.rutaEvento.deleteMany({ where: { rutaId: id } }),
    prisma.ruta.update({
      where: { id },
      data: {
        nombre: datos.nombre,
        descripcion: datos.descripcion,
        eventos: { create: ids.map((eventoId, i) => ({ eventoId, orden: i + 1 })) },
      },
    }),
  ]);
  return resumenDeRuta(id);
}

export async function eliminarMiRuta(organizadorId: number, id: number) {
  const { count } = await prisma.ruta.deleteMany({ where: { id, organizadorId } });
  if (count === 0) throw new HttpError(404, 'No encontramos esa ruta');
}
