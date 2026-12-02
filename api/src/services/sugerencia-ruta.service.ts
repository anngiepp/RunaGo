import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { contarDias, diaLima, MAXIMO_DIAS_RUTA } from '../lib/dias';
import { eventosProximos } from './evento.service';
import { tienePlanPagado } from './membresia.service';

// Asistente para organizadores: junta sus eventos que tienen más en común y propone
// nombre y descripción. Es un algoritmo propio (sin IA externa), como el recomendador
export const MAXIMO_SUGERENCIAS = 3;
const MAXIMO_EVENTOS = 4;
const AFINIDAD_MINIMA = 3;
const DIA_MS = 24 * 60 * 60 * 1000;
const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;

type EventoSugerible = {
  id: number;
  titulo: string;
  fechaInicio: Date;
  etiquetas: string[];
  categoria: { nombre: string };
  lugar: { distrito: string };
};

// Cuánto se parecen dos eventos: misma categoría, hashtags en común, mismo distrito y mismo día
export function afinidad(a: EventoSugerible, b: EventoSugerible) {
  let puntos = 0;
  if (a.categoria.nombre === b.categoria.nombre) puntos += 3;
  puntos += a.etiquetas.filter((t) => b.etiquetas.includes(t)).length * 2;
  if (a.lugar.distrito === b.lugar.distrito) puntos += 2;
  if (diaLima(a.fechaInicio) === diaLima(b.fechaInicio)) puntos += 1;
  return puntos;
}

const sumaCon = (grupo: EventoSugerible[], evento: EventoSugerible) =>
  grupo.reduce((suma, otro) => suma + afinidad(otro, evento), 0);

// Desde cada evento, suma los que más se parecen al grupo, siempre dentro de 7 días
function armarGrupos(eventos: EventoSugerible[]) {
  const grupos: { eventos: EventoSugerible[]; puntaje: number }[] = [];
  for (const inicio of eventos) {
    const desde = Date.parse(diaLima(inicio.fechaInicio));
    const cercanos = eventos.filter((e) => {
      const dia = Date.parse(diaLima(e.fechaInicio));
      return e.id !== inicio.id && dia >= desde && dia - desde < MAXIMO_DIAS_RUTA * DIA_MS;
    });
    const grupo = [inicio];
    while (grupo.length < MAXIMO_EVENTOS) {
      const libres = cercanos.filter((e) => !grupo.includes(e));
      const mejor = libres.sort((a, b) => sumaCon(grupo, b) - sumaCon(grupo, a))[0];
      if (!mejor || sumaCon(grupo, mejor) < AFINIDAD_MINIMA) break;
      grupo.push(mejor);
    }
    if (grupo.length >= 2) {
      const puntaje = grupo.reduce((suma, e, i) => suma + sumaCon(grupo.slice(0, i), e), 0);
      grupos.push({ eventos: grupo, puntaje });
    }
  }
  return grupos.sort((a, b) => b.puntaje - a.puntaje);
}

// Lo que más se repite (al menos 2 veces)
function masRepetido(valores: string[]) {
  const conteo = new Map<string, number>();
  for (const v of valores) conteo.set(v, (conteo.get(v) ?? 0) + 1);
  const [valor, veces] = [...conteo].sort((a, b) => b[1] - a[1])[0] ?? [];
  return veces && veces >= 2 ? valor : undefined;
}

function unirConY(palabras: string[]) {
  return palabras.length <= 1
    ? (palabras[0] ?? '')
    : `${palabras.slice(0, -1).join(', ')} y ${palabras[palabras.length - 1]}`;
}

// "festivales y jazz" o, si son más de dos, "festivales, jazz y más"
function temaDeCategorias(nombres: string[]) {
  const distintas = [...new Set(nombres)];
  return distintas.length > 2 ? `${distintas[0]}, ${distintas[1]} y más` : unirConY(distintas);
}

function momentoDelDia(fecha: Date) {
  const hora = new Date(fecha.getTime() - DESFASE_LIMA_MS).getUTCHours();
  return hora < 12 ? 'Mañana' : hora < 19 ? 'Tarde' : 'Noche';
}

function recortar(texto: string, maximo: number) {
  return texto.length <= maximo ? texto : `${texto.slice(0, maximo - 1).trimEnd()}…`;
}

function describir(grupo: EventoSugerible[], usados: Set<string>) {
  const ordenados = [...grupo].sort((a, b) => a.fechaInicio.getTime() - b.fechaInicio.getTime());
  const fechas = ordenados.map((e) => e.fechaInicio);
  const dias = contarDias(fechas);
  const categoria = masRepetido(ordenados.map((e) => e.categoria.nombre));
  const hashtag = masRepetido(ordenados.flatMap((e) => e.etiquetas));
  const distritos = new Set(ordenados.map((e) => e.lugar.distrito));
  const distrito = distritos.size === 1 ? ordenados[0].lugar.distrito : undefined;

  // El tema sale de la categoría que comparten; si no, de "gratis" o de sus dos categorías
  const tema =
    categoria?.toLowerCase() ??
    (hashtag === 'gratis'
      ? 'planes gratis'
      : temaDeCategorias(ordenados.map((e) => e.categoria.nombre.toLowerCase())));
  const enDistrito = distrito ? ` en ${distrito}` : '';
  const inicio = dias === 1 ? momentoDelDia(fechas[0]) : 'Semana';

  let nombre = recortar(`${inicio} de ${tema}${enDistrito}`, 60);
  if (nombre.length > 50) nombre = recortar(`${inicio} de ${tema}`, 60);
  // Si ya existe una ruta con ese nombre, se numera
  for (let n = 2; usados.has(nombre.toLowerCase()); n++)
    nombre = `${nombre.replace(/ \d+$/, '')} ${n}`;
  usados.add(nombre.toLowerCase());

  const titulos = unirConY(ordenados.map((e) => e.titulo));
  const descripcion = recortar(
    `${dias === 1 ? 'Un día' : `${dias} días`} de ${tema}${enDistrito}: ${titulos}.`,
    200,
  );

  const motivo = [
    categoria && `misma categoría (${categoria})`,
    hashtag && `#${hashtag}`,
    distrito && `todo en ${distrito}`,
    dias === 1 ? 'el mismo día' : `en ${dias} días`,
  ]
    .filter(Boolean)
    .join(' · ');

  return { nombre, descripcion, eventoIds: ordenados.map((e) => e.id), motivo };
}

export async function sugerirRutasOrganizador(organizadorId: number) {
  if (!(await tienePlanPagado(organizadorId))) {
    throw new HttpError(
      403,
      'Las sugerencias para armar rutas son parte de los planes Básico y Pro.',
      'LIMITE_PLAN',
    );
  }

  const [eventos, rutas] = await Promise.all([
    prisma.evento.findMany({
      where: { AND: [{ organizadorId }, eventosProximos()] },
      select: {
        id: true,
        titulo: true,
        fechaInicio: true,
        etiquetas: true,
        categoria: { select: { nombre: true } },
        lugar: { select: { distrito: true } },
      },
      orderBy: { fechaInicio: 'asc' },
    }),
    prisma.ruta.findMany({
      select: { nombre: true, organizadorId: true, eventos: { select: { eventoId: true } } },
    }),
  ]);

  // No repite una ruta que el organizador ya tiene, ni dos sugerencias con los mismos eventos
  const yaArmadas = new Set(
    rutas
      .filter((r) => r.organizadorId === organizadorId)
      .map((r) =>
        r.eventos
          .map((e) => e.eventoId)
          .sort((a, b) => a - b)
          .join(','),
      ),
  );
  const usados = new Set(rutas.map((r) => r.nombre.toLowerCase()));
  const sugerencias: ReturnType<typeof describir>[] = [];
  for (const grupo of armarGrupos(eventos)) {
    const ids = grupo.eventos.map((e) => e.id);
    const clave = [...ids].sort((a, b) => a - b).join(',');
    // Tampoco una que sea solo un pedazo de otra sugerencia
    const repetida = sugerencias.some((otra) => ids.every((id) => otra.eventoIds.includes(id)));
    if (yaArmadas.has(clave) || repetida) continue;
    yaArmadas.add(clave);
    sugerencias.push(describir(grupo.eventos, usados));
    if (sugerencias.length === MAXIMO_SUGERENCIAS) break;
  }
  return sugerencias;
}
