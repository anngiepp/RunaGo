import { ReactNode } from 'react';
import { StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { colors, spacing, vertical, vidrio } from '@/theme';

type Props = {
  children: ReactNode;
  destacada?: boolean;
  fondo?: 'blanco' | 'crema';
  style?: StyleProp<ViewStyle>;
};

// Tarjeta de vidrio de las vistas. "destacada" lleva el anillo verde (plan actual, elegido)
export function Card({ children, destacada = false, fondo = 'blanco', style }: Props) {
  return (
    <View
      style={[
        styles.card,
        vidrio,
        fondo === 'crema' && [vertical('#FFF6DC', '#FFE7A8'), styles.crema],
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
    borderRadius: 24,
    gap: spacing.sm,
  },
  crema: {
    backgroundColor: colors.aviso,
  },
  destacada: {
    boxShadow: '0px 0px 0px 2.5px #8EC94F, 0px 12px 28px rgba(150, 120, 120, 0.14)',
  },
});
