export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 40,
} as const;

// Las vistas usan esquinas muy redondeadas: campos de 16, tarjetas de 22 y botones en píldora
export const radius = {
  sm: 10,
  md: 16,
  lg: 22,
  pill: 999,
} as const;

export const layout = {
  anchoMaximo: 720,
  // Ancho máximo del contenido y de la barra superior en web (centrados)
  anchoWeb: 1280,
} as const;

// Escala única para web: las vistas web se diseñaron a 1366 x 768. En una ventana más chica
// todo (letras, botones, radios, espacios y tarjetas) se achica con el mismo factor
export const escalaWeb = {
  anchoDiseno: 1366,
  altoDiseno: 768,
  minima: 0.75,
} as const;

export function factorEscalaWeb(ancho: number, alto: number) {
  const factor = Math.min(ancho / escalaWeb.anchoDiseno, alto / escalaWeb.altoDiseno);
  return Math.round(Math.max(escalaWeb.minima, Math.min(1, factor)) * 100) / 100;
}
