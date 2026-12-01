import { StyleSheet, Text, View } from 'react-native';
import { colors, fonts } from '@/theme';

export function Logo({ tamano = 24, color = colors.texto }: { tamano?: number; color?: string }) {
  return (
    <View style={styles.fila} accessibilityRole="header" accessibilityLabel="RunaGo">
      <Text style={[styles.texto, { fontSize: tamano, lineHeight: tamano * 1.2, color }]}>
        RunaGo
      </Text>
      <View style={styles.punto} />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  texto: {
    fontFamily: fonts.titulo,
    letterSpacing: -0.5,
  },
  punto: {
    width: 9,
    height: 9,
    marginTop: 6,
    borderRadius: 5,
    backgroundColor: colors.verde,
    boxShadow: 'inset -1px -2px 2px rgba(60, 120, 20, 0.45)',
  },
});
