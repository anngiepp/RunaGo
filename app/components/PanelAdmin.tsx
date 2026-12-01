import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';
import { useAuth } from '@/context/AuthContext';
import { useEsMovil } from '@/hooks/useEsMovil';
import { fonts, vertical, vidrio, type NombreIcono } from '@/theme';
import { AdminEventos } from './AdminEventos';
import { AdminResumen } from './AdminResumen';
import { AdminUsuarios } from './AdminUsuarios';
import { AvatarManzana } from './AvatarManzana';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Fondo } from './Fondo';
import { Icono } from './Icono';
import { Logo } from './Logo';
import { SoloEscritorio } from './SoloEscritorio';

export type SeccionAdmin = 'resumen' | 'usuarios' | 'eventos';

const secciones: { valor: SeccionAdmin; etiqueta: string; icono: NombreIcono }[] = [
  { valor: 'resumen', etiqueta: 'Resumen', icono: 'grid' },
  { valor: 'usuarios', etiqueta: 'Usuarios', icono: 'users' },
  { valor: 'eventos', etiqueta: 'Eventos', icono: 'cal' },
];

// Panel del administrador: barra lateral fija y el contenido a la derecha (solo web)
export function PanelAdmin() {
  const { usuario, cerrarSesion } = useAuth();
  const esMovil = useEsMovil();
  const [seccion, setSeccion] = useState<SeccionAdmin>('resumen');

  // Al salir vuelve a su propio acceso, no al login normal
  async function salir() {
    await cerrarSesion();
    router.replace('/admin');
  }

  if (esMovil) {
    return (
      <SoloEscritorio>
        <Button
          titulo="Cerrar sesión"
          variante="secundario"
          iconoIzquierda="logout"
          onPress={salir}
        />
      </SoloEscritorio>
    );
  }

  return (
    <View style={styles.pantalla}>
      <Fondo tono="plata" burbujas={[{ tamano: 80, x: '95%', y: '70%' }]} />
      <View style={[styles.lateral, vidrio]}>
        <Logo />
        <View style={[styles.chip, vertical('#DCE5F0', '#C3D2E4')]}>
          <Icono nombre="shield" tamano={14} color="#2B4566" grosor={2.4} />
          <Text style={styles.textoChip}>Administración</Text>
        </View>
        <View style={styles.menu} accessibilityRole="tablist">
          {secciones.map((item) => {
            const activa = item.valor === seccion;
            return (
              <Pressable
                key={item.valor}
                onPress={() => setSeccion(item.valor)}
                accessibilityRole="tab"
                accessibilityState={{ selected: activa }}
                style={[styles.item, activa && [vertical('#D6F2A6', '#8EC94F'), styles.itemActivo]]}
              >
                {activa ? <Brillo /> : null}
                <Icono nombre={item.icono} tamano={19} color={activa ? '#2E4A12' : '#3A2E39'} />
                <Text style={[styles.textoItem, activa && styles.textoActivo]}>
                  {item.etiqueta}
                </Text>
              </Pressable>
            );
          })}
        </View>
        <View style={styles.pie}>
          <View style={styles.cuenta}>
            <AvatarManzana tamano={46} />
            <View style={styles.flex}>
              <Text style={styles.nombre} numberOfLines={1}>
                {usuario?.nombre}
              </Text>
              <Text style={styles.correo} numberOfLines={1}>
                {usuario?.correo}
              </Text>
            </View>
          </View>
          <Pressable onPress={salir} accessibilityRole="button" style={styles.salir}>
            <Icono nombre="logout" tamano={18} color="#C23A33" />
            <Text style={styles.textoSalir}>Cerrar sesión</Text>
          </Pressable>
        </View>
      </View>
      <ScrollView style={styles.flex} contentContainerStyle={styles.contenido}>
        {seccion === 'resumen' ? <AdminResumen onIr={setSeccion} /> : null}
        {seccion === 'usuarios' ? <AdminUsuarios /> : null}
        {seccion === 'eventos' ? <AdminEventos /> : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1, minWidth: 0 },
  // El panel ocupa toda la pantalla: barra lateral a la izquierda y el resumen al lado
  pantalla: {
    flex: 1,
    flexDirection: 'row',
    gap: 24,
    padding: 24,
  },
  lateral: { width: 240, borderRadius: 32, paddingVertical: 28, paddingHorizontal: 18, gap: 14 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    marginLeft: 6,
  },
  textoChip: { fontFamily: fonts.extrabold, fontSize: 12, color: '#2B4566' },
  menu: { gap: 6, marginTop: 10 },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 18,
    overflow: 'hidden',
  },
  itemActivo: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 8px 16px rgba(124,191,69,0.3)',
  },
  textoItem: { fontFamily: fonts.extrabold, fontSize: 15, color: '#3A2E39' },
  textoActivo: { color: '#2E4A12' },
  pie: { marginTop: 'auto', gap: 16 },
  cuenta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.7)',
  },
  nombre: { fontFamily: fonts.extrabold, fontSize: 13.5, color: '#3A2E39' },
  correo: { fontFamily: fonts.semibold, fontSize: 11.5, color: '#7A6874' },
  salir: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 10 },
  textoSalir: { fontFamily: fonts.extrabold, fontSize: 14, color: '#C23A33' },
  contenido: { gap: 20, paddingTop: 10, paddingBottom: 4, paddingRight: 8 },
});
