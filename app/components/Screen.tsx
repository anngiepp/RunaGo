import { ReactNode } from 'react';
import { ScrollView, StyleProp, StyleSheet, View, ViewStyle } from 'react-native';
import { Edge, SafeAreaView } from 'react-native-safe-area-context';
import { useEsMovil } from '@/hooks/useEsMovil';
import { layout, spacing, type NombreFondo } from '@/theme';
import { ALTO_BARRA_MOVIL, ALTO_BARRA_WEB } from './BarraPestanas';
import { Aparecer } from './Animaciones';
import { Fondo, type Burbuja } from './Fondo';

type Props = {
  children: ReactNode;
  scroll?: boolean;
  bordes?: Edge[];
  tono?: NombreFondo;
  burbujas?: Burbuja[];
  anchoMaximo?: number;
  centrado?: boolean;
  pestanas?: boolean; // deja libre el espacio de la barra flotante (arriba en web, abajo en el celular)
  estiloContenido?: StyleProp<ViewStyle>;
  // Se mantienen por compatibilidad con pantallas viejas
  fondo?: 'fondo' | 'crema' | 'blanco';
  degradado?: 'fondo' | 'azul';
};

// Pantalla con el fondo de su vista (degradado, aurora y burbujas) y el contenido centrado
export function Screen({
  children,
  scroll = true,
  bordes = ['top'],
  tono,
  burbujas,
  anchoMaximo = layout.anchoMaximo,
  centrado = false,
  pestanas = false,
  estiloContenido,
  degradado,
}: Props) {
  const esMovil = useEsMovil();
  const fondo = tono ?? (degradado === 'azul' ? 'plata' : 'crema');
  const espacio = pestanas
    ? esMovil
      ? { paddingBottom: ALTO_BARRA_MOVIL + 16 }
      : { paddingTop: ALTO_BARRA_WEB + 14 }
    : null;

  // La pantalla entra aclarándose
  const contenido = (
    <Aparecer
      visible
      soloOpacidad
      style={[
        styles.contenido,
        { maxWidth: esMovil ? anchoMaximo : Math.min(anchoMaximo, layout.anchoWeb) },
        !scroll && styles.lleno,
        espacio,
        estiloContenido,
      ]}
    >
      {children}
    </Aparecer>
  );

  return (
    <View style={styles.pantalla}>
      <Fondo tono={fondo} burbujas={burbujas} />
      <SafeAreaView style={styles.pantalla} edges={bordes}>
        {scroll ? (
          <ScrollView
            contentContainerStyle={[styles.scroll, centrado && styles.centrado]}
            keyboardShouldPersistTaps="handled"
          >
            {contenido}
          </ScrollView>
        ) : (
          contenido
        )}
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  scroll: { flexGrow: 1 },
  centrado: { justifyContent: 'center' },
  contenido: {
    width: '100%',
    alignSelf: 'center',
    padding: spacing.md,
    gap: spacing.md,
  },
  lleno: { flex: 1 },
});
