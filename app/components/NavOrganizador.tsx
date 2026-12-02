import { Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fondoCss, fonts, layout, vertical, vidrio, type NombreIcono } from '@/theme';
import { AvatarManzana } from './AvatarManzana';
import { Orbe } from './BarraPestanas';
import { Brillo } from './Brillo';
import { Icono } from './Icono';
import { Logo } from './Logo';

export type SeccionOrganizador = 'eventos' | 'crear' | 'rutas' | 'membresia';

// La membresía no va en la barra: se entra desde "Mejorar plan" en Mis eventos o desde los avisos de plan
const items: {
  clave: SeccionOrganizador;
  titulo: string;
  tituloWeb: string;
  icono: NombreIcono;
  ruta: string;
}[] = [
  {
    clave: 'eventos',
    titulo: 'Mis eventos',
    tituloWeb: 'Mis eventos',
    icono: 'cal',
    ruta: '/panel',
  },
  {
    clave: 'crear',
    titulo: 'Crear',
    tituloWeb: 'Crear evento',
    icono: 'plus',
    ruta: '/organizador/nuevo',
  },
  {
    clave: 'rutas',
    titulo: 'Rutas',
    tituloWeb: 'Mis rutas',
    icono: 'route',
    ruta: '/organizador/rutas',
  },
];

function ir(clave: SeccionOrganizador, activa?: SeccionOrganizador) {
  if (clave === activa) return;
  const destino = items.find((i) => i.clave === clave)?.ruta ?? '/panel';
  if (clave === 'eventos') router.navigate('/panel');
  else router.push(destino as never);
}

// Etiqueta azul "Organizador"
export function EtiquetaOrganizador({ style }: { style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[styles.etiqueta, vertical('#E3F1FB', '#A9D4F0'), style]}>
      <Icono nombre="mega" tamano={14} color="#1F4F73" grosor={2.3} />
      <Text style={styles.textoEtiqueta}>Organizador</Text>
    </View>
  );
}

// Botón chico para cerrar sesión (arriba, en el celular)
export function SalirDiscreto() {
  const { cerrarSesion } = useAuth();
  return (
    <Pressable
      onPress={cerrarSesion}
      accessibilityRole="button"
      accessibilityLabel="Cerrar sesión"
      style={[styles.salirDiscreto, vidrio]}
    >
      <Icono nombre="logout" tamano={17} color="#C23A33" />
    </Pressable>
  );
}

// Navegación del organizador: barra de orbes abajo en el celular y barra de vidrio arriba en web
export function NavOrganizador({ activa }: { activa?: SeccionOrganizador }) {
  const esMovil = useEsMovil();
  const insets = useSafeAreaInsets();
  const { cerrarSesion } = useAuth();

  if (esMovil) {
    return (
      <View
        pointerEvents="box-none"
        style={[styles.contenedorMovil, { bottom: Math.max(insets.bottom, 12) }]}
      >
        <View style={[styles.barraMovil, vidrio]}>
          {items.map((item) =>
            item.clave === 'crear' ? (
              <Pressable
                key={item.clave}
                onPress={() => ir(item.clave, activa)}
                accessibilityRole="button"
                accessibilityLabel="Crear evento"
                style={styles.pestana}
              >
                <View
                  style={[
                    styles.crear,
                    fondoCss('radial-gradient(circle at 50% 30%, #EAFBD0, #8EC94F 75%)'),
                  ]}
                >
                  <Brillo redondo />
                  <Icono nombre="plus" tamano={22} color="#2E4A12" grosor={2.6} />
                </View>
                <Text style={styles.textoPestana}>{item.titulo}</Text>
              </Pressable>
            ) : (
              <Pressable
                key={item.clave}
                onPress={() => ir(item.clave, activa)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa === item.clave }}
                style={styles.pestana}
              >
                <Orbe icono={item.icono} activo={activa === item.clave} />
                <Text style={[styles.textoPestana, activa === item.clave && styles.textoActivo]}>
                  {item.titulo}
                </Text>
              </Pressable>
            ),
          )}
        </View>
      </View>
    );
  }

  return (
    <View pointerEvents="box-none" style={styles.contenedorWeb}>
      <View style={[styles.barraWeb, vidrio]}>
        <View style={styles.marca}>
          <Logo />
          <EtiquetaOrganizador style={styles.centrada} />
        </View>
        <View style={styles.centro}>
          <View style={styles.grupo}>
            {items.map((item) => {
              const esActiva = activa === item.clave;
              return (
                <Pressable
                  key={item.clave}
                  onPress={() => ir(item.clave, activa)}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: esActiva }}
                  style={[
                    styles.item,
                    esActiva && [vertical('#D6F2A6', '#8EC94F'), styles.itemActivo],
                  ]}
                >
                  {esActiva ? <Brillo /> : null}
                  <Icono nombre={item.icono} tamano={16} color={esActiva ? '#2E4A12' : '#7A6874'} />
                  <Text style={[styles.textoItem, esActiva && { color: '#2E4A12' }]}>
                    {item.tituloWeb}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
        <Pressable
          onPress={cerrarSesion}
          accessibilityRole="button"
          accessibilityLabel="Cerrar sesión"
          style={[styles.salir, vidrio]}
        >
          <Icono nombre="logout" tamano={17} color="#C23A33" />
          <Text style={styles.textoSalir}>Salir</Text>
        </Pressable>
        <AvatarManzana />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  textoEtiqueta: { fontFamily: fonts.extrabold, fontSize: 11.5, color: '#1F4F73' },
  contenedorMovil: { position: 'absolute', left: 12, right: 12, zIndex: 20 },
  barraMovil: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: 30,
  },
  pestana: { flex: 1, alignItems: 'center', gap: 3 },
  crear: {
    width: 46,
    height: 46,
    borderRadius: 23,
    marginTop: -18,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 4px 8px rgba(0,0,0,0.12)',
  },
  textoPestana: { fontFamily: fonts.bold, fontSize: 10, color: '#7A6874' },
  textoActivo: { color: '#2E4A12' },
  contenedorWeb: { position: 'absolute', top: 18, left: 28, right: 28, zIndex: 20 },
  barraWeb: {
    width: '100%',
    maxWidth: layout.anchoWeb - 56,
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 10,
    paddingLeft: 22,
    paddingRight: 14,
    borderRadius: 30,
  },
  centrada: { alignSelf: 'center' },
  salirDiscreto: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  marca: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  centro: { flex: 1, alignItems: 'center' },
  grupo: {
    flexDirection: 'row',
    gap: 4,
    padding: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.6)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    paddingVertical: 9,
    paddingHorizontal: 18,
    borderRadius: 999,
    overflow: 'hidden',
  },
  itemActivo: { backgroundColor: '#B5DF85' },
  textoItem: { fontFamily: fonts.bold, fontSize: 14, color: '#7A6874' },
  salir: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 14,
    borderRadius: 999,
  },
  textoSalir: { fontFamily: fonts.extrabold, fontSize: 13, color: '#C23A33' },
});
