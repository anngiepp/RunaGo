export type Rol = 'EXPLORADOR' | 'ORGANIZADOR' | 'ADMIN';

export type Categoria = {
  id: number;
  nombre: string;
};

export type Usuario = {
  id: number;
  nombre: string;
  usuario: string;
  correo: string | null;
  telefono: string | null;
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
  rutas: RutaResumen[]; // rutas agregadas completas (sus eventos están en paradas)
};

export type EventoResumido = {
  id: number;
  titulo: string;
  categoria: Categoria;
  fechaInicio: string;
  distrito: string;
  imagenUrl?: string | null;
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
  organizador: { id: number; nombre: string } | null; // null: la armó RunaGo
  eventos: EventoResumido[];
};

// Ruta de un organizador en su panel
export type MiRuta = RutaResumen & { vecesAgregada: number; visible: boolean };

export type MiRutaEditable = {
  id: number;
  nombre: string;
  descripcion: string;
  eventos: { id: number; titulo: string; fechaInicio: string }[];
};

export type DatosRuta = { nombre: string; descripcion: string; eventoIds: number[] };

// Sugerencia automática para armar una ruta (planes Básico y Pro de organizador)
export type SugerenciaRuta = DatosRuta & { motivo: string };

export type PaginaRutas = {
  rutas: (RutaResumen & { popularidad: number })[];
  pagina: number;
  porPagina: number;
  total: number;
  totalPaginas: number;
};

export type RutaDetalle = RutaResumen & {
  enPlan?: boolean; // solo con sesión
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

export type CodigoPlan =
  'GRATUITO' | 'EXPLORADOR_PREMIUM' | 'ORGANIZADOR_BASICO' | 'ORGANIZADOR_PRO';

export type PlanMembresia = {
  codigo: CodigoPlan;
  nombre: string;
  precio: number;
  limite: number | null;
  beneficios: string[];
};

export type Membresia = {
  plan: PlanMembresia;
  vence: string | null;
  uso: { usados: number; limite: number | null };
  planes: PlanMembresia[];
};

export type PagoSimulado = {
  id: number;
  plan: CodigoPlan;
  monto: number;
  estado: 'SIMULADO';
  creadoEn: string;
};

export type TarjetaPrueba = {
  nombre: string;
  numero: string;
  vence: string;
  cvc: string;
};

export type EventoOrganizador = Evento & {
  estado: 'PUBLICADO' | 'OCULTO';
  creadoEn: string;
};

export type DatosEvento = {
  titulo: string;
  descripcion: string;
  categoriaId: number;
  lugar: string;
  direccion: string;
  distrito: string;
  fechaInicio: string;
  fechaFin: string | null;
  precio: number | null;
  imagenUrl: string | null;
  etiquetas: string[];
  latitud: number;
  longitud: number;
};

export type ResumenAdmin = {
  usuarios: {
    EXPLORADOR: number;
    ORGANIZADOR: number;
    ADMIN: number;
    total: number;
    desactivados: number;
  };
  eventos: { publicados: number; ocultos: number };
  membresias: {
    EXPLORADOR_PREMIUM: number;
    ORGANIZADOR_BASICO: number;
    ORGANIZADOR_PRO: number;
    total: number;
  };
  ingresosDelMes: { total: number; pagos: number; desde: string };
};

export type UsuarioAdmin = {
  id: number;
  nombre: string;
  correo: string;
  rol: Rol;
  activo: boolean;
  creadoEn: string;
  plan: string | null;
};

export type EventoAdmin = Evento & { estado: 'PUBLICADO' | 'OCULTO' };
