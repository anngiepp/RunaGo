import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors, radius, spacing, text } from '@/theme';
import type { Evento } from '@/types';

type Props = {
  eventos: Evento[];
  onVerDetalle: (id: number) => void;
};

// Android: el mapa todavía no está; la pantalla Buscar muestra la lista debajo de este aviso
export function MapaEventos(_props: Props) {
  return (
    <View style={styles.aviso}>
      <Ionicons name="map-outline" size={20} color={colors.primario} />
      <Text style={[text.cuerpo, styles.texto]}>El mapa estará disponible pronto en Android</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  aviso: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.crema,
  },
  texto: {
    flex: 1,
  },
});
