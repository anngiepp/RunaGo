import { Pressable, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { TipoRuta } from '@/types';

type Parada = { id: number; titulo: string; fechaInicio: string; distrito: string };

type Props = {
  nombre: string;
  subtitulo: string;
  paradas: Parada[];
  totalEventos: number;
  tipo: TipoRuta;
  dias: number;
  guardadas?: number;
  esGuardada?: boolean;
  motivo?: string;
  minutosTotales?: number;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
};

// Tarjeta de una ruta en las listas: nombre, una frase, sus paradas y datos rápidos
export function TarjetaRuta({
  nombre,
  subtitulo,
  paradas,
  totalEventos,
  tipo,
  dias,
  guardadas,
  esGuardada,
  motivo,
  minutosTotales,
  onPress,
  style,
}: Props) {
  const datos = [
    `${totalEventos} ${totalEventos === 1 ? 'evento' : 'eventos'}`,
    guardadas !== undefined
      ? `${guardadas} ${guardadas === 1 ? 'la guardó' : 'la guardaron'}`
      : null,
    minutosTotales ? `${minutosTotales} min de traslados` : null,
  ].filter(Boolean);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Ver ruta ${nombre}`}
      style={({ pressed }) => [styles.tarjeta, style, pressed && styles.presionada]}
    >
      <View style={styles.encabezado}>
        <Text style={styles.nombre}>{nombre}</Text>
        {esGuardada !== undefined ? (
          <Ionicons
            name={esGuardada ? 'bookmark' : 'bookmark-outline'}
            size={20}
            color={esGuardada ? colors.primario : colors.textoSuave}
            accessibilityLabel={esGuardada ? 'Ruta guardada' : 'Ruta sin guardar'}
          />
        ) : null}
      </View>

      <View style={styles.etiquetas}>
        <View style={[styles.tipo, tipo === 'SEMANA' && styles.tipoSemana]}>
          <Ionicons
            name={tipo === 'UN_DIA' ? 'sunny-outline' : 'calendar-outline'}
            size={14}
            color={colors.texto}
          />
          <Text style={styles.textoTipo}>
            {tipo === 'UN_DIA'
              ? `Un día${paradas[0] ? ` · ${fechaCorta(paradas[0].fechaInicio)}` : ''}`
              : `Semana · ${dias} días`}
          </Text>
        </View>
      </View>

      {motivo ? (
        <View style={styles.motivo}>
          <Ionicons
            name={motivo.startsWith('Coincide') ? 'sparkles-outline' : 'navigate-outline'}
            size={14}
            color={colors.texto}
          />
          <Text style={styles.textoMotivo}>{motivo}</Text>
        </View>
      ) : null}
      <Text style={text.cuerpo}>{subtitulo}</Text>

      <View style={styles.paradas}>
        {paradas.map((parada, i) => (
          <View key={parada.id} style={styles.parada}>
            <View style={styles.numero}>
              <Text style={styles.textoNumero}>{i + 1}</Text>
            </View>
            <View style={styles.datosParada}>
              <Text style={styles.textoParada} numberOfLines={1}>
                {parada.titulo}
              </Text>
              <Text style={text.cuerpoSm}>
                {tipo === 'UN_DIA' ? horaCorta(parada.fechaInicio) : fechaCorta(parada.fechaInicio)}{' '}
                · {parada.distrito}
              </Text>
            </View>
          </View>
        ))}
      </View>

      <Text style={styles.datos}>{datos.join(' · ')}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tarjeta: {
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    ...shadows.suave,
  },
  presionada: {
    opacity: 0.85,
  },
  encabezado: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  nombre: {
    flex: 1,
    fontFamily: fonts.bold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.texto,
  },
  etiquetas: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
  tipo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.crema,
  },
  tipoSemana: {
    backgroundColor: colors.bordeSuave,
  },
  textoTipo: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.texto,
  },
  motivo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.pill,
    backgroundColor: colors.mentaSuave,
  },
  textoMotivo: {
    fontFamily: fonts.semibold,
    fontSize: 12,
    color: colors.texto,
  },
  paradas: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  parada: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  numero: {
    marginTop: 1,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.crema,
    borderWidth: 1,
    borderColor: colors.primario,
  },
  textoNumero: {
    fontFamily: fonts.bold,
    fontSize: 11,
    color: colors.primario,
  },
  datosParada: {
    flex: 1,
  },
  textoParada: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.texto,
  },
  datos: {
    ...text.cuerpoSm,
    color: colors.textoMedio,
  },
});
