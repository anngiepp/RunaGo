// Paleta de las vistas nuevas de docs/stitch (valores sacados de las imágenes)
export const colors = {
  // Verde: botón principal (degradado), enlaces y estados activos
  primario: '#4E8A2A',
  verde: '#9AD05D',
  verdeClaro: '#CAE99E',
  sobreVerde: '#2E4A12',
  // Naranja: palabra de acento en los títulos y filtros activos
  naranja: '#E89137',
  naranjaOscuro: '#B65F14',
  naranjaSuave: '#FFDBA0',
  sobreNaranja: '#6B4300',
  rosa: '#F1AEC0',
  rosaOscuro: '#B83A62',
  azul: '#5B7FA6',
  // Nombres anteriores, con los colores nuevos
  menta: '#9AD05D',
  crema: '#FFF4DE',
  turquesa: '#3F7A1F',
  texto: '#3A2E39',
  textoSuave: '#7A6874',
  textoMedio: '#6A5864',
  sobrePrimario: '#FFFFFF',
  blanco: '#FFFFFF',
  superficie: '#FFFEFD',
  fondo: '#FFF8EC',
  fondoMenta: '#EFF6E3',
  borde: 'rgba(58, 46, 57, 0.08)',
  bordeInput: 'rgba(58, 46, 57, 0.12)',
  bordeSuave: '#F1E9E4',
  mentaSuave: '#EAF6DA',
  error: '#C8382F',
  errorFondo: '#FDE3E1',
  rojo: '#E6675E',
  exito: '#3F7A1F',
  exitoFondo: '#E3F3D2',
  aviso: '#FFF3D6',
  sobreAviso: '#6B4A00',
} as const;

// Etiquetas pastel por categoría, como en las vistas (fondo y texto)
export const coloresCategoria = {
  azul: { fondo: '#CFE6F7', texto: '#1F4F73' },
  amarillo: { fondo: '#FBE7B3', texto: '#6B4A00' },
  rosa: { fondo: '#F9D2E1', texto: '#7A2048' },
  lila: { fondo: '#E6DAFA', texto: '#4B2F86' },
  verde: { fondo: '#D6F1DF', texto: '#1E6240' },
  durazno: { fondo: '#FDDCCB', texto: '#8A3B12' },
  gris: { fondo: '#ECE7EA', texto: '#5A4A55' },
} as const;
