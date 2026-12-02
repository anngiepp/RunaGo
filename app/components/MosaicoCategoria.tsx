import { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, Text } from 'react-native';
import { estiloDeCategoria } from '@/lib/categorias';
import { fonts, vertical, type NombreIcono } from '@/theme';
import { Brillo } from './Brillo';
import { Icono } from './Icono';

type Props = {
  etiqueta: string;
  icono?: NombreIcono | string;
  seleccionado?: boolean;
  onPress?: () => void;
  tamano?: number;
  degradado?: [string, string]; // para "Para ti", que no es categoría
  ancho?: number;
};

// Mosaico brillante estilo Wii de las vistas: cuadro con degradado, reflejo y el ícono de línea
export function MosaicoCategoria({ etiqueta, icono, seleccionado = false, onPress, tamano = 62, degradado, ancho }: Props) {
  const cat = estiloDeCategoria(etiqueta);
  const [arriba, abajo] = degradado ?? cat.mosaico;
  const nombre = (icono && !String(icono).includes('-') ? icono : cat.icono) as NombreIcono;
  // Al pasar el mouse (o presionar) el cuadro crece un poco y el ícono se menea
  const [v] = useState(() => new Animated.Value(0));
  const ir = (valor: number) =>
    Animated.spring(v, { toValue: valor, friction: 5, tension: 160, useNativeDriver: Platform.OS !== 'web' }).start();
  return (
    <Pressable
      onPress={onPress}
      onHoverIn={() => ir(1)}
      onHoverOut={() => ir(0)}
      onPressIn={() => ir(1)}
      onPressOut={() => ir(0)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={etiqueta}
      accessibilityState={{ selected: seleccionado }}
      style={[styles.mosaico, { width: ancho ?? tamano + 6 }]}
    >
      <Animated.View
        style={[
          styles.cuadro,
          { width: tamano, height: tamano, borderRadius: tamano * 0.32 },
          vertical(arriba, abajo),
          seleccionado && styles.elegido,
          {
            transform: [
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) },
              { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) },
            ],
          },
        ]}
      >
        <Brillo />
        <Animated.View
          style={{
            transform: [
              {
                rotate: v.interpolate({
                  inputRange: [0, 0.3, 0.6, 1],
                  outputRange: ['0deg', '-14deg', '10deg', '0deg'],
                }),
              },
            ],
          }}
        >
          <Icono nombre={nombre} tamano={tamano * 0.42} color="#2F2A3A" grosor={2.2} />
        </Animated.View>
      </Animated.View>
      <Text style={styles.texto} numberOfLines={1}>
        {etiqueta}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  mosaico: { alignItems: 'center', gap: 6 },
  cuadro: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: '#FFFFFF',
    boxShadow: '0px 6px 12px rgba(0, 0, 0, 0.1), inset 0px -5px 10px rgba(0, 0, 0, 0.06)',
  },
  elegido: {
    outlineWidth: 2.5,
    outlineColor: '#3F8E1A',
    outlineStyle: 'solid',
    outlineOffset: 2,
  },
  texto: { fontFamily: fonts.bold, fontSize: 11, color: '#3A2E39' },
});
