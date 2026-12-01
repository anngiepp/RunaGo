import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, spacing, text } from '@/theme';

type Props = {
  etiqueta: string;
  marcado: boolean;
  onCambiar: (marcado: boolean) => void;
};

export function Checkbox({ etiqueta, marcado, onCambiar }: Props) {
  return (
    <Pressable
      onPress={() => onCambiar(!marcado)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
      style={styles.fila}
    >
      <View style={[styles.caja, marcado && styles.marcada]}>
        {marcado ? <Ionicons name="checkmark" size={16} color={colors.sobreVerde} /> : null}
      </View>
      <Text style={[text.cuerpo, styles.texto]}>{etiqueta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  caja: {
    width: 22,
    height: 22,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: colors.bordeInput,
    backgroundColor: colors.superficie,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marcada: {
    backgroundColor: colors.verde,
    borderColor: colors.verde,
  },
  texto: {
    flexShrink: 1,
  },
});
