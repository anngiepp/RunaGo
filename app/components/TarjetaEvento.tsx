import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { hoyEnLima } from '@/lib/fechasBusqueda';
import { fechaCorta, horaCorta, precioReferencial } from '@/lib/formato';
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
  compacta?: boolean; // fila con miniatura, como la lista de Buscar en celular
};

export function TarjetaEvento({
  evento,
  onPress,
  onErrorFavorito,
  style,
  motivo,
  compacta = false,
}: Props) {
  const esHoy = hoyEnLima(new Date(evento.fechaInicio)) === hoyEnLima();

  const datos = (
    <>
      <View style={styles.insignias}>
        <Insignia texto={evento.categoria.nombre} />
        {esHoy ? <Insignia texto="HOY" /> : null}
      </View>
      <Text style={styles.titulo} numberOfLines={2}>
        {evento.titulo}
      </Text>
      <View style={styles.fila}>
        <Ionicons name="calendar-outline" size={13} color={colors.textoSuave} />
        <Text style={text.cuerpoSm}>
          {fechaCorta(evento.fechaInicio)} · {horaCorta(evento.fechaInicio)}
        </Text>
      </View>
      <View style={styles.fila}>
        <Ionicons name="location-outline" size={13} color={colors.textoSuave} />
        <Text style={text.cuerpoSm}>{evento.lugar.distrito} ·</Text>
        <Text style={styles.precio}>{precioReferencial(evento.precioReferencia)}</Text>
      </View>
      {motivo ? (
        <View style={styles.fila}>
          <Ionicons name="sparkles" size={13} color={colors.naranja} />
          <Text style={styles.motivo}>{motivo}</Text>
        </View>
      ) : null}
    </>
  );

  return (
    // El corazón va al lado del Pressable y no dentro: en web no puede haber un botón dentro de otro
    <View style={[styles.tarjeta, shadows.duraSm, compacta && styles.tarjetaCompacta, style]}>
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={`Ver ${evento.titulo}`}
        style={({ pressed }) => [compacta && styles.filaCompacta, pressed && styles.presionada]}
      >
        <PortadaEvento
          imagenUrl={evento.imagenUrl}
          categoria={evento.categoria.nombre}
          style={compacta ? styles.miniatura : styles.portada}
          tamanoIcono={compacta ? 22 : 30}
        />
        <View style={[styles.contenido, compacta && styles.contenidoCompacto]}>{datos}</View>
      </Pressable>
      <View style={[styles.favorito, compacta && styles.favoritoCompacto]}>
        <BotonFavorito eventoId={evento.id} onError={onErrorFavorito} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.9)',
    backgroundColor: colors.superficie,
    overflow: 'hidden',
  },
  tarjetaCompacta: {
    padding: spacing.sm + 2,
  },
  filaCompacta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md - 2,
    paddingRight: 44,
  },
  presionada: {
    opacity: 0.85,
  },
  portada: {
    height: 150,
    margin: 4,
    borderRadius: radius.lg - 4,
  },
  miniatura: {
    width: 76,
    height: 76,
    borderRadius: radius.md,
  },
  favorito: {
    position: 'absolute',
    top: spacing.md - 4,
    right: spacing.md - 4,
  },
  favoritoCompacto: {
    top: spacing.md - 2,
    right: spacing.md - 2,
  },
  contenido: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    gap: 4,
  },
  contenidoCompacto: {
    flex: 1,
    padding: 0,
  },
  insignias: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: 2,
  },
  titulo: {
    fontFamily: fonts.extrabold,
    fontSize: 16,
    lineHeight: 21,
    color: colors.texto,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  precio: {
    ...text.cuerpoSm,
    fontFamily: fonts.extrabold,
    color: colors.primario,
  },
  motivo: {
    ...text.cuerpoSm,
    fontFamily: fonts.bold,
    color: colors.naranjaOscuro,
  },
});
