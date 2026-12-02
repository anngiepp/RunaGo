import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { fonts, vertical, vidrio } from '@/theme';
import type { Evento } from '@/types';
import { Brillo } from './Brillo';
import { Button } from './Button';
import { Icono } from './Icono';

type Props = {
  eventos: Evento[];
  onVerDetalle: (id: number) => void;
  style?: StyleProp<ViewStyle>;
  elegidoId?: number;
  onElegir?: (id: number | undefined) => void;
  margenTarjeta?: number;
  sinControles?: boolean;
  sinTarjeta?: boolean; // solo se usa en web
  onVerLista?: () => void;
};

// Android: el mapa todavía no está. Se muestra el aviso de las vistas con el botón para ver la lista
export function MapaEventos({ onVerLista, style }: Props) {
  return (
    <View style={[styles.zona, style]}>
      <View style={[styles.caja, vidrio]}>
        <View style={[styles.ilustracion, vertical('#E3F7F1', '#9FD99A')]}>
          <Brillo />
          <Icono nombre="android" tamano={46} color="#3A2E39" grosor={1.8} />
        </View>
        <Text style={styles.titulo}>
          El mapa llega pronto a <Text style={styles.acento}>Android</Text>
        </Text>
        <Text style={styles.texto}>
          El mapa estará disponible pronto en Android. Mientras tanto, mira los eventos en lista y usa “Cómo llegar”.
        </Text>
        {onVerLista ? <Button titulo="Ver en lista" iconoIzquierda="list" onPress={onVerLista} /> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  zona: { justifyContent: 'center', padding: 14 },
  caja: { borderRadius: 28, paddingVertical: 22, paddingHorizontal: 18, alignItems: 'center', gap: 10 },
  ilustracion: {
    width: 96,
    height: 96,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: '#FFFFFF',
    boxShadow: '0px 18px 30px rgba(80, 100, 130, 0.18)',
    marginBottom: 6,
  },
  titulo: { fontFamily: fonts.extrabold, fontSize: 21, color: '#3A2E39', textAlign: 'center' },
  acento: { color: '#2AA898' },
  texto: { fontFamily: fonts.semibold, fontSize: 12.5, lineHeight: 19, color: '#7A6874', textAlign: 'center' },
});
