import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { colors, fonts, text } from '@/theme';

type Props = {
  texto: string;
  acento?: string; // palabra final en color, como "plan" en "Encuentra tu plan"
  colorAcento?: string;
  tamano?: 'xl' | 'lg' | 'md';
  style?: StyleProp<TextStyle>;
};

// Título de pantalla de las vistas: grueso, con la última palabra en color y un destello ✦
export function Titulo({
  texto,
  acento,
  colorAcento = colors.naranja,
  tamano = 'lg',
  style,
}: Props) {
  const base = tamano === 'xl' ? text.tituloXl : tamano === 'md' ? text.tituloMd : text.tituloLg;
  return (
    <Text style={[base, style]} accessibilityRole="header">
      {texto}
      {acento ? <Text style={[styles.acento, { color: colorAcento }]}> {acento}</Text> : null}
      <Text style={styles.destello}> ✦</Text>
    </Text>
  );
}

// Encabezado de sección con la bolita verde de las vistas ("Recomendados para ti")
export function TituloSeccion({ texto, derecha }: { texto: string; derecha?: React.ReactNode }) {
  return (
    <View style={styles.seccion}>
      <View style={styles.bolita} />
      <Text style={[text.tituloMd, styles.flex]} accessibilityRole="header">
        {texto}
      </Text>
      {derecha}
    </View>
  );
}

const styles = StyleSheet.create({
  acento: {
    fontFamily: fonts.titulo,
  },
  destello: {
    fontSize: 12,
    color: '#F2B544',
    textAlignVertical: 'top',
  },
  seccion: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bolita: {
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: colors.verde,
    boxShadow: 'inset -2px -3px 3px rgba(60, 120, 20, 0.45), 0px 2px 4px rgba(110, 170, 50, 0.35)',
  },
  flex: {
    flex: 1,
  },
});
