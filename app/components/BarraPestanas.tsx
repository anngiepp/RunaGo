import { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useEsMovil } from '@/hooks/useEsMovil';
import { colors, degradados, fonts, radius, shadows, spacing } from '@/theme';
import { Logo } from './Logo';

type NombreIcono = ComponentProps<typeof Ionicons>['name'];
type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const iconos: Record<string, NombreIcono> = {
  index: 'home-outline',
  buscar: 'search-outline',
  rutas: 'trail-sign-outline',
  plan: 'bookmark-outline',
  perfil: 'person-outline',
};

// Avatar redondo de las vistas (sin foto todavía: solo el ícono)
export function Avatar({ tamano = 44, onPress }: { tamano?: number; onPress?: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel="Ir a mi perfil"
      style={[
        styles.avatar,
        degradados.rosa,
        shadows.suave,
        { width: tamano, height: tamano, borderRadius: tamano / 2 },
      ]}
    >
      <Ionicons name="person" size={tamano * 0.5} color={colors.blanco} />
    </Pressable>
  );
}

// Celular: barra flotante abajo. Web: barra superior con logo, pestañas, favoritos y perfil
export function BarraPestanas({ state, descriptors, navigation }: BottomTabBarProps) {
  const esMovil = useEsMovil();
  const insets = useSafeAreaInsets();

  function ir(indice: number) {
    const ruta = state.routes[indice];
    const evento = navigation.emit({ type: 'tabPress', target: ruta.key, canPreventDefault: true });
    if (state.index !== indice && !evento.defaultPrevented) navigation.navigate(ruta.name);
  }

  const pestanas = state.routes.map((ruta, indice) => ({
    ruta,
    indice,
    titulo: String(descriptors[ruta.key].options.title ?? ruta.name),
    activa: state.index === indice,
  }));

  if (esMovil) {
    return (
      <View style={[styles.contenedorMovil, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View style={[styles.barraMovil, shadows.dura]}>
          {pestanas.map(({ ruta, indice, titulo, activa }) => (
            <Pressable
              key={ruta.key}
              onPress={() => ir(indice)}
              accessibilityRole="tab"
              accessibilityState={{ selected: activa }}
              accessibilityLabel={titulo}
              style={styles.pestanaMovil}
            >
              <View
                style={[styles.circulo, activa ? [degradados.verde, shadows.verde] : shadows.suave]}
              >
                <Ionicons
                  name={iconos[ruta.name] ?? 'ellipse-outline'}
                  size={20}
                  color={activa ? colors.sobreVerde : colors.texto}
                />
              </View>
              <Text style={[styles.etiquetaMovil, activa && styles.etiquetaActiva]}>{titulo}</Text>
            </Pressable>
          ))}
        </View>
      </View>
    );
  }

  const perfil = pestanas.find((p) => p.ruta.name === 'perfil');
  return (
    <View style={styles.contenedorWeb}>
      <View style={[styles.barraWeb, shadows.duraSm]}>
        <Logo tamano={24} />
        <View style={styles.centroWeb}>
          {pestanas
            .filter((p) => p.ruta.name !== 'perfil')
            .map(({ ruta, indice, titulo, activa }) => (
              <Pressable
                key={ruta.key}
                onPress={() => ir(indice)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                style={[styles.pestanaWeb, activa && [degradados.verde, shadows.verde]]}
              >
                <Ionicons
                  name={iconos[ruta.name] ?? 'ellipse-outline'}
                  size={17}
                  color={activa ? colors.sobreVerde : colors.textoMedio}
                />
                <Text style={[styles.etiquetaWeb, activa && { color: colors.sobreVerde }]}>
                  {titulo}
                </Text>
              </Pressable>
            ))}
        </View>
        <View style={styles.derechaWeb}>
          <Pressable
            onPress={() => router.push('/favoritos')}
            accessibilityRole="button"
            accessibilityLabel="Mis favoritos"
            style={[styles.botonRedondo, shadows.suave]}
          >
            <Ionicons name="heart-outline" size={20} color={colors.rosaOscuro} />
          </Pressable>
          {perfil ? <Avatar onPress={() => ir(perfil.indice)} /> : null}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedorMovil: {
    paddingHorizontal: spacing.sm + 4,
    paddingTop: spacing.xs,
    backgroundColor: colors.fondoMenta,
  },
  barraMovil: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingVertical: spacing.sm + 2,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  pestanaMovil: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  circulo: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.superficie,
  },
  etiquetaMovil: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.textoSuave,
  },
  etiquetaActiva: {
    fontFamily: fonts.extrabold,
    color: colors.sobreVerde,
  },
  contenedorWeb: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.xs,
    backgroundColor: '#FFF7E5',
  },
  barraWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
    paddingVertical: spacing.sm + 2,
    paddingHorizontal: spacing.lg,
    borderRadius: 28,
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
  },
  centroWeb: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  pestanaWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: spacing.md + 2,
    borderRadius: radius.pill,
  },
  etiquetaWeb: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.textoMedio,
  },
  derechaWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  botonRedondo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.superficie,
  },
  avatar: {
    alignItems: 'center',
    justifyContent: 'center',
  },
});
