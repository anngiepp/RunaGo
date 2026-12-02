import { Platform, type TextStyle, type ViewStyle } from 'react-native';

// Degradado CSS: en web va como backgroundImage y en Android con el soporte nativo de React Native
export function fondoCss(css: string): ViewStyle {
  return (
    Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }
  ) as ViewStyle;
}

export function vertical(arriba: string, abajo: string) {
  return fondoCss(`linear-gradient(180deg, ${arriba}, ${abajo})`);
}

// Color de la palabra clave del título en cada vista (degradado brillante, como en los diseños)
type Acento = { arriba: string; medio1: string; medio2: string; abajo: string };

export const acentos = {
  rojo: { arriba: '#F58A82', medio1: '#E8635B', medio2: '#D9483F', abajo: '#C23A33' },
  ambar: { arriba: '#FFC46B', medio1: '#F2A03D', medio2: '#E58A2B', abajo: '#D9742A' },
  lila: { arriba: '#C9ADF5', medio1: '#9A7AE0', medio2: '#8463CF', abajo: '#7350B8' },
  coral: { arriba: '#F8A98E', medio1: '#EE8466', medio2: '#E2704F', abajo: '#D9604E' },
  turquesa: { arriba: '#7FDCCF', medio1: '#3FBFAE', medio2: '#2AA898', abajo: '#1F8F81' },
  cielo: { arriba: '#8FD0F2', medio1: '#4AA6DC', medio2: '#2F86C0', abajo: '#2A6FA3' },
  dorado: { arriba: '#FFD76B', medio1: '#F2B632', medio2: '#E6A21F', abajo: '#C98A12' },
  pizarra: { arriba: '#9FB8D4', medio1: '#6F8FB3', medio2: '#5A7AA0', abajo: '#3F5D82' },
  rosa: { arriba: '#F7A6B4', medio1: '#EC7F93', medio2: '#DE5F78', abajo: '#C94A63' },
} satisfies Record<string, Acento>;

export type NombreAcento = keyof typeof acentos;

export function textoAcento(nombre: NombreAcento): TextStyle {
  const a = acentos[nombre];
  if (Platform.OS !== 'web') return { color: a.medio2 };
  return {
    color: a.medio2,
    backgroundImage: `linear-gradient(180deg, ${a.arriba} 0%, ${a.medio1} 48%, ${a.medio2} 52%, ${a.abajo} 100%)`,
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
  } as TextStyle;
}

// Brillo Aero de los títulos: letra con degradado, filo de luz blanca arriba y sombra suave.
// En el celular queda solo el filo de luz (sin degradado)
export function brilloTitulo(): TextStyle {
  if (Platform.OS !== 'web') {
    return {
      textShadowColor: 'rgba(255,255,255,0.9)',
      textShadowOffset: { width: 0, height: 1.5 },
      textShadowRadius: 0,
    };
  }
  return {
    backgroundImage: 'linear-gradient(180deg, #6B5566 0%, #3A2E39 55%, #2A2029 100%)',
    backgroundClip: 'text',
    WebkitBackgroundClip: 'text',
    WebkitTextFillColor: 'transparent',
    filter:
      'drop-shadow(0px 2px 0px rgba(255,255,255,0.95)) drop-shadow(0px 6px 10px rgba(40,70,110,0.18))',
  } as TextStyle;
}

// Fondo de cada vista: degradado de la pantalla y colores de la aurora difuminada (solo web)
export type NombreFondo =
  | 'rosado'
  | 'crema'
  | 'durazno'
  | 'lavanda'
  | 'cielo'
  | 'menta'
  | 'dorado'
  | 'azul'
  | 'plata'
  | 'rosa'
  | 'bienvenida'
  | 'explorar'
  | 'acceso'
  | 'registro'
  | 'recuperar';

// Capas propias del fondo web de una vista (en un lienzo de 1440 de ancho)
export type CapaWeb =
  | { tipo: 'banda'; d: string; ancho: number; stops: [number, string, number][]; difuso: number }
  | { tipo: 'linea'; d: string; opacidad: number; ancho: number; difuso?: number }
  | { tipo: 'circulo'; cx: number; cy: number; r: number; color: string; opacidad: number; difuso: number };

type Fondo = {
  movil: string;
  web: string;
  aurora: [string, string, string, string];
  capas?: CapaWeb[];
  altoLienzo?: number;
};

export const fondos: Record<NombreFondo, Fondo> = {
  // Explorar
  rosado: {
    movil: 'linear-gradient(180deg, #FFF6F4 0%, #FFFAFA 30%, #FFFFFF 55%, #F6FBEF 82%, #E9F6DC 100%)',
    web: 'linear-gradient(170deg, #FFF6F4 0%, #FFFAFA 30%, #FFFFFF 55%, #F6FBEF 82%, #E9F6DC 100%)',
    aurora: ['#FFC2C8', '#C9EEA0', '#FFD3D9', '#D7F0C4'],
  },
  // Buscar
  crema: {
    movil: 'linear-gradient(180deg, #FFF4DC 0%, #FFF9EE 25%, #FFFDF9 50%, #F7FBEF 80%, #EEF7E2 100%)',
    web: 'linear-gradient(170deg, #FFF1D6 0%, #FFF8EC 30%, #FFFDF8 55%, #F5FAEC 80%, #E9F5DA 100%)',
    aurora: ['#FFD49A', '#C9EEA0', '#FFE0A8', '#BFE6D8'],
  },
  // Mi plan
  durazno: {
    movil: 'linear-gradient(180deg, #FFE9DC 0%, #FFF3EC 25%, #FFFBF8 50%, #F6FBEF 80%, #EAF6DC 100%)',
    web: 'linear-gradient(170deg, #FFE6D8 0%, #FFF2EA 30%, #FFFBF8 55%, #F5FAEC 80%, #E8F5DA 100%)',
    aurora: ['#FFC4AD', '#C9EEA0', '#FFD3C2', '#BFE6D8'],
  },
  // Rutas
  lavanda: {
    movil: 'linear-gradient(180deg, #EFE6FB 0%, #F6F0FC 25%, #FDFBFE 50%, #FFF4EC 80%, #FFEADF 100%)',
    web: 'linear-gradient(170deg, #ECE2FB 0%, #F5EFFD 30%, #FDFBFE 55%, #FFF3EA 80%, #FFE7DA 100%)',
    aurora: ['#D4C2F7', '#FFC9AD', '#DCCDFA', '#FFD9C2'],
  },
  // Intereses y acceso
  cielo: {
    movil: 'linear-gradient(180deg, #E9E4FB 0%, #EEF1FD 25%, #F8FBFF 50%, #EEF7FD 80%, #DFF0FB 100%)',
    web: 'linear-gradient(165deg, #ECE6FC 0%, #F3F1FE 30%, #F9FBFF 55%, #E8F4FD 80%, #D9EEFB 100%)',
    aurora: ['#C9B8F5', '#9FD4F2', '#A9D6F5', '#D7C9F7'],
  },
  // Perfil
  menta: {
    movil: 'linear-gradient(180deg, #D9F4EF 0%, #EAF9F6 25%, #FBFDFC 50%, #FFF6EA 80%, #FFEEDC 100%)',
    web: 'linear-gradient(170deg, #D4F2EC 0%, #E8F8F4 30%, #FBFDFC 55%, #FFF5E8 80%, #FFECD9 100%)',
    aurora: ['#9FE6D9', '#FFD3A8', '#A9E3DA', '#FFE0C2'],
  },
  // Membresías y pago
  dorado: {
    movil: 'linear-gradient(180deg, #FFF3D4 0%, #FFF8E8 25%, #FFFDF8 50%, #F3FBEE 80%, #E4F5DC 100%)',
    web: 'linear-gradient(170deg, #FFF0C8 0%, #FFF7E4 30%, #FFFDF8 55%, #F2FAEC 80%, #E2F4D8 100%)',
    aurora: ['#FFD98A', '#C9EEA0', '#FFE6A8', '#BFE6C8'],
  },
  // Organizador
  azul: {
    movil: 'linear-gradient(180deg, #DCEFFF 0%, #EBF6FF 25%, #FAFCFF 50%, #F3FAEE 80%, #E6F5DC 100%)',
    web: 'linear-gradient(170deg, #D6ECFF 0%, #E9F5FF 30%, #FAFCFF 55%, #F2FAEC 80%, #E3F4D8 100%)',
    aurora: ['#A9D4F0', '#C9EEA0', '#BFE2F7', '#D7F0C4'],
  },
  // Administración
  plata: {
    movil: 'linear-gradient(180deg, #E4ECF5 0%, #EEF3F8 25%, #FAFCFD 50%, #F1F7F0 80%, #E6F2E2 100%)',
    web: 'linear-gradient(170deg, #DFE8F3 0%, #ECF2F8 30%, #FAFCFD 55%, #F0F7EE 80%, #E3F1DE 100%)',
    aurora: ['#B7C8DC', '#C9EEA0', '#C8D6E6', '#D7F0C4'],
  },
  // Detalle de evento y favoritos
  rosa: {
    movil: 'linear-gradient(180deg, #FFE8EA 0%, #FFF4F2 25%, #FFFBFA 50%, #F7FBEF 80%, #EEF7E2 100%)',
    web: 'linear-gradient(170deg, #FFE6EA 0%, #FFF3F2 30%, #FFFBFA 55%, #F6FBEE 80%, #EAF6DC 100%)',
    aurora: ['#FFC2CC', '#C9EEA0', '#FFD3D9', '#BFE6D8'],
  },
  // Inicio (antes de entrar)
  bienvenida: {
    movil: 'linear-gradient(180deg, #FFF6F4 0%, #FFFAFA 30%, #FFFFFF 55%, #F6FBEF 82%, #E9F6DC 100%)',
    web: 'linear-gradient(180deg, #BFE6FA 0%, #D8EFFB 18%, #EEF8FD 38%, #FFFFFF 58%, #F4FBEC 82%, #E6F5D6 100%)',
    aurora: ['#BFE6FA', '#E6F5D6', '#BFE6FA', '#E6F5D6'],
    capas: [],
  },
  // Explorar: cielo con aurora verde y azul
  explorar: {
    movil: 'linear-gradient(180deg, #FFF6F4 0%, #FFFAFA 30%, #FFFFFF 55%, #F6FBEF 82%, #E9F6DC 100%)',
    web: 'radial-gradient(ellipse at 80% 10%, #FFFFFF 0%, rgba(255,255,255,0) 40%), linear-gradient(170deg, #A9DCF6 0%, #CDEEFB 30%, #E7F7F1 55%, #EFFBE2 80%, #DFF3CB 100%)',
    aurora: ['#5FBFEB', '#6FD6B0', '#9FDCFF', '#B4EA6C'],
    altoLienzo: 1000,
    capas: [
      { tipo: 'banda', d: 'M-100 260 C 300 80, 700 360, 1000 160 S 1400 40, 1560 120', ancho: 120, difuso: 32, stops: [[0, '#8FD4F2', 0], [0.4, '#5FBFEB', 1], [0.8, '#9FDCFF', 0.9], [1, '#BFE9FF', 0]] },
      { tipo: 'banda', d: 'M-100 1000 C 300 800, 700 1060, 1100 860 S 1450 760, 1560 800', ancho: 160, difuso: 32, stops: [[0, '#9FE3C9', 0], [0.3, '#6FD6B0', 1], [0.7, '#B4EA6C', 1], [1, '#C7F09A', 0]] },
      { tipo: 'banda', d: 'M-100 620 C 200 420, 500 760, 820 520 S 1300 260, 1560 360', ancho: 150, difuso: 32, stops: [[0, '#9FE3C9', 0], [0.3, '#6FD6B0', 1], [0.7, '#B4EA6C', 1], [1, '#C7F09A', 0]] },
      { tipo: 'banda', d: 'M-100 700 C 260 520, 560 840, 900 600 S 1320 360, 1560 460', ancho: 90, difuso: 32, stops: [[0, '#8FD4F2', 0], [0.4, '#5FBFEB', 1], [0.8, '#9FDCFF', 0.9], [1, '#BFE9FF', 0]] },
      { tipo: 'banda', d: 'M-100 540 C 240 380, 520 640, 860 460 S 1280 200, 1560 280', ancho: 60, difuso: 32, stops: [[0, '#FFE7A8', 0], [0.5, '#FFD76B', 1], [1, '#FFD0DC', 0]] },
      { tipo: 'linea', d: 'M-100 650 C 220 470, 520 790, 850 560 S 1310 300, 1560 400', opacidad: 0.9, ancho: 5, difuso: 14 },
      { tipo: 'linea', d: 'M-100 140 C 300 30, 700 120, 1000 60 S 1400 10, 1560 40', opacidad: 0.4, ancho: 1.5 },
      { tipo: 'linea', d: 'M-100 610 C 210 430, 510 750, 840 510 S 1300 250, 1560 350', opacidad: 0.45, ancho: 1.5 },
      { tipo: 'linea', d: 'M-100 730 C 270 560, 580 870, 920 640 S 1330 400, 1560 500', opacidad: 0.35, ancho: 1.2 },
      { tipo: 'linea', d: 'M-100 950 C 300 780, 700 1030, 1100 830 S 1450 740, 1560 780', opacidad: 0.35, ancho: 1.2 },
    ],
  },
  // Login: celeste en el celular, atardecer lila en web
  acceso: {
    movil: 'linear-gradient(180deg, #A9DCF6 0%, #C9EBFB 22%, #E6F6FD 45%, #FFFFFF 65%, #F7F3FD 85%, #EFE6FB 100%)',
    web: 'linear-gradient(160deg, #FDE7D8 0%, #FBE3EA 25%, #EFE3FB 50%, #E2ECFC 75%, #EAF6FF 100%)',
    aurora: ['#C9ADF5', '#FFC9A8', '#9FD6F7', '#F6B8D2'],
    altoLienzo: 960,
    capas: [
      { tipo: 'circulo', cx: 1080, cy: 420, r: 300, color: '#FFD1A8', opacidad: 0.55, difuso: 60 },
      { tipo: 'circulo', cx: 900, cy: 700, r: 260, color: '#CDB4F5', opacidad: 0.6, difuso: 60 },
      { tipo: 'circulo', cx: 1300, cy: 180, r: 220, color: '#B9DCFB', opacidad: 0.6, difuso: 60 },
      { tipo: 'circulo', cx: 200, cy: 820, r: 260, color: '#F6C8DC', opacidad: 0.45, difuso: 60 },
      { tipo: 'banda', d: 'M500 900 C 750 650, 950 850, 1150 620 S 1400 380, 1560 420', ancho: 170, difuso: 30, stops: [[0, '#C9ADF5', 0], [0.4, '#C9ADF5', 0.9], [0.8, '#FFC9A8', 0.8], [1, '#FFC9A8', 0]] },
      { tipo: 'banda', d: 'M560 300 C 800 160, 1000 380, 1200 220 S 1420 80, 1560 120', ancho: 120, difuso: 30, stops: [[0, '#9FD6F7', 0], [0.5, '#9FD6F7', 0.85], [1, '#F6B8D2', 0]] },
      { tipo: 'linea', d: 'M480 870 C 740 620, 950 820, 1150 590 S 1400 350, 1560 390', opacidad: 0.55, ancho: 2 },
      { tipo: 'linea', d: 'M540 280 C 790 140, 1000 360, 1200 200 S 1420 60, 1560 100', opacidad: 0.45, ancho: 1.5 },
      { tipo: 'linea', d: 'M-50 860 C 300 700, 600 900, 900 760 S 1300 560, 1500 620', opacidad: 0.45, ancho: 1.5 },
    ],
  },
  // Registro: durazno en el celular, menta en web
  registro: {
    movil: 'linear-gradient(180deg, #FFE9DC 0%, #FFF1E8 25%, #FFFAF6 50%, #F6FBEF 78%, #E7F5D8 100%)',
    web: 'linear-gradient(160deg, #C9F1EA 0%, #DFF7F2 25%, #F2FBF8 50%, #FFF3EC 78%, #FFE6DA 100%)',
    aurora: ['#8EE3D3', '#FFC7AD', '#A7DCF5', '#C8F0A8'],
    altoLienzo: 980,
    capas: [
      { tipo: 'banda', d: 'M-100 820 C 250 600, 500 880, 800 700 S 1250 480, 1560 560', ancho: 180, difuso: 40, stops: [[0, '#8EE3D3', 0], [0.4, '#8EE3D3', 0.9], [0.8, '#FFC7AD', 0.8], [1, '#FFC7AD', 0]] },
      { tipo: 'banda', d: 'M-100 240 C 250 90, 520 330, 820 200 S 1250 60, 1560 140', ancho: 120, difuso: 40, stops: [[0, '#A7DCF5', 0], [0.5, '#A7DCF5', 0.8], [1, '#C8F0A8', 0]] },
      { tipo: 'linea', d: 'M-100 790 C 250 570, 500 850, 800 670 S 1250 450, 1560 530', opacidad: 0.5, ancho: 1.8 },
      { tipo: 'linea', d: 'M-100 210 C 250 60, 520 300, 820 170 S 1250 30, 1560 110', opacidad: 0.4, ancho: 1.5 },
    ],
  },
  // Recuperar contraseña: menta y durazno
  recuperar: {
    movil: 'linear-gradient(180deg, #D9F4EF 0%, #EAF9F6 25%, #FBFDFC 50%, #FFF3EA 80%, #FFE9DC 100%)',
    web: 'linear-gradient(170deg, #FFF0E4 0%, #FFF8F1 30%, #F6FCFA 55%, #DEF5EF 80%, #C9EEE6 100%)',
    aurora: ['#FFC9AD', '#8EE3D3', '#9FE6D9', '#FFD9A8'],
    capas: [
      { tipo: 'banda', d: 'M-100 300 C 250 120, 520 380, 820 230 S 1250 90, 1560 180', ancho: 170, difuso: 38, stops: [[0, '#FFC9AD', 0], [0.35, '#FFC9AD', 0.85], [0.75, '#8EE3D3', 0.8], [1, '#8EE3D3', 0]] },
      { tipo: 'banda', d: 'M-100 800 C 260 640, 520 880, 840 720 S 1250 560, 1560 640', ancho: 150, difuso: 38, stops: [[0, '#9FE6D9', 0], [0.5, '#9FE6D9', 0.7], [1, '#FFD9A8', 0]] },
      { tipo: 'linea', d: 'M-100 270 C 250 90, 520 350, 820 200 S 1250 60, 1560 150', opacidad: 0.45, ancho: 1.6 },
      { tipo: 'linea', d: 'M-100 770 C 260 610, 520 850, 840 690 S 1250 530, 1560 610', opacidad: 0.4, ancho: 1.5 },
    ],
  },
};

// Capas por defecto: dos bandas de aurora con los colores del fondo y dos líneas blancas
export function capasPorDefecto([c1, c2, c3, c4]: [string, string, string, string]): CapaWeb[] {
  return [
    { tipo: 'banda', d: 'M-100 297 C 250 117, 520 378, 820 225 S 1250 90, 1560 180', ancho: 170, difuso: 38, stops: [[0, c1, 0], [0.35, c1, 0.85], [0.75, c2, 0.8], [1, c2, 0]] },
    { tipo: 'banda', d: 'M-100 801 C 260 639, 520 873, 840 720 S 1250 558, 1560 639', ancho: 150, difuso: 38, stops: [[0, c3, 0], [0.5, c3, 0.7], [1, c4, 0]] },
    { tipo: 'linea', d: 'M-100 240 C 250 90, 520 351, 820 198 S 1250 63, 1560 153', opacidad: 0.45, ancho: 1.6 },
    { tipo: 'linea', d: 'M-100 744 C 260 612, 520 846, 840 693 S 1250 531, 1560 612', opacidad: 0.4, ancho: 1.5 },
  ];
}

// Tarjeta de vidrio de los diseños: blanca translúcida, borde blanco y sombra suave
export const vidrio: ViewStyle = {
  ...fondoCss('linear-gradient(180deg, rgba(255,255,255,0.94), rgba(255,255,255,0.78))'),
  backgroundColor: 'rgba(255,255,255,0.86)',
  borderWidth: 2,
  borderColor: '#FFFFFF',
  boxShadow: '0px 12px 28px rgba(150, 120, 120, 0.14)',
};

// Botones y mosaicos con brillo: cada variante es un degradado de arriba hacia abajo
export const brillos = {
  hoja: { arriba: '#D6F2A6', abajo: '#8EC94F', texto: '#2E4A12', sombra: 'rgba(124,191,69,0.35)' },
  perla: { arriba: '#FFFFFF', abajo: '#F4EFEE', texto: '#3A2E39', sombra: 'rgba(0,0,0,0.06)' },
  rojo: { arriba: '#F58A82', abajo: '#D9483F', texto: '#FFFFFF', sombra: 'rgba(217,72,63,0.3)' },
  peligro: { arriba: '#FFF0EE', abajo: '#FBD3CF', texto: '#B3332B', sombra: 'rgba(217,72,63,0.12)' },
  dorado: { arriba: '#FFE08A', abajo: '#F2B632', texto: '#4A3200', sombra: 'rgba(220,170,50,0.35)' },
  rosa: { arriba: '#FDE3EC', abajo: '#E8869F', texto: '#7A2340', sombra: 'rgba(232,134,159,0.35)' },
  cielo: { arriba: '#D6EEFC', abajo: '#6DB8E6', texto: '#0F3D5E', sombra: 'rgba(47,134,192,0.3)' },
  lila: { arriba: '#EFE6FD', abajo: '#C9ADF5', texto: '#3B2470', sombra: 'rgba(115,80,184,0.25)' },
  pizarra: { arriba: '#C8D6E6', abajo: '#5A7AA0', texto: '#FFFFFF', sombra: 'rgba(63,93,130,0.3)' },
  ambar: { arriba: '#FFF0D2', abajo: '#FFD593', texto: '#6B4300', sombra: 'rgba(220,160,60,0.2)' },
} as const;

export type NombreBrillo = keyof typeof brillos;
