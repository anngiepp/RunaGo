import type { DatosEvento, EventoOrganizador } from '@/types';

// Lo que se escribe en el formulario (todo como texto, como llega de los inputs)
export type ValoresEvento = {
  titulo: string;
  descripcion: string;
  categoriaId?: number;
  lugar: string;
  direccion: string;
  distrito: string;
  fecha: string; // AAAA-MM-DD
  hora: string; // HH:MM
  horaFin: string; // opcional
  gratis: boolean;
  precio: string;
  imagenUrl: string;
  etiquetas: string; // "#jazz #airelibre"
  latitud: string;
  longitud: string;
};

export type ErroresEvento = Partial<Record<keyof ValoresEvento, string>>;

const DESFASE_LIMA_MS = 5 * 60 * 60 * 1000;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;

// "2026-12-05" y "19:30" en hora de Lima → fecha ISO. Si el formato no es válido, null
export function fechaLimaIso(fecha: string, hora: string) {
  if (!FECHA.test(fecha) || !HORA.test(hora)) return null;
  const resultado = new Date(`${fecha}T${hora}:00-05:00`);
  if (Number.isNaN(resultado.getTime())) return null;
  // Evita fechas como 2026-02-31, que JavaScript pasa al mes siguiente
  const enLima = new Date(resultado.getTime() - DESFASE_LIMA_MS).toISOString().slice(0, 10);
  return enLima === fecha ? resultado.toISOString() : null;
}

// Lo contrario: una fecha ISO → fecha y hora en Lima, para editar
export function separarFechaLima(iso: string) {
  const lima = new Date(new Date(iso).getTime() - DESFASE_LIMA_MS).toISOString();
  return { fecha: lima.slice(0, 10), hora: lima.slice(11, 16) };
}

export function valoresIniciales(ahora = new Date()): ValoresEvento {
  const manana = separarFechaLima(new Date(ahora.getTime() + 24 * 60 * 60 * 1000).toISOString());
  return {
    titulo: '',
    descripcion: '',
    lugar: '',
    direccion: '',
    distrito: '',
    fecha: manana.fecha,
    hora: '19:00',
    horaFin: '',
    gratis: true,
    precio: '',
    imagenUrl: '',
    etiquetas: '',
    latitud: '',
    longitud: '',
  };
}

export function valoresDesdeEvento(evento: EventoOrganizador): ValoresEvento {
  const inicio = separarFechaLima(evento.fechaInicio);
  return {
    titulo: evento.titulo,
    descripcion: evento.descripcion,
    categoriaId: evento.categoria.id,
    lugar: evento.lugar.nombre,
    direccion: evento.lugar.direccion,
    distrito: evento.lugar.distrito,
    fecha: inicio.fecha,
    hora: inicio.hora,
    horaFin: evento.fechaFin ? separarFechaLima(evento.fechaFin).hora : '',
    gratis: !evento.precioReferencia,
    precio: evento.precioReferencia ? String(evento.precioReferencia) : '',
    imagenUrl: evento.imagenUrl ?? '',
    etiquetas: evento.etiquetas.map((etiqueta) => `#${etiqueta}`).join(' '),
    latitud: String(evento.latitud),
    longitud: String(evento.longitud),
  };
}

// "#Jazz, #aire libre" → ['jazz', 'aire', 'libre']: sin #, en minúsculas y sin repetir
export function leerHashtags(texto: string) {
  const lista = texto
    .split(/[\s,]+/)
    .map((palabra) => palabra.replace(/^#+/, '').toLowerCase())
    .filter(Boolean);
  return [...new Set(lista)];
}

function numero(texto: string) {
  const valor = Number(texto.replace(',', '.'));
  return texto.trim() === '' || Number.isNaN(valor) ? null : valor;
}

// Revisión rápida en la app; la API vuelve a validar todo
export function validarEvento(valores: ValoresEvento, ahora = new Date()): ErroresEvento {
  const errores: ErroresEvento = {};
  if (valores.titulo.trim().length < 3) errores.titulo = 'Escribe un título de al menos 3 letras';
  if (valores.descripcion.trim().length < 10)
    errores.descripcion = 'Cuenta un poco más (al menos 10 caracteres)';
  if (!valores.categoriaId) errores.categoriaId = 'Elige una categoría';
  if (valores.lugar.trim().length < 2) errores.lugar = 'Escribe el nombre del lugar';
  if (valores.direccion.trim().length < 3) errores.direccion = 'Escribe la dirección';
  if (!valores.distrito) errores.distrito = 'Elige un distrito';

  const inicio = fechaLimaIso(valores.fecha, valores.hora);
  if (!FECHA.test(valores.fecha) || (HORA.test(valores.hora) && !inicio)) {
    errores.fecha = 'Usa el formato AAAA-MM-DD, por ejemplo 2026-12-05';
  } else if (!HORA.test(valores.hora)) {
    errores.hora = 'Usa el formato HH:MM, por ejemplo 19:30';
  } else if (inicio && new Date(inicio) <= ahora) {
    errores.fecha = 'La fecha y hora deben ser futuras';
  }

  if (valores.horaFin.trim()) {
    const fin = fechaLimaIso(valores.fecha, valores.horaFin.trim());
    if (!fin) errores.horaFin = 'Usa el formato HH:MM o déjalo vacío';
    else if (inicio && fin <= inicio)
      errores.horaFin = 'La hora de fin debe ser después del inicio';
  }

  if (!valores.gratis) {
    const precio = numero(valores.precio);
    if (precio === null || precio <= 0)
      errores.precio = 'Escribe un precio mayor que 0 o marca Gratis';
  }

  if (valores.imagenUrl.trim() && !/^https?:\/\/\S+$/.test(valores.imagenUrl.trim())) {
    errores.imagenUrl = 'La URL debe empezar con http:// o https://';
  }

  const hashtags = leerHashtags(valores.etiquetas);
  if (hashtags.length > 8) errores.etiquetas = 'Puedes poner hasta 8 hashtags';
  else if (hashtags.some((etiqueta) => !/^[a-z0-9áéíóúñü_]{2,24}$/.test(etiqueta)))
    errores.etiquetas = 'Cada hashtag debe tener de 2 a 24 letras o números';

  const latitud = numero(valores.latitud);
  const longitud = numero(valores.longitud);
  if (latitud === null || latitud < -18.5 || latitud > 0)
    errores.latitud = 'Latitud de Perú, por ejemplo -12.12';
  if (longitud === null || longitud < -81.5 || longitud > -68.5)
    errores.longitud = 'Longitud de Perú, por ejemplo -77.03';

  return errores;
}

// Convierte el formulario (ya validado) en lo que espera la API
export function aDatosEvento(valores: ValoresEvento): DatosEvento {
  const horaFin = valores.horaFin.trim();
  return {
    titulo: valores.titulo.trim(),
    descripcion: valores.descripcion.trim(),
    categoriaId: valores.categoriaId ?? 0,
    lugar: valores.lugar.trim(),
    direccion: valores.direccion.trim(),
    distrito: valores.distrito,
    fechaInicio: fechaLimaIso(valores.fecha, valores.hora) ?? '',
    fechaFin: horaFin ? fechaLimaIso(valores.fecha, horaFin) : null,
    precio: valores.gratis ? null : numero(valores.precio),
    imagenUrl: valores.imagenUrl.trim() || null,
    etiquetas: leerHashtags(valores.etiquetas),
    latitud: numero(valores.latitud) ?? 0,
    longitud: numero(valores.longitud) ?? 0,
  };
}
