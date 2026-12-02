import { useEffect, useState, type ReactNode } from 'react';
import {
  AccessibilityInfo,
  Animated,
  Easing,
  Platform,
  Pressable,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

const nativo = Platform.OS !== 'web';
const suave = Easing.inOut(Easing.sin);

// Si la persona pidió "reducir movimiento" en su sistema, las animaciones se quedan quietas
export function useMovimientoReducido() {
  const [reducido, setReducido] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReducido)
      .catch(() => setReducido(false));
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setReducido);
    return () => sub.remove();
  }, []);
  return reducido;
}

// Valor que va de 0 a 1 y vuelve, sin parar
function useVaiven(duracion: number, retraso: number) {
  const [valor] = useState(() => new Animated.Value(0));
  const reducido = useMovimientoReducido();
  useEffect(() => {
    if (reducido) return;
    const ida = { toValue: 1, duration: duracion / 2, easing: suave, useNativeDriver: nativo };
    const vuelta = { toValue: 0, duration: duracion / 2, easing: suave, useNativeDriver: nativo };
    const ciclo = Animated.loop(
      Animated.sequence([Animated.timing(valor, ida), Animated.timing(valor, vuelta)]),
    );
    const espera = setTimeout(() => ciclo.start(), retraso);
    return () => {
      clearTimeout(espera);
      ciclo.stop();
    };
  }, [valor, duracion, retraso, reducido]);
  return valor;
}

type FlotanteProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  amplitud?: number;
  deriva?: number;
  giro?: number;
  duracion?: number;
  retraso?: number;
  pointerEvents?: 'none' | 'auto' | 'box-none';
};

// Sube y baja despacio (y si se pide, se mueve un poco de lado y gira), como algo que flota
export function Flotante({
  children,
  style,
  amplitud = 8,
  deriva = 0,
  giro = 0,
  duracion = 4000,
  retraso = 0,
  pointerEvents,
}: FlotanteProps) {
  const v = useVaiven(duracion, retraso);
  const transform = [
    { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -amplitud] }) },
    { translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, deriva] }) },
    { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${giro}deg`] }) },
  ];
  return (
    <Animated.View pointerEvents={pointerEvents} style={[style, { transform }]}>
      {children}
    </Animated.View>
  );
}

// Onda que crece y se desvanece (para el punto "estás aquí")
export function Pulso({
  style,
  duracion = 2200,
}: {
  style?: StyleProp<ViewStyle>;
  duracion?: number;
}) {
  const v = useVaiven(duracion, 0);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0.55, 0] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 2.6] }) }],
        },
      ]}
    />
  );
}

// Entra subiendo y aclarándose la primera vez que se vuelve visible
export function Aparecer({
  visible,
  retraso = 0,
  soloOpacidad = false,
  children,
  style,
}: {
  visible: boolean;
  retraso?: number;
  // Sin moverse: solo se aclara (para pantallas enteras, así no afecta a lo que va fijo)
  soloOpacidad?: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const [v] = useState(() => new Animated.Value(0));
  const reducido = useMovimientoReducido();
  useEffect(() => {
    if (!visible) return;
    Animated.timing(v, {
      toValue: 1,
      duration: reducido ? 0 : 650,
      delay: reducido ? 0 : retraso,
      easing: Easing.out(Easing.back(1.4)),
      useNativeDriver: nativo,
    }).start();
  }, [visible, retraso, reducido, v]);
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 0.6, 1], outputRange: [0, 1, 1] }),
          transform: soloOpacidad
            ? undefined
            : [
                { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [36, 0] }) },
                { scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1] }) },
              ],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

// Tarjeta que se levanta e inclina al pasar el mouse (o al presionarla en el celular).
// Pasa a sus hijos un valor de 0 a 1 para que también animen su foto o su ícono
export function Elevable({
  children,
  style,
  contenedor,
  inclinacion = 0,
  onPress,
  etiqueta,
}: {
  children: (progreso: Animated.Value) => ReactNode;
  style?: StyleProp<ViewStyle>;
  contenedor?: StyleProp<ViewStyle>;
  inclinacion?: number;
  onPress?: () => void;
  etiqueta?: string;
}) {
  const [v] = useState(() => new Animated.Value(0));
  const ir = (valor: number) =>
    Animated.spring(v, {
      toValue: valor,
      friction: 6,
      tension: 120,
      useNativeDriver: nativo,
    }).start();
  return (
    <Pressable
      onPress={onPress}
      onPressIn={() => ir(1)}
      onPressOut={() => ir(0)}
      accessibilityRole={onPress ? 'button' : undefined}
      accessibilityLabel={etiqueta}
      style={contenedor}
    >
      {/* El paso del mouse se escucha aquí: un Pressable sin onPress no avisa el hover en web */}
      <Animated.View
        onPointerEnter={() => ir(1)}
        onPointerLeave={() => ir(0)}
        style={[
          style,
          {
            transform: [
              { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) },
              {
                rotate: v.interpolate({
                  inputRange: [0, 1],
                  outputRange: ['0deg', `${inclinacion}deg`],
                }),
              },
              { scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, 1.02] }) },
            ],
          },
        ]}
      >
        {children(v)}
      </Animated.View>
    </Pressable>
  );
}

// Tarjeta de lista: entra subiendo (escalonada según su posición) y se levanta al pasar el mouse.
// El estilo de tamaño (ancho, flex, márgenes) va en "style"; la tarjeta de adentro lo llena
export function TarjetaViva({
  children,
  style,
  indice = 0,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  indice?: number;
}) {
  return (
    <Aparecer visible retraso={Math.min(indice, 10) * 70} style={style}>
      <Elevable inclinacion={indice % 2 ? 0.8 : -0.8} contenedor={llenar} style={llenar}>
        {() => children}
      </Elevable>
    </Aparecer>
  );
}

const llenar: ViewStyle = { flexGrow: 1 };
