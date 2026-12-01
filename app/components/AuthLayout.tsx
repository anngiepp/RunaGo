import { ReactNode } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Logo } from './Logo';
import { PieWeb } from './PieWeb';
import { useEsMovil } from '@/hooks/useEsMovil';
import { colors, shadows, spacing } from '@/theme';

type Props = {
  children: ReactNode;
  onVolver?: () => void;
  pie?: ReactNode;
  fondo?: string;
  cabecera?: ReactNode;
  centrar?: boolean;
  tono?: Tono;
};

type Tono = 'cielo' | 'durazno' | 'lila' | 'crema';

// Fondos con degradado de las vistas de acceso: cielo (login), durazno (registro), lila (intereses)
const fondos: Record<Tono, string> = {
  cielo: 'linear-gradient(180deg, #CFE8F8 0%, #EAF3FB 40%, #F1E9FB 100%)',
  durazno: 'linear-gradient(180deg, #FFE9DA 0%, #FFF4EA 45%, #EAF6DD 100%)',
  lila: 'linear-gradient(180deg, #EEF4FF 0%, #F6F2FF 50%, #EEF7E6 100%)',
  crema: 'linear-gradient(180deg, #FFF7E5 0%, #FFF8EC 45%, #EFF6E3 100%)',
};

function degradado(tono: Tono) {
  return (
    Platform.OS === 'web'
      ? { backgroundImage: fondos[tono] }
      : { experimental_backgroundImage: fondos[tono] }
  ) as ViewStyle;
}

// Marco de las pantallas de acceso: barra superior, contenido y, en web, el pie de página
export function AuthLayout({
  children,
  onVolver,
  pie,
  fondo = colors.fondo,
  cabecera,
  centrar = false,
  tono = 'crema',
}: Props) {
  const esMovil = useEsMovil();

  const volver = onVolver ? (
    <Pressable
      onPress={onVolver}
      accessibilityRole="button"
      accessibilityLabel="Volver"
      style={[styles.circulo, shadows.suave]}
      hitSlop={8}
    >
      <Ionicons name="arrow-back" size={20} color={colors.texto} />
    </Pressable>
  ) : null;

  const barra = cabecera ?? (
    <View style={[styles.barra, !esMovil && styles.barraEscritorio]}>
      <View style={styles.lado}>{volver}</View>
      <Logo tamano={24} />
      <View style={styles.lado} />
    </View>
  );

  return (
    <SafeAreaView
      style={[styles.pantalla, { backgroundColor: fondo }, degradado(tono)]}
      edges={['top', 'bottom']}
    >
      {barra}
      <ScrollView
        contentContainerStyle={[styles.scroll, centrar && styles.centrado]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={!centrar && styles.contenido}>{children}</View>
        {esMovil || centrar ? null : <PieWeb />}
      </ScrollView>
      {!esMovil && centrar ? <PieWeb /> : null}
      {pie && esMovil ? <View style={styles.pie}>{pie}</View> : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
  },
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 4,
  },
  barraEscritorio: {
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.sm + 4,
    minHeight: 60,
  },
  lado: {
    flex: 1,
  },
  circulo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.superficie,
  },
  scroll: {
    flexGrow: 1,
  },
  contenido: {
    flex: 1,
  },
  centrado: {
    justifyContent: 'center',
  },
  pie: {
    padding: spacing.md,
    gap: spacing.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.7)',
  },
});
