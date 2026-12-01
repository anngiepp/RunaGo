import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
} from '@expo-google-fonts/nunito';
import type { TextStyle } from 'react-native';
import { colors } from './colors';

export const fuentesACargar = {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  Nunito_900Black,
};

// Las vistas usan una sola letra redondeada: títulos muy gruesos y la palabra de acento en naranja
export const fonts = {
  titulo: 'Nunito_900Black',
  tituloCursiva: 'Nunito_900Black',
  regular: 'Nunito_400Regular',
  semibold: 'Nunito_600SemiBold',
  bold: 'Nunito_700Bold',
  extrabold: 'Nunito_800ExtraBold',
} as const;

export const text = {
  tituloXl: {
    fontFamily: fonts.titulo,
    fontSize: 30,
    lineHeight: 36,
    letterSpacing: -0.6,
    color: colors.texto,
  },
  tituloLg: {
    fontFamily: fonts.titulo,
    fontSize: 26,
    lineHeight: 32,
    letterSpacing: -0.4,
    color: colors.texto,
  },
  tituloMd: {
    fontFamily: fonts.extrabold,
    fontSize: 19,
    lineHeight: 25,
    letterSpacing: -0.2,
    color: colors.texto,
  },
  acento: { fontFamily: fonts.titulo, color: colors.naranja, letterSpacing: -0.4 },
  subtitulo: { fontFamily: fonts.extrabold, fontSize: 16, lineHeight: 22, color: colors.texto },
  cuerpoLg: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 24, color: colors.texto },
  cuerpo: { fontFamily: fonts.semibold, fontSize: 14, lineHeight: 21, color: colors.texto },
  cuerpoSm: { fontFamily: fonts.semibold, fontSize: 12, lineHeight: 17, color: colors.textoSuave },
  etiqueta: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    lineHeight: 16,
    letterSpacing: 0.6,
    textTransform: 'uppercase',
    color: colors.textoSuave,
  },
  boton: { fontFamily: fonts.extrabold, fontSize: 15, lineHeight: 20 },
} satisfies Record<string, TextStyle>;
