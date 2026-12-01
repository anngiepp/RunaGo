import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { fonts, trazos, vertical, type NombreIcono } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

type Opcion<T extends string> = {
  valor: T;
  etiqueta: string;
  icono?: string;
};

type Props<T extends string> = {
  opciones: Opcion<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
  style?: StyleProp<ViewStyle>;
  grande?: boolean;
};

const equivalentes: Record<string, NombreIcono> = {
  'list-outline': 'list',
  'map-outline': 'map',
  'compass-outline': 'compass',
  'megaphone-outline': 'mega',
};

// Selector en píldora de las vistas: la opción activa es verde hoja con brillo
export function Segmentado<T extends string>({ opciones, valor, onCambiar, style, grande = false }: Props<T>) {
  return (
    <View style={[styles.contenedor, style]} accessibilityRole="radiogroup">
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        const color = activa ? '#2E4A12' : '#7A6874';
        const nombre = opcion.icono ? (equivalentes[opcion.icono] ?? opcion.icono) : undefined;
        return (
          <Pressable
            key={opcion.valor}
            onPress={() => onCambiar(opcion.valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            style={[styles.opcion, grande && styles.opcionGrande, activa && [vertical('#D6F2A6', '#8EC94F'), styles.activa]]}
          >
            {activa ? <Brillo /> : null}
            {nombre && nombre in trazos ? <Icono nombre={nombre as NombreIcono} tamano={grande ? 17 : 15} color={color} grosor={2.3} /> : null}
            <Text style={[styles.texto, grande && styles.textoGrande, { color }]} numberOfLines={1}>
              {opcion.etiqueta}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.7)',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  opcion: {
    flex: 1,
    minHeight: 36,
    flexDirection: 'row',
    gap: 6,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 8,
    borderRadius: 999,
    overflow: 'hidden',
  },
  opcionGrande: { minHeight: 44 },
  activa: {
    backgroundColor: '#B5DF85',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    boxShadow: '0px 4px 10px rgba(124, 191, 69, 0.3)',
  },
  texto: { fontFamily: fonts.extrabold, fontSize: 12.5 },
  textoGrande: { fontSize: 14 },
});
