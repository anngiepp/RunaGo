export type Rol = 'EXPLORADOR' | 'ORGANIZADOR' | 'ADMIN';

export type Categoria = {
  id: number;
  nombre: string;
};

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  creadoEn: string;
  intereses: Categoria[];
};

export type LugarEvento = {
  id: number;
  nombre: string;
  direccion: string;
  distrito: string;
  latitud: number;
  longitud: number;
  paraderoCercano: string | null;
  servicioTransporte: string | null;
  minutosAPie: number | null;
};

export type Evento = {
  id: number;
  titulo: string;
  descripcion: string;
  etiquetas: string[];
  fechaInicio: string;
  fechaFin: string | null;
  latitud: number;
  longitud: number;
  imagenUrl: string | null;
  precioReferencia: number | null;
  categoria: Categoria;
  lugar: LugarEvento;
  organizador: { nombre: string };
  esFavorito?: boolean;
};

export type EventoDetalle = Evento & {
  resenas: { promedio: number | null; total: number };
};

export type PaginaEventos = {
  eventos: Evento[];
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
};

export type EventoRecomendado = Evento & {
  motivo: string;
  coincidencias: string[];
};

export type Recomendaciones = {
  fuente: 'intereses' | 'populares';
  eventos: EventoRecomendado[];
};

export type EventoFavorito = Evento & {
  esFavorito: true;
  enPlan: boolean;
  guardadoEn: string;
};

export type Tramo = {
  desdeEventoId: number;
  hastaEventoId: number;
  distanciaKm: number;
  minutos: number;
  modo: 'A_PIE' | 'TRANSPORTE_PUBLICO';
};

export type Plan = {
  paradas: (Evento & { enPlan: true })[];
  tramos: Tramo[];
  minutosTotales: number;
};

export type EventoResumido = {
  id: number;
  titulo: string;
  categoria: Categoria;
  fechaInicio: string;
  distrito: string;
};

export type TipoRuta = 'UN_DIA' | 'SEMANA';

export type RutaResumen = {
  id: number;
  nombre: string;
  descripcion: string;
  tipo: TipoRuta;
  dias: number;
  totalEventos: number;
  guardadas: number;
  esGuardada?: boolean;
  eventos: EventoResumido[];
};

export type PaginaRutas = {
  rutas: (RutaResumen & { popularidad: number })[];
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
};

export type RutaDetalle = RutaResumen & {
  eventos: Evento[];
  tramos: Tramo[];
  minutosTotales: number;
};

// Las sugeridas se arman al momento: no tienen id ni se guardan
export type RutaSugerida = {
  nombre: string;
  motivo: string;
  tipo: TipoRuta;
  dias: number;
  totalEventos: number;
  eventos: (Evento & { distanciaKm: number })[];
  tramos: Tramo[];
  minutosTotales: number;
};

export type ResultadoPlanRuta = {
  agregados: number[];
  yaEstaban: number[];
};
