import { ReactNode, useState } from 'react';
import { StyleProp, View, ViewStyle } from 'react-native';

type Props = {
  escala: number;
  ancho: number;
  alto: number;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

// La ilustración se dibuja con sus medidas de siempre y se achica entera con transform,
// así no cambia nada del diseño: solo ocupa menos alto cuando la pantalla es chica
export function EscenaEscalada({ escala, ancho, alto, children, style }: Props) {
  return (
    <View style={[{ width: ancho * escala, height: alto * escala }, style]}>
      <View
        style={{
          width: ancho,
          height: alto,
          transform: [{ scale: escala }],
          transformOrigin: 'top left',
        }}
      >
        {children}
      </View>
    </View>
  );
}

type PropsLibre = {
  escala: number;
  onMedirAlto: (alto: number) => void;
  children: ReactNode;
};

// Igual, para un bloque que ocupa todo el ancho (como el carnet del registro):
// mide su alto real (transform no lo cambia) y deja solo el alto ya achicado
export function BloqueEscalado({ escala, onMedirAlto, children }: PropsLibre) {
  const [alto, setAlto] = useState<number>();
  return (
    <View style={{ height: alto === undefined ? undefined : alto * escala }}>
      <View
        onLayout={(e) => {
          setAlto(e.nativeEvent.layout.height);
          onMedirAlto(e.nativeEvent.layout.height);
        }}
        style={{ transform: [{ scale: escala }], transformOrigin: 'top center' }}
      >
        {children}
      </View>
    </View>
  );
}
