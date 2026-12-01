import { ReactNode } from 'react';
import { Platform, StyleProp, StyleSheet, TextInput, View, ViewStyle } from 'react-native';
import { fonts, vidrio } from '@/theme';
import { Icono } from './Icono';

type Props = {
  valor: string;
  onCambiar: (texto: string) => void;
  placeholder?: string;
  derecha?: ReactNode;
  colorIcono?: string;
  style?: StyleProp<ViewStyle>;
  grande?: boolean;
};

// Barra de búsqueda de vidrio en píldora, con un botón opcional a la derecha
export function BarraBusqueda({ valor, onCambiar, placeholder = 'Busca eventos, lugares o artistas', derecha, colorIcono = '#D9742A', style, grande = false }: Props) {
  return (
    <View style={[styles.barra, vidrio, grande && styles.grande, style]}>
      <Icono nombre="search" tamano={19} color={colorIcono} />
      <TextInput
        value={valor}
        onChangeText={onCambiar}
        placeholder={placeholder}
        placeholderTextColor="#A495A0"
        returnKeyType="search"
        autoCorrect={false}
        accessibilityLabel="Buscar"
        style={[styles.input, grande && styles.inputGrande]}
      />
      {derecha}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 5,
    paddingLeft: 16,
    paddingRight: 5,
    borderRadius: 999,
    minHeight: 50,
  },
  grande: { paddingLeft: 20, paddingRight: 7, minHeight: 56 },
  input: {
    flex: 1,
    minHeight: 38,
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: '#3A2E39',
    ...(Platform.OS === 'web' ? { outlineWidth: 0, outlineStyle: 'solid' } : null),
  },
  inputGrande: { fontSize: 14 },
});
