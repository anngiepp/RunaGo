import type { Rol } from '@/types';

const nombresRol: Record<Rol, string> = {
  EXPLORADOR: 'Explorador',
  ORGANIZADOR: 'Organizador',
  ADMIN: 'Administrador',
};

export function nombreRol(rol: Rol) {
  return nombresRol[rol];
}

export function primerNombre(nombre: string) {
  return nombre.trim().split(' ')[0];
}

const DIAS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MESES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];

// Las fechas se muestran en hora de Lima (UTC-5 todo el año), sin depender del celular
function enLima(fechaIso: string) {
  return new Date(new Date(fechaIso).getTime() - 5 * 60 * 60 * 1000);
}

function hora(fecha: Date) {
  const minutos = String(fecha.getUTCMinutes()).padStart(2, '0');
  return `${fecha.getUTCHours()}:${minutos}`;
}

// "Sáb 24 nov"
export function fechaCorta(fechaIso: string) {
  const fecha = enLima(fechaIso);
  const mes = MESES[fecha.getUTCMonth()].slice(0, 3);
  return `${DIAS[fecha.getUTCDay()]} ${fecha.getUTCDate()} ${mes}`;
}

// "Sáb 24 de noviembre · 20:00 – 23:00"
// "30 dic 2026"
export function fechaLarga(fechaIso: string) {
  const f = enLima(fechaIso);
  return `${f.getUTCDate()} ${MESES[f.getUTCMonth()].slice(0, 3)} ${f.getUTCFullYear()}`;
}

// "30 de diciembre"
export function diaYMes(fecha: Date) {
  return `${fecha.getDate()} de ${MESES[fecha.getMonth()]}`;
}

export function fechaYHorario(inicioIso: string, finIso: string | null) {
  const inicio = enLima(inicioIso);
  const dia = `${DIAS[inicio.getUTCDay()]} ${inicio.getUTCDate()} de ${MESES[inicio.getUTCMonth()]}`;
  const horas = finIso ? `${hora(inicio)} – ${hora(enLima(finIso))}` : hora(inicio);
  return `${dia} · ${horas}`;
}

export function precioReferencial(precio: number | null) {
  return precio ? `S/ ${precio}` : 'Libre';
}

export function iniciales(nombre: string) {
  return nombre
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((palabra) => palabra[0].toUpperCase())
    .join('');
}

// "20:00", en hora de Lima
export function horaCorta(fechaIso: string) {
  return hora(enLima(fechaIso));
}

// "Porque te interesa Música". Si el evento no coincide con tus intereses, se usa el motivo de la API
export function motivoRecomendacion(evento: {
  motivo: string;
  coincidencias: string[];
  categoria: { nombre: string };
}) {
  const [primera] = evento.coincidencias;
  if (!primera) return evento.motivo;
  const sinTildes = (palabra: string) =>
    palabra
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();
  const nombre =
    sinTildes(evento.categoria.nombre) === sinTildes(primera)
      ? evento.categoria.nombre
      : primera[0].toUpperCase() + primera.slice(1);
  return `Porque te interesa ${nombre}`;
}

// 45.8 → "S/ 45,80"
export function soles(monto: number) {
  return `S/ ${monto.toFixed(2).replace('.', ',')}`;
}

// 1248 → "1.248"
export function miles(n: number) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}
