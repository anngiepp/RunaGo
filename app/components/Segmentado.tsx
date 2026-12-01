import { ComponentProps } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, degradados, radius, shadows, spacing, text } from '@/theme';

type Opcion<T extends string> = {
  valor: T;
  etiqueta: string;
  icono?: ComponentProps<typeof Ionicons>['name'];
};

type Props<T extends string> = {
  opciones: Opcion<T>[];
  valor: T;
  onCambiar: (valor: T) => void;
};

// Selector en píldora: la opción activa es verde con brillo
export function Segmentado<T extends string>({ opciones, valor, onCambiar }: Props<T>) {
  return (
    <View style={[styles.contenedor, shadows.suave]} accessibilityRole="radiogroup">
      {opciones.map((opcion) => {
        const activa = opcion.valor === valor;
        const color = activa ? colors.sobreVerde : colors.textoMedio;
        return (
          <Pressable
            key={opcion.valor}
            onPress={() => onCambiar(opcion.valor)}
            accessibilityRole="radio"
            accessibilityState={{ checked: activa }}
            style={[
              styles.opcion,
              activa && styles.activa,
              activa && degradados.verde,
              activa && shadows.verde,
            ]}
          >
            {opcion.icono ? <Ionicons name={opcion.icono} size={16} color={color} /> : null}
            <Text style={[text.boton, styles.texto, { color }]} numberOfLines={1}>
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
    gap: spacing.xs,
    padding: spacing.xs,
    borderRadius: radius.pill,
    backgroundColor: 'rgba(255, 255, 255, 0.85)',
  },
  opcion: {
    flex: 1,
    minHeight: 42,
    flexDirection: 'row',
    gap: spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
  },
  activa: {
    backgroundColor: colors.verde,
  },
  texto: {
    fontSize: 14,
  },
});
