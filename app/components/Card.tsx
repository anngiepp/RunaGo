import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, radius, shadows, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  destacada?: boolean;
  fondo?: 'blanco' | 'crema';
  style?: StyleProp<ViewStyle>;
};

// Tarjeta blanca, muy redondeada y con sombra suave. "destacada" lleva un borde verde (plan actual, elegido)
export function Card({ children, destacada = false, fondo = 'blanco', style }: Props) {
  return (
    <View
      style={[
        styles.card,
        fondo === 'crema' && styles.crema,
        shadows.duraSm,
        destacada && styles.destacada,
        style,
      ]}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: colors.superficie,
    gap: spacing.sm,
  },
  crema: {
    backgroundColor: colors.aviso,
    borderColor: '#FBE3B0',
  },
  destacada: {
    borderWidth: 2,
    borderColor: colors.verde,
  },
});
