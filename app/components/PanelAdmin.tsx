import { ComponentProps, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { primerNombre } from '@/lib/formato';
import { colors, degradados, fonts, radius, shadows, spacing, text } from '@/theme';
import { AdminEventos } from './AdminEventos';
import { AdminResumen } from './AdminResumen';
import { AdminUsuarios } from './AdminUsuarios';
import { Button } from './Button';
import { Logo } from './Logo';
import { Titulo } from './Titulo';
import { SoloEscritorio } from './SoloEscritorio';

type Seccion = 'resumen' | 'usuarios' | 'eventos';
type NombreIcono = ComponentProps<typeof Ionicons>['name'];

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

  const secciones: { valor: Seccion; etiqueta: string; icono: NombreIcono; titulo: string }[] = [
    { valor: 'resumen', etiqueta: 'Resumen', icono: 'grid-outline', titulo: 'Resumen de' },
    { valor: 'usuarios', etiqueta: 'Usuarios', icono: 'people-outline', titulo: 'Usuarios de' },
    { valor: 'eventos', etiqueta: 'Eventos', icono: 'calendar-outline', titulo: 'Eventos de' },
  ];
  const actual = secciones.find((item) => item.valor === seccion) ?? secciones[0];

  // Como la vista web: barra lateral fija y el contenido a la derecha
  return (
    <SafeAreaView style={[styles.pantalla, degradados.fondoAzul]} edges={['top', 'bottom']}>
      <View style={[styles.lateral, shadows.dura]}>
        <Logo />
        <View style={styles.chipAdmin}>
          <Ionicons name="shield-checkmark-outline" size={13} color="#3E5F86" />
          <Text style={styles.textoChip}>Administración</Text>
        </View>
        <View style={styles.menu} accessibilityRole="radiogroup">
          {secciones.map((item) => {
            const activa = item.valor === seccion;
            return (
              <Pressable
                key={item.valor}
                onPress={() => setSeccion(item.valor)}
                accessibilityRole="radio"
                accessibilityState={{ checked: activa }}
                accessibilityLabel={item.etiqueta}
                style={[styles.item, activa && [degradados.verde, shadows.verde]]}
              >
                <Ionicons
                  name={item.icono}
                  size={18}
                  color={activa ? colors.sobreVerde : colors.texto}
                />
                <Text style={[styles.textoItem, activa && { color: colors.sobreVerde }]}>
                  {item.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.pieLateral}>
          <View style={[styles.cuenta, shadows.suave]}>
            <Text style={text.subtitulo} numberOfLines={1}>
              {usuario?.nombre}
            </Text>
            <Text style={text.cuerpoSm} numberOfLines={1}>
              {usuario?.correo}
            </Text>
          </View>
          <Pressable
            onPress={salir}
            accessibilityRole="button"
            accessibilityLabel="Cerrar sesión"
            style={styles.salir}
          >
            <Ionicons name="log-out-outline" size={18} color={colors.error} />
            <Text style={styles.textoSalir}>Cerrar sesión</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.contenido}>
        <View>
          <Titulo texto={actual.titulo} acento="RunaGo" colorAcento={colors.azul} tamano="xl" />
          <Text style={[text.cuerpo, styles.suave]}>
            Hola, {primerNombre(usuario?.nombre ?? '')}. Así va la comunidad.
          </Text>
        </View>
        {seccion === 'resumen' ? <AdminResumen /> : null}
        {seccion === 'usuarios' ? <AdminUsuarios /> : null}
        {seccion === 'eventos' ? <AdminEventos /> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    flexDirection: 'row',
    gap: spacing.lg,
    padding: spacing.lg,
  },
  lateral: {
    width: 240,
    padding: spacing.lg,
    gap: spacing.md,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  chipAdmin: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingVertical: 4,
    paddingHorizontal: spacing.sm + 2,
    borderRadius: 999,
    backgroundColor: '#DCE6F2',
  },
  textoChip: {
    fontFamily: fonts.extrabold,
    fontSize: 12,
    color: '#3E5F86',
  },
  menu: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm + 2,
    paddingVertical: spacing.sm + 4,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
  },
  textoItem: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.texto,
  },
  pieLateral: {
    marginTop: 'auto',
    gap: spacing.md,
  },
  cuenta: {
    padding: spacing.md,
    borderRadius: radius.md,
    backgroundColor: colors.superficie,
    gap: 2,
  },
  salir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: spacing.sm,
  },
  textoSalir: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.error,
  },
  flex: {
    flex: 1,
  },
  contenido: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  suave: {
    color: colors.textoMedio,
    marginTop: 4,
  },
});
