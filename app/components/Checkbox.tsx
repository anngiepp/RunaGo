import { ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { fonts, vertical } from '@/theme';
import { Icono } from './Icono';

type Props = {
  etiqueta: ReactNode;
  marcado: boolean;
  onCambiar: (marcado: boolean) => void;
  error?: boolean;
};

// Casilla de las vistas: cuadrito verde brillante con ✓
export function Checkbox({ etiqueta, marcado, onCambiar, error = false }: Props) {
  return (
    <Pressable
      onPress={() => onCambiar(!marcado)}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: marcado }}
      style={styles.fila}
    >
      <View style={[styles.caja, marcado ? vertical('#D6F2A6', '#8EC94F') : styles.vacia, error && !marcado && styles.error]}>
        {marcado ? <Icono nombre="check" tamano={12} color="#2E4A12" grosor={3.2} /> : null}
      </View>
      <Text style={styles.texto}>{etiqueta}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  caja: {
    width: 20,
    height: 20,
    borderRadius: 6,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    boxShadow: '0px 2px 4px rgba(110,170,60,0.25)',
  },
  vacia: { backgroundColor: '#FFFFFF', borderColor: '#D9CCD3', boxShadow: 'none' },
  error: { borderColor: '#D9483F' },
  texto: { flexShrink: 1, fontFamily: fonts.semibold, fontSize: 13, color: '#3A2E39' },
});
