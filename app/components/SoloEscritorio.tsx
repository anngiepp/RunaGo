import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, degradados, spacing, text } from '@/theme';
import { Card } from './Card';
import { Logo } from './Logo';
import { Screen } from './Screen';

// La administración no tiene versión para celular: solo se usa en una computadora
export function SoloEscritorio({ children }: { children?: React.ReactNode }) {
  return (
    <Screen centrado anchoMaximo={420} bordes={['top', 'bottom']}>
      <Logo />
      <Card style={styles.tarjeta}>
        <View style={[styles.icono, degradados.azul]}>
          <Ionicons name="desktop-outline" size={26} color={colors.blanco} />
        </View>
        <Text style={text.tituloMd}>Abre la administración en una computadora</Text>
        <Text style={[text.cuerpo, styles.suave]}>
          El panel de administración solo está disponible en la versión web, en una pantalla de
          escritorio.
        </Text>
        {children}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    padding: spacing.lg,
    gap: spacing.md,
    alignItems: 'center',
  },
  icono: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  suave: {
    color: colors.textoSuave,
    textAlign: 'center',
  },
});
