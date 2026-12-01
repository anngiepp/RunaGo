import { Image, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { estiloDeCategoria } from '@/lib/categorias';
import { vertical } from '@/theme';
import { Icono } from './Icono';

type Props = {
  imagenUrl: string | null;
  categoria: string;
  style?: StyleProp<ViewStyle>;
  tamanoIcono?: number;
  gris?: boolean;
};

// Si el evento no tiene imagen, muestra el degradado de su categoría con su ícono (no una foto inventada)
export function PortadaEvento({ imagenUrl, categoria, style, tamanoIcono = 30, gris = false }: Props) {
  const cat = estiloDeCategoria(categoria);
  return (
    <View style={[styles.portada, vertical(cat.mosaico[0], cat.mosaico[1]), style]}>
      {imagenUrl ? (
        <View style={[StyleSheet.absoluteFill, gris && styles.gris]}>
          <Image source={{ uri: imagenUrl }} style={StyleSheet.absoluteFill} resizeMode="cover" />
        </View>
      ) : (
        <Icono nombre={cat.icono} tamano={tamanoIcono} color="#2F2A3A" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  portada: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    backgroundColor: '#EEE7EA',
  },
  gris: { filter: 'grayscale(0.6)' },
});
