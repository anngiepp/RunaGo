// Lima está en UTC-5 todo el año (no cambia de hora)
const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export const MAXIMO_DIAS_RUTA = 7;

export type TipoRuta = 'UN_DIA' | 'SEMANA' | 'FUERA_DE_RANGO';

// "2026-11-28": el día en Lima de una fecha
export function diaLima(fecha: Date) {
  return new Date(fecha.getTime() - DESFASE_LIMA_MS).toISOString().slice(0, 10);
}

export function mismoDia(a: Date, b: Date) {
  return diaLima(a) === diaLima(b);
}

// Cuántos días calendario distintos ocupan las fechas
export function contarDias(fechas: Date[]) {
  return new Set(fechas.map(diaLima)).size;
}

// UN_DIA si todo cae el mismo día; SEMANA si entra en 7 días seguidos; si no, FUERA_DE_RANGO
export function tipoDeRuta(fechas: Date[]): TipoRuta {
  if (fechas.length === 0) return 'UN_DIA';
  const dias = fechas.map((fecha) => Date.parse(diaLima(fecha)));
  const extension = (Math.max(...dias) - Math.min(...dias)) / DIA_MS + 1;
  if (extension === 1) return 'UN_DIA';
  if (extension <= MAXIMO_DIAS_RUTA) return 'SEMANA';
  return 'FUERA_DE_RANGO';
}
