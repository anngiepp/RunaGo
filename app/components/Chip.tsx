import { Pressable, StyleSheet, Text, View } from 'react-native';
import { estiloDeCategoria } from '@/lib/categorias';
import { fonts, vertical, type NombreIcono } from '@/theme';
import { Icono } from './Icono';

type Props = {
  etiqueta: string;
  seleccionado?: boolean;
  onPress?: () => void;
  icono?: NombreIcono | string; // con ícono: chip de categoría con su cuadrito de color
  quitar?: boolean; // filtro activo con la ✕
  desplegable?: boolean; // muestra la flecha hacia abajo
};

// Píldoras de filtro de las vistas: blancas, y en ámbar cuando están activas
export function Chip({ etiqueta, seleccionado = false, onPress, icono, quitar, desplegable }: Props) {
  const conIcono = Boolean(icono);
  const cat = estiloDeCategoria(etiqueta);
  const activo = seleccionado && !conIcono;
  const colorTexto = activo ? '#6B4300' : '#3A2E39';

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: seleccionado }}
      style={[
        styles.chip,
        conIcono && styles.conIcono,
        activo && [vertical('#FFF0D2', '#FFD593'), styles.activo],
        conIcono && seleccionado && styles.categoriaElegida,
      ]}
    >
      {conIcono ? (
        <View style={[styles.cuadro, vertical(cat.mosaico[0], cat.mosaico[1])]}>
          <Icono nombre={cat.icono} tamano={13} color="#3A2E39" grosor={2.3} />
        </View>
      ) : null}
      <Text style={[styles.texto, conIcono && styles.textoCat, { color: colorTexto }]}>{etiqueta}</Text>
      {quitar || (activo && quitar !== false && !desplegable) ? <Icono nombre="x" tamano={12} color={colorTexto} grosor={2.6} /> : null}
      {desplegable ? <Icono nombre="down" tamano={13} color={colorTexto} grosor={2.5} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    paddingVertical: 7,
    paddingHorizontal: 11,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    backgroundColor: 'rgba(255,255,255,0.8)',
    boxShadow: '0px 3px 8px rgba(170, 130, 70, 0.1)',
  },
  activo: { backgroundColor: '#FFE1AE' },
  conIcono: { paddingVertical: 5, paddingLeft: 5, paddingRight: 10, gap: 6 },
  categoriaElegida: { backgroundColor: '#F3FBE6', boxShadow: '0px 0px 0px 2px #8EC94F' },
  cuadro: { width: 22, height: 22, borderRadius: 8, alignItems: 'center', justifyContent: 'center' },
  texto: { fontFamily: fonts.extrabold, fontSize: 11.5 },
  textoCat: { fontSize: 12 },
});
