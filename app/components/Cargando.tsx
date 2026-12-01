import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { fonts, vidrio } from '@/theme';

// Píldora de vidrio con el aviso de carga ("Buscando planes cerca de ti…")
export function Cargando({ mensaje }: { mensaje?: string }) {
  return (
    <View style={styles.contenedor} accessibilityRole="progressbar" accessibilityLabel={mensaje ?? 'Cargando'}>
      <View style={[styles.pildora, vidrio]}>
        <ActivityIndicator size="small" color="#5EA832" />
        <Text style={styles.texto}>{mensaje ?? 'Cargando…'}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  pildora: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingVertical: 10, paddingHorizontal: 18, borderRadius: 999 },
  texto: { fontFamily: fonts.extrabold, fontSize: 13, color: '#3A2E39' },
});
