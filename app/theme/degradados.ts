import { Platform, type ViewStyle } from 'react-native';

// Degradado CSS: en web va como backgroundImage y en Android con el soporte nativo de React Native
function degradado(css: string): ViewStyle {
  return (
    Platform.OS === 'web' ? { backgroundImage: css } : { experimental_backgroundImage: css }
  ) as ViewStyle;
}

export const degradados = {
  // Botón principal verde con brillo arriba
  verde: degradado('linear-gradient(180deg, #CDEB9F 0%, #A6D86B 45%, #8CC651 100%)'),
  naranja: degradado('linear-gradient(180deg, #FFD58A 0%, #F7B969 50%, #EE9F45 100%)'),
  azul: degradado('linear-gradient(180deg, #A9C4E3 0%, #7FA1C9 55%, #5B7FA6 100%)'),
  rosa: degradado('linear-gradient(180deg, #F8C9D6 0%, #F1AEC0 100%)'),
  // Fondo de las pantallas: crema arriba y menta abajo
  fondo: degradado('linear-gradient(180deg, #FFF7E5 0%, #FFF8EC 45%, #EFF6E3 100%)'),
  fondoAzul: degradado('linear-gradient(160deg, #EAF0F8 0%, #F4F6F9 50%, #EEF6E5 100%)'),
};
