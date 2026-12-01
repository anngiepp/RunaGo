import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { primerNombre } from '@/lib/formato';
import { spacing, text } from '@/theme';
import { AdminEventos } from './AdminEventos';
import { AdminResumen } from './AdminResumen';
import { AdminUsuarios } from './AdminUsuarios';
import { Button } from './Button';
import { Logo } from './Logo';
import { Screen } from './Screen';
import { Segmentado } from './Segmentado';
import { SoloEscritorio } from './SoloEscritorio';

type Seccion = 'resumen' | 'usuarios' | 'eventos';

// Panel del administrador: resumen, usuarios y eventos
export function PanelAdmin() {
  const { usuario, cerrarSesion } = useAuth();
  const esMovil = useEsMovil();
  const [seccion, setSeccion] = useState<Seccion>('resumen');

  // Al salir vuelve a su propio acceso, no al login normal
  async function salir() {
    await cerrarSesion();
    router.replace('/admin');
  }

  // Sin versión para celular
  if (esMovil) {
    return (
      <SoloEscritorio>
        <Button titulo="Cerrar sesión" variante="contorno" onPress={salir} />
      </SoloEscritorio>
    );
  }

  return (
    <Screen anchoMaximo={esMovil ? undefined : 980} bordes={['top', 'bottom']}>
      <View style={styles.cabecera}>
        <Logo />
        <Button titulo="Cerrar sesión" variante="texto" onPress={salir} />
      </View>
      <Text style={text.tituloLg}>Administración</Text>
      <Text style={text.cuerpo}>Hola, {primerNombre(usuario?.nombre ?? '')}.</Text>
      <Segmentado
        opciones={[
          { valor: 'resumen', etiqueta: 'Resumen', icono: 'stats-chart-outline' },
          { valor: 'usuarios', etiqueta: 'Usuarios', icono: 'people-outline' },
          { valor: 'eventos', etiqueta: 'Eventos', icono: 'calendar-outline' },
        ]}
        valor={seccion}
        onCambiar={setSeccion}
      />
      {seccion === 'resumen' ? <AdminResumen /> : null}
      {seccion === 'usuarios' ? <AdminUsuarios /> : null}
      {seccion === 'eventos' ? <AdminEventos /> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  cabecera: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
});
