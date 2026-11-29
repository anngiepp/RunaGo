// Fechas de los filtros de Buscar, siempre en hora de Lima (UTC-5 todo el año)
const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;
const DIA_MS = 24 * 60 * 60 * 1000;

export type FiltroFecha = 'todas' | 'hoy' | 'finde' | 'dia';
export type Rango = { desde: string; hasta: string };

// "2026-11-28"
function diaLima(fecha: Date) {
  return new Date(fecha.getTime() - DESFASE_LIMA_MS).toISOString().slice(0, 10);
}

function sumarDias(dia: string, dias: number) {
  return new Date(new Date(`${dia}T12:00:00Z`).getTime() + dias * DIA_MS)
    .toISOString()
    .slice(0, 10);
}

export function hoyEnLima(ahora = new Date()) {
  return diaLima(ahora);
}

export function rangoHoy(ahora = new Date()): Rango {
  const hoy = hoyEnLima(ahora);
  return { desde: hoy, hasta: hoy };
}

// Sábado y domingo. Si ya es sábado o domingo, el fin de semana es el que está pasando
export function rangoFinDeSemana(ahora = new Date()): Rango {
  const hoy = hoyEnLima(ahora);
  const diaSemana = new Date(`${hoy}T12:00:00Z`).getUTCDay();

  if (diaSemana === 0) return { desde: hoy, hasta: hoy };
  if (diaSemana === 6) return { desde: hoy, hasta: sumarDias(hoy, 1) };
  return { desde: sumarDias(hoy, 6 - diaSemana), hasta: sumarDias(hoy, 7 - diaSemana) };
}

// Los días que se pueden elegir como "fecha específica", empezando hoy
export function proximosDias(cantidad: number, ahora = new Date()) {
  const hoy = hoyEnLima(ahora);
  return Array.from({ length: cantidad }, (_, i) => sumarDias(hoy, i));
}

export function rangoDeFecha(filtro: FiltroFecha, dia?: string, ahora = new Date()) {
  if (filtro === 'hoy') return rangoHoy(ahora);
  if (filtro === 'finde') return rangoFinDeSemana(ahora);
  if (filtro === 'dia' && dia) return { desde: dia, hasta: dia };
  return undefined;
}
