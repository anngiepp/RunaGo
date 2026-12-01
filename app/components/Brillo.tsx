import { StyleSheet, View } from 'react-native';
import { fondoCss } from '@/theme';

// Reflejo blanco de la mitad de arriba (botones, mosaicos y orbes). El padre necesita overflow hidden
export function Brillo({ alto = '48%', redondo = false }: { alto?: `${number}%`; redondo?: boolean }) {
  return (
    <View
      pointerEvents="none"
      style={[styles.brillo, { height: alto }, redondo && styles.redondo, fondoCss('linear-gradient(180deg, rgba(255,255,255,0.9), rgba(255,255,255,0.05))')]}
    />
  );
}

const styles = StyleSheet.create({
  brillo: {
    position: 'absolute',
    left: '6%',
    right: '6%',
    top: 2,
    borderRadius: 999,
  },
  redondo: {
    left: '18%',
    right: '18%',
    top: '6%',
  },
});
