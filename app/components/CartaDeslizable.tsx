import { useEffect, useImperativeHandle, useState, type ReactNode, type Ref } from 'react';
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { useMovimientoReducido } from './Animaciones';

const nativo = Platform.OS !== 'web';

export type Direccion = 'izquierda' | 'derecha';
export type ControlCarta = {
  lanzar: (direccion: Direccion) => void; // la tarjeta se desliza hacia un lado y se desvanece
  volver: () => void; // regresa al centro (si guardar falló)
};

type Props = {
  clave: number; // id del evento: cuando cambia, la nueva tarjeta aparece desde atrás
  children: ReactNode;
  estiloAtras: StyleProp<ViewStyle>;
  onSalir: (direccion: Direccion) => void;
  ref?: Ref<ControlCarta>;
};

// Mazo de Explorar: al pasar el cursor la tarjeta se eleva; al descartarla o guardarla
// gira en 3D hacia ese lado como una página, y la siguiente entra girando desde el otro lado
export function CartaDeslizable({ clave, children, estiloAtras, onSalir, ref }: Props) {
  const reducido = useMovimientoReducido();
  const [salida] = useState(() => new Animated.Value(0)); // -1 izquierda · 0 centro · 1 derecha
  const [encima] = useState(() => new Animated.Value(0));
  const [entrada] = useState(() => new Animated.Value(1));
  // Hacia dónde se fue la última tarjeta: la nueva entra girando desde el lado contrario
  const [lado, setLado] = useState(1);
  // Lo último que llegó por props, para usarlo cuando termina la animación
  const [ultimo] = useState(() => ({ onSalir, reducido }));
  useEffect(() => {
    Object.assign(ultimo, { onSalir, reducido });
  });

  // Nueva tarjeta: vuelve al centro y aparece desde atrás
  useEffect(() => {
    salida.setValue(0);
    entrada.setValue(0);
    Animated.timing(entrada, {
      toValue: 1,
      duration: ultimo.reducido ? 0 : 420,
      easing: Easing.out(Easing.back(1.3)),
      useNativeDriver: nativo,
    }).start();
  }, [clave, salida, entrada, ultimo]);

  const [control] = useState<ControlCarta>(() => ({
    lanzar: (direccion) => {
      setLado(direccion === 'derecha' ? 1 : -1);
      Animated.timing(salida, {
        toValue: direccion === 'derecha' ? 1 : -1,
        duration: ultimo.reducido ? 0 : 300,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: nativo,
      }).start(() => ultimo.onSalir(direccion));
    },
    volver: () => {
      Animated.timing(salida, {
        toValue: 0,
        duration: 220,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: nativo,
      }).start();
    },
  }));
  useImperativeHandle(ref, () => control, [control]);

  const ir = (valor: number) =>
    Animated.timing(encima, {
      toValue: valor,
      duration: 200,
      easing: Easing.out(Easing.quad),
      useNativeDriver: nativo,
    }).start();

  return (
    <>
      {[-1, 1].map((l) => (
        <Animated.View
          key={l}
          style={[
            estiloAtras,
            {
              transform: [
                {
                  rotate: encima.interpolate({
                    inputRange: [0, 1],
                    outputRange: [`${4 * l}deg`, `${6 * l}deg`],
                  }),
                },
              ],
            },
          ]}
        />
      ))}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: Animated.multiply(
              entrada.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }),
              salida.interpolate({
                inputRange: [-1, -0.7, 0, 0.7, 1],
                outputRange: [0, 1, 1, 1, 0],
              }),
            ),
            transform: [
              { perspective: 1200 },
              {
                translateX: Animated.add(
                  salida.interpolate({ inputRange: [-1, 1], outputRange: [-90, 90] }),
                  entrada.interpolate({ inputRange: [0, 1], outputRange: [-60 * lado, 0] }),
                ),
              },
              {
                translateY: encima.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }),
              },
              {
                rotateY: Animated.add(
                  salida.interpolate({ inputRange: [-1, 1], outputRange: [-75, 75] }),
                  entrada.interpolate({ inputRange: [0, 1], outputRange: [-75 * lado, 0] }),
                ).interpolate({ inputRange: [-180, 180], outputRange: ['-180deg', '180deg'] }),
              },
              {
                scale: Animated.multiply(
                  entrada.interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }),
                  encima.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }),
                ),
              },
            ],
          },
        ]}
      >
        <Pressable onHoverIn={() => ir(1)} onHoverOut={() => ir(0)} style={StyleSheet.absoluteFill}>
          {children}
        </Pressable>
      </Animated.View>
    </>
  );
}
