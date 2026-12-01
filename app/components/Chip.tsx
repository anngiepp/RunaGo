import { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colorDeCategoria } from '@/lib/categorias';
import { colors, fonts, radius, shadows, spacing } from '@/theme';

type Props = {
  etiqueta: string;
  seleccionado?: boolean;
  onPress?: () => void;
  icono?: ComponentProps<typeof Ionicons>['name'];
};

// Píldora blanca; elegida queda en durazno (como los filtros activos de las vistas)
export function Chip({ etiqueta, seleccionado = false, onPress, icono }: Props) {
  const color = colorDeCategoria(etiqueta);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      style={[styles.chip, shadows.suave, seleccionado && styles.seleccionado]}
    >
      {icono ? (
        <Ionicons
          name={icono}
          size={15}
          color={seleccionado ? colors.sobreNaranja : color.texto}
          style={[styles.icono, { backgroundColor: seleccionado ? '#FFE8C2' : color.fondo }]}
        />
      ) : null}
      <Text style={[styles.texto, seleccionado && styles.textoSeleccionado]}>{etiqueta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
    minHeight: 38,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md - 2,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.superficie,
  },
  seleccionado: {
    backgroundColor: colors.naranjaSuave,
    borderColor: '#FFC977',
  },
  icono: {
    padding: 4,
    borderRadius: 8,
    overflow: 'hidden',
  },
  texto: {
    fontFamily: fonts.extrabold,
    fontSize: 14,
    color: colors.texto,
  },
  textoSeleccionado: {
    color: colors.sobreNaranja,
  },
});
