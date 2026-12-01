import { Platform, useWindowDimensions } from 'react-native';
import { factorEscalaWeb } from '@/theme';
import { ANCHO_ESCRITORIO } from './useEsMovil';

// Medidas de la ventana tal como las ve el contenido. En web de escritorio la app se dibuja
// con la escala del tema (zoom), así que el ancho y alto útiles son un poco mayores
export function useVentana() {
  const { width, height } = useWindowDimensions();
  const escala =
    Platform.OS === 'web' && width >= ANCHO_ESCRITORIO ? factorEscalaWeb(width, height) : 1;
  return { width: width / escala, height: height / escala, escala };
}
