import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fechaCorta, precioReferencial } from '@/lib/formato';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { Evento } from '@/types';
import { BotonFavorito } from './BotonFavorito';
import { Insignia } from './Insignia';
import { PortadaEvento } from './PortadaEvento';

type Props = {
  evento: Evento;
  onPress: () => void;
  onErrorFavorito?: (mensaje: string) => void;
  style?: StyleProp<ViewStyle>;
  motivo?: string;
};

export function TarjetaEvento({ evento, onPress, onErrorFavorito, style, motivo }: Props) {
  return (
    // El corazón va al lado del Pressable y no dentro: en web no puede haber un botón dentro de otro
    <View style={[styles.tarjeta, style]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${evento.titulo}`}
        style={({ pressed }) => pressed && styles.presionada}
      >
        <View>
          <PortadaEvento
            imagenUrl={evento.imagenUrl}
            categoria={evento.categoria.nombre}
            style={styles.portada}
          />
          <View style={styles.insignia}>
            <Insignia texto={evento.categoria.nombre} />
          </View>
        </View>
        <View style={styles.contenido}>
          <Text style={styles.titulo} numberOfLines={2}>
            {evento.titulo}
          </Text>
          <View style={styles.fila}>
            <Ionicons name="calendar-outline" size={14} color={colors.textoSuave} />
            <Text style={text.cuerpoSm}>{fechaCorta(evento.fechaInicio)}</Text>
            <Text style={text.cuerpoSm}>·</Text>
            <Ionicons name="location-outline" size={14} color={colors.textoSuave} />
            <Text style={text.cuerpoSm}>{evento.lugar.distrito}</Text>
          </View>
          <Text style={styles.precio}>
            Precio referencial: {precioReferencial(evento.precioReferencia)}
          </Text>
          {motivo ? (
            <View style={styles.fila}>
              <Ionicons name="sparkles-outline" size={14} color={colors.turquesa} />
              <Text style={styles.motivo}>{motivo}</Text>
            </View>
          ) : null}
        </View>
      </Pressable>
      <View style={styles.favorito}>
        <BotonFavorito eventoId={evento.id} onError={onErrorFavorito} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    overflow: 'hidden',
    ...shadows.suave,
  },
  presionada: {
    opacity: 0.85,
  },
  portada: {
    height: 140,
  },
  insignia: {
    position: 'absolute',
    top: spacing.sm,
    left: spacing.sm,
  },
  favorito: {
    position: 'absolute',
    top: spacing.sm,
    right: spacing.sm,
  },
  contenido: {
    padding: spacing.md,
    gap: spacing.xs,
  },
  titulo: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 21,
    color: colors.texto,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  precio: {
    ...text.cuerpoSm,
    color: colors.textoMedio,
  },
  motivo: {
    ...text.cuerpoSm,
    fontFamily: fonts.semibold,
    color: colors.turquesa,
  },
});
