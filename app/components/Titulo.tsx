import { ReactNode } from 'react';
import { StyleProp, StyleSheet, Text, TextStyle, View } from 'react-native';
import { fondoCss, fonts, textoAcento, type NombreAcento } from '@/theme';

type Props = {
  texto: string;
  acento?: string; // palabra clave con degradado, como "plan" en "Encuentra tu plan"
  color?: NombreAcento;
  tamano?: number | 'xl' | 'lg' | 'md';
  despues?: string; // texto que sigue a la palabra clave ("¡Ya eres Premium!")
  saltoAntes?: boolean;
  style?: StyleProp<TextStyle>;
  // Se mantienen por compatibilidad con pantallas viejas
  colorAcento?: string;
};

// Título grueso de cada vista: la palabra clave lleva el degradado del color de la vista y un destello ✦
export function Titulo({ texto, acento, color = 'rojo', tamano: t = 27, despues, saltoAntes = false, style }: Props) {
  const tamano = t === 'xl' ? 30 : t === 'lg' ? 27 : t === 'md' ? 19 : t;
  return (
    <Text
      style={[styles.titulo, { fontSize: tamano, lineHeight: tamano * 1.12 }, style]}
      accessibilityRole="header"
    >
      {texto}
      {acento ? (
        <>
          {saltoAntes ? '\n' : ' '}
          <Text style={textoAcento(color)}>{acento}</Text>
          {despues ?? ''}
          <Text style={[styles.destello, { fontSize: tamano * 0.42 }]}> ✦</Text>
        </>
      ) : null}
    </Text>
  );
}

// Encabezado de sección con la bolita verde brillante ("Recomendados para ti")
export function TituloSeccion({ texto, derecha, tamano = 17 }: { texto: string; derecha?: ReactNode; tamano?: number }) {
  return (
    <View style={styles.seccion}>
      <Bolita />
      <Text style={[styles.textoSeccion, { fontSize: tamano }]} accessibilityRole="header">
        {texto}
      </Text>
      {derecha}
    </View>
  );
}

export function Bolita({ tamano = 16 }: { tamano?: number }) {
  return (
    <View
      style={[
        styles.bolita,
        { width: tamano, height: tamano, borderRadius: tamano / 2 },
        fondoCss('radial-gradient(circle at 35% 30%, #FFFFFF, #86D65A 40%, #3F9E1E)'),
      ]}
    />
  );
}

const styles = StyleSheet.create({
  titulo: {
    fontFamily: fonts.extrabold,
    letterSpacing: -0.6,
    color: '#3A2E39',
  },
  destello: {
    color: '#F2C94C',
    textAlignVertical: 'top',
  },
  seccion: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  textoSeccion: { flex: 1, fontFamily: fonts.extrabold, color: '#3A2E39' },
  bolita: {
    backgroundColor: '#5FBE2E',
    boxShadow: '0px 0px 8px rgba(110, 200, 70, 0.6)',
  },
});
