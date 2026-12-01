import { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { router, Tabs } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFavoritos } from '@/context/FavoritosContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fondoCss, fonts, layout, vertical, vidrio, type NombreIcono } from '@/theme';
import { AvatarManzana } from './AvatarManzana';
import { Brillo } from './Brillo';
import { Icono } from './Icono';
import { Logo } from './Logo';

type BottomTabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

const iconos: Record<string, NombreIcono> = {
  index: 'home',
  buscar: 'search',
  rutas: 'route',
  plan: 'plan',
  perfil: 'user',
};

// Alto que ocupan las barras flotantes: las pantallas lo dejan libre
export const ALTO_BARRA_WEB = 96;
export const ALTO_BARRA_MOVIL = 92;

// Mantiene el nombre anterior: ahora es la manzana de perfil
export function Avatar({ tamano = 52, onPress }: { tamano?: number; onPress?: () => void }) {
  return <AvatarManzana tamano={tamano} onPress={onPress} />;
}

// Orbe redondo de la barra de abajo (verde brillante cuando está activo)
export function Orbe({
  icono,
  activo,
  tamano = 36,
}: {
  icono: NombreIcono;
  activo: boolean;
  tamano?: number;
}) {
  return (
    <View
      style={[
        styles.orbe,
        { width: tamano, height: tamano, borderRadius: tamano / 2 },
        fondoCss(
          activo
            ? 'radial-gradient(circle at 50% 30%, #EAFBD0, #8EC94F 75%)'
            : 'radial-gradient(circle at 50% 30%, #FFFFFF, #EEF3F5)',
        ),
      ]}
    >
      <Brillo redondo />
      <Icono nombre={icono} tamano={tamano / 2} color={activo ? '#2E4A12' : '#5A4A57'} />
    </View>
  );
}

// Celular: barra de vidrio flotante abajo. Web: barra superior de vidrio con logo, pestañas, favoritos y perfil
export function BarraPestanas({ state, descriptors, navigation }: BottomTabBarProps) {
  const esMovil = useEsMovil();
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
      <BarraMovil
        activa={pestanas.find((p) => p.activa)?.ruta.name ?? 'index'}
        onIr={(nombre) => {
          const p = pestanas.find((x) => x.ruta.name === nombre);
          if (p) ir(p.indice);
        }}
      />
    );
  }

  return (
    <BarraWebExplorador
      activa={pestanas.find((p) => p.activa)?.ruta.name ?? 'index'}
      onIr={(nombre) => {
        const p = pestanas.find((x) => x.ruta.name === nombre);
        if (p) ir(p.indice);
      }}
    />
  );
}

const pestanasMovil = [
  { nombre: 'index', titulo: 'Explorar' },
  { nombre: 'buscar', titulo: 'Buscar' },
  { nombre: 'rutas', titulo: 'Rutas' },
  { nombre: 'plan', titulo: 'Mi plan' },
  { nombre: 'perfil', titulo: 'Perfil' },
];

function BarraMovil({ activa, onIr }: { activa: string; onIr: (nombre: string) => void }) {
  const insets = useSafeAreaInsets();
  return (
    <View
      pointerEvents="box-none"
      style={[styles.contenedorMovil, { bottom: Math.max(insets.bottom, 12) }]}
    >
      <View style={[styles.barraMovil, vidrio]}>
        {pestanasMovil.map(({ nombre, titulo }) => {
          const esActiva = activa === nombre;
          return (
            <Pressable
              key={nombre}
              onPress={() => onIr(nombre)}
              accessibilityRole="tab"
              accessibilityState={{ selected: esActiva }}
              accessibilityLabel={titulo}
              style={styles.pestanaMovil}
            >
              <Orbe icono={iconos[nombre] ?? 'home'} activo={esActiva} />
              <Text style={[styles.etiquetaMovil, esActiva && styles.etiquetaActiva]}>
                {titulo}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const pestanasWeb: { nombre: string; titulo: string; ruta: string }[] = [
  { nombre: 'index', titulo: 'Explorar', ruta: '/' },
  { nombre: 'buscar', titulo: 'Buscar', ruta: '/buscar' },
  { nombre: 'rutas', titulo: 'Rutas', ruta: '/rutas' },
  { nombre: 'plan', titulo: 'Mi plan', ruta: '/plan' },
];

// Barra superior de vidrio del explorador en web (también en pantallas fuera de las pestañas)
function BarraWebExplorador({ activa, onIr }: { activa: string; onIr: (nombre: string) => void }) {
  const { totalEnPlan } = useFavoritos();
  return (
    <View pointerEvents="box-none" style={styles.contenedorWeb}>
      <View style={[styles.barraWeb, vidrio]}>
        <Logo />
        <View style={[styles.lugar, vidrio]}>
          <Icono nombre="pin" tamano={15} color="#4E8A2A" />
          <Text style={styles.textoLugar}>Barranco, Lima</Text>
        </View>
        <View style={styles.centroWeb}>
          <View style={styles.grupo}>
            {pestanasWeb.map(({ nombre, titulo }) => {
              const esActiva = activa === nombre;
              return (
                <Pressable
                  key={nombre}
                  onPress={() => onIr(nombre)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: esActiva }}
                  style={[
                    styles.pestanaWeb,
                    esActiva && [vertical('#D6F2A6', '#8EC94F'), styles.pestanaActiva],
                  ]}
                >
                  {esActiva ? <Brillo /> : null}
                  <Icono
                    nombre={iconos[nombre] ?? 'home'}
                    tamano={16}
                    color={esActiva ? '#2E4A12' : '#7A6874'}
                  />
                  <Text style={[styles.etiquetaWeb, esActiva && { color: '#2E4A12' }]}>
                    {titulo}
                  </Text>
                  {nombre === 'plan' && totalEnPlan > 0 ? (
                    <View style={styles.contador}>
                      <Text style={styles.textoContador}>{totalEnPlan}</Text>
                    </View>
                  ) : null}
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable
          onPress={() => router.push('/favoritos')}
          accessibilityRole="button"
          accessibilityLabel="Mis favoritos"
          style={[
            styles.botonRedondo,
            activa === 'favoritos'
              ? [vertical('#FDE3EC', '#E8869F'), styles.corazonActivo]
              : vidrio,
          ]}
        >
          <Brillo redondo />
          <Icono
            nombre="heart"
            tamano={19}
            color={activa === 'favoritos' ? '#FFFFFF' : '#D9483F'}
            relleno={activa === 'favoritos' ? '#FFFFFF' : 'none'}
          />
        </Pressable>
        <AvatarManzana onPress={() => onIr('perfil')} anillo={activa === 'perfil'} />
      </View>
    </View>
  );
}

// Para las pantallas del explorador que no son pestañas (detalle, favoritos, rutas, membresía): solo web
// Con `movil`, en el celular muestra también la barra inferior de pestañas
export function CabeceraExplorador({
  activa = '',
  movil = false,
}: {
  activa?: string;
  movil?: boolean;
}) {
  const esMovil = useEsMovil();
  const irA = (nombre: string) =>
    router.navigate(
      (nombre === 'perfil'
        ? '/perfil'
        : (pestanasWeb.find((p) => p.nombre === nombre)?.ruta ?? '/')) as never,
    );
  if (esMovil) return movil ? <BarraMovil activa={activa} onIr={irA} /> : null;
  return <BarraWebExplorador activa={activa} onIr={irA} />;
}

const styles = StyleSheet.create({
  contenedorMovil: {
    position: 'absolute',
    zIndex: 20,
    left: 12,
    right: 12,
  },
  barraMovil: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 30,
  },
  pestanaMovil: {
    flex: 1,
    alignItems: 'center',
    gap: 3,
  },
  orbe: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 4px 8px rgba(0, 0, 0, 0.1)',
  },
  etiquetaMovil: {
    fontFamily: fonts.bold,
    fontSize: 10,
    color: '#7A6874',
  },
  etiquetaActiva: {
    color: '#2E4A12',
  },
  contenedorWeb: {
    position: 'absolute',
    zIndex: 20,
    top: 18,
    left: 28,
    right: 28,
  },
  barraWeb: {
    width: '100%',
    maxWidth: layout.anchoWeb - 56,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    paddingVertical: 10,
    paddingLeft: 22,
    paddingRight: 14,
    borderRadius: 30,
  },
  lugar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 15,
    borderRadius: 999,
    boxShadow: '0px 4px 12px rgba(150, 120, 120, 0.1)',
  },
  textoLugar: { fontFamily: fonts.bold, fontSize: 12.5, color: '#3A2E39' },
  centroWeb: { flex: 1, alignItems: 'center' },
  grupo: {
    flexDirection: 'row',
    gap: 4,
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  pestanaWeb: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 999,
    overflow: 'hidden',
  },
  pestanaActiva: { backgroundColor: '#B5DF85' },
  etiquetaWeb: { fontFamily: fonts.bold, fontSize: 14, color: '#7A6874' },
  contador: {
    minWidth: 18,
    height: 18,
    paddingHorizontal: 5,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#D9483F',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoContador: { fontFamily: fonts.extrabold, fontSize: 10, color: '#FFFFFF' },
  corazonActivo: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 14px rgba(232,134,159,0.4)',
  },
  botonRedondo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
});
