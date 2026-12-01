import { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colorDeCategoria } from '@/lib/categorias';
import { colors, degradados, fonts, shadows } from '@/theme';

type Props = {
  etiqueta: string;
  icono: ComponentProps<typeof Ionicons>['name'];
  seleccionado?: boolean;
  onPress: () => void;
};

// Cuadro grande de categoría de Explorar (ícono en un cuadrado de color y el nombre abajo)
export function MosaicoCategoria({ etiqueta, icono, seleccionado = false, onPress }: Props) {
  const color = colorDeCategoria(etiqueta);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: seleccionado }}
      style={styles.mosaico}
    >
      <View
        style={[
          styles.cuadro,
          { backgroundColor: color.fondo },
          shadows.suave,
          seleccionado && [styles.elegido, degradados.verde],
        ]}
      >
        <View style={styles.circulo}>
          <Ionicons name={icono} size={22} color={seleccionado ? colors.sobreVerde : color.texto} />
        </View>
      </View>
      <Text style={styles.texto} numberOfLines={1}>
        {etiqueta}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mosaico: {
    width: 72,
    alignItems: 'center',
    gap: 6,
  },
  cuadro: {
    width: 64,
    height: 64,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255, 255, 255, 0.9)',
  },
  elegido: {
    borderColor: colors.primario,
  },
  circulo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.55)',
  },
  texto: {
    fontFamily: fonts.bold,
    fontSize: 12,
    color: colors.texto,
  },
});
