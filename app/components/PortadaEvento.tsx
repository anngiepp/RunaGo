import { Image, Platform, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colorDeCategoria } from '@/lib/categorias';
import { iconoDeInteres } from '@/lib/iconos';

type Props = {
  imagenUrl: string | null;
  categoria: string;
  style?: StyleProp<ViewStyle>;
  tamanoIcono?: number;
};

// Si el evento no tiene imagen, muestra un fondo pastel de su categoría con su ícono (no una foto inventada)
export function PortadaEvento({ imagenUrl, categoria, style, tamanoIcono = 30 }: Props) {
  const color = colorDeCategoria(categoria);
  const degradado = `linear-gradient(140deg, ${color.fondo} 0%, #FFFFFF 140%)`;
  return (
    <View
      style={[
        styles.portada,
        { backgroundColor: color.fondo },
        (Platform.OS === 'web'
          ? { backgroundImage: degradado }
          : { experimental_backgroundImage: degradado }) as ViewStyle,
        style,
      ]}
    >
      {imagenUrl ? (
        <Image source={{ uri: imagenUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
      ) : (
        <View
          style={[
            styles.icono,
            {
              width: tamanoIcono * 1.9,
              height: tamanoIcono * 1.9,
              borderRadius: tamanoIcono * 0.6,
            },
          ]}
        >
          <Ionicons name={iconoDeInteres(categoria)} size={tamanoIcono} color={color.texto} />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  portada: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  icono: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.75)',
    boxShadow: '0px 4px 12px rgba(58, 46, 57, 0.08)',
  },
});
