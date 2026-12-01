import { StyleSheet, Text, View } from 'react-native';
import { colors, fondoCss, fonts } from '@/theme';

// "RunaGo" con la bolita verde brillante
export function Logo({ tamano = 23, color = colors.texto }: { tamano?: number; color?: string }) {
  const punto = Math.round(tamano * 0.43);
  return (
    <View style={styles.fila} accessibilityRole="header" accessibilityLabel="RunaGo">
      <Text style={[styles.texto, { fontSize: tamano, lineHeight: tamano * 1.25, color }]}>RunaGo</Text>
      <View
        style={[
          styles.punto,
          { width: punto, height: punto, borderRadius: punto / 2, marginTop: tamano * 0.3 },
          fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF, #A6E66A 45%, #4F9E22)'),
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center' },
  texto: { fontFamily: fonts.extrabold },
  punto: {
    marginLeft: 3,
    backgroundColor: '#7CC244',
    boxShadow: '0px 1px 3px rgba(79, 158, 34, 0.4)',
  },
});
