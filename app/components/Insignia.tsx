import { StyleSheet, Text, View } from 'react-native';
import { colorDeCategoria } from '@/lib/categorias';
import { colors, coloresCategoria, fonts, radius, spacing } from '@/theme';

// Etiqueta pastel. El color sale del texto: categoría, estado o plan
function colorDe(texto: string) {
  const t = texto.toLowerCase();
  if (t.startsWith('oculto') || t === 'desactivado' || t === 'hoy') {
    return { fondo: colors.errorFondo, texto: colors.error };
  }
  if (t === 'publicado' || t === 'activo' || t === 'actual') return coloresCategoria.verde;
  if (t.startsWith('un día')) return coloresCategoria.verde;
  if (t.startsWith('semana')) return coloresCategoria.lila;
  if (t.startsWith('plan') || t === 'ya pasó') return coloresCategoria.gris;
  if (t === 'administrador' || t === 'organizador' || t === 'explorador') {
    return coloresCategoria.azul;
  }
  return colorDeCategoria(texto);
}

export function Insignia({ texto, centrada = false }: { texto: string; centrada?: boolean }) {
  const color = colorDe(texto);
  return (
    <View style={[styles.insignia, { backgroundColor: color.fondo }, centrada && styles.centrada]}>
      <Text style={[styles.texto, { color: color.texto }]}>{texto}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  insignia: {
    alignSelf: 'flex-start',
    paddingVertical: 3,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: radius.pill,
  },
  centrada: {
    alignSelf: 'center',
  },
  texto: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    lineHeight: 16,
  },
});
