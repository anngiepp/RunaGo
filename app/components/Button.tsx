import { ComponentProps } from 'react';
import { ActivityIndicator, Pressable, StyleProp, StyleSheet, Text, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, degradados, radius, shadows, spacing, text } from '@/theme';

// primario: verde con brillo · secundario: blanco · contorno: blanco con borde · texto: solo texto
// peligro: rojo suave (eliminar) · premium: naranja (mejorar plan) · azul: administración
type Variante = 'primario' | 'secundario' | 'contorno' | 'texto' | 'peligro' | 'premium' | 'azul';

type Props = {
  titulo: string;
  onPress?: () => void;
  variante?: Variante;
  cargando?: boolean;
  deshabilitado?: boolean;
  iconoDerecha?: ComponentProps<typeof Ionicons>['name'];
  iconoIzquierda?: ComponentProps<typeof Ionicons>['name'];
  style?: StyleProp<ViewStyle>;
};

const colorTexto: Record<Variante, string> = {
  primario: colors.sobreVerde,
  secundario: colors.texto,
  contorno: colors.texto,
  texto: colors.primario,
  peligro: colors.error,
  premium: colors.sobreNaranja,
  azul: colors.blanco,
};

export function Button({
  titulo,
  onPress,
  variante = 'primario',
  cargando = false,
  deshabilitado = false,
  iconoDerecha,
  iconoIzquierda,
  style,
}: Props) {
  const inactivo = deshabilitado || cargando;
  const color = colorTexto[variante];

  return (
    <Pressable
      onPress={onPress}
      disabled={inactivo}
      accessibilityRole="button"
      accessibilityState={{ disabled: inactivo, busy: cargando }}
      style={({ pressed }) => [
        styles.base,
        styles[variante],
        variante === 'primario' && degradados.verde,
        variante === 'primario' && !inactivo && shadows.verde,
        variante === 'premium' && degradados.naranja,
        variante === 'premium' && !inactivo && shadows.naranja,
        variante === 'azul' && degradados.azul,
        (variante === 'secundario' || variante === 'contorno') && shadows.suave,
        pressed && styles.presionado,
        deshabilitado && styles.deshabilitado,
        style,
      ]}
    >
      {cargando ? (
        <ActivityIndicator color={color} />
      ) : (
        <>
          {iconoIzquierda ? <Ionicons name={iconoIzquierda} size={18} color={color} /> : null}
          <Text style={[text.boton, { color }]}>{titulo}</Text>
          {iconoDerecha ? <Ionicons name={iconoDerecha} size={18} color={color} /> : null}
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  primario: {
    backgroundColor: colors.verde,
    borderWidth: 1,
    borderColor: 'rgba(110, 170, 50, 0.45)',
  },
  premium: {
    backgroundColor: colors.naranja,
    borderWidth: 1,
    borderColor: 'rgba(214, 140, 50, 0.45)',
  },
  azul: {
    backgroundColor: colors.azul,
    borderWidth: 1,
    borderColor: 'rgba(91, 127, 166, 0.5)',
    boxShadow: '0px 6px 16px rgba(91, 127, 166, 0.35)',
  },
  secundario: {
    backgroundColor: colors.superficie,
  },
  contorno: {
    backgroundColor: colors.superficie,
    borderWidth: 1,
    borderColor: colors.bordeInput,
  },
  peligro: {
    backgroundColor: colors.errorFondo,
  },
  texto: {
    backgroundColor: 'transparent',
    paddingHorizontal: spacing.sm,
  },
  presionado: {
    transform: [{ scale: 0.98 }],
  },
  deshabilitado: {
    opacity: 0.5,
  },
});
