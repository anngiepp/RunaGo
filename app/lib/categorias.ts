import { estiloCategorias, type NombreIcono } from '@/theme';

type Estilo = { icono: NombreIcono; mosaico: readonly [string, string]; fondo: string; texto: string };

// Si llega una categoría nueva, queda en gris con una etiqueta genérica
const generico: Estilo = { icono: 'tag', mosaico: ['#EEF1F4', '#AAB8C6'], fondo: '#ECE7EA', texto: '#5A4A55' };

export function estiloDeCategoria(nombre: string): Estilo {
  const clave = nombre.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  return (estiloCategorias as Record<string, Estilo>)[clave] ?? generico;
}

export function colorDeCategoria(nombre: string) {
  const { fondo, texto } = estiloDeCategoria(nombre);
  return { fondo, texto };
}
