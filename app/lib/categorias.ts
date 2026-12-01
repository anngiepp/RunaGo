import { coloresCategoria } from '@/theme';

// Color pastel de cada categoría, como en las vistas. Si llega una nueva, queda en gris
const colorPorCategoria: Record<string, keyof typeof coloresCategoria> = {
  rock: 'rosa',
  indie: 'lila',
  jazz: 'azul',
  electronica: 'azul',
  'hip hop': 'amarillo',
  'arte urbano': 'rosa',
  gastronomia: 'durazno',
  teatro: 'lila',
  cine: 'lila',
  ferias: 'amarillo',
  'cultura andina': 'durazno',
  deporte: 'verde',
  bienestar: 'verde',
  festivales: 'rosa',
  'cultura general': 'azul',
};

export function colorDeCategoria(nombre: string) {
  const clave = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return coloresCategoria[colorPorCategoria[clave] ?? 'gris'];
}
