import { Pressable, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { abrirComoLlegar } from '@/lib/comoLlegar';
import { fechaCorta, horaCorta } from '@/lib/formato';
import { colors, fonts, radius, shadows, spacing, text } from '@/theme';
import type { Evento, Tramo } from '@/types';

type Props = {
  paradas: Evento[];
  tramos: Tramo[];
  onQuitar?: (eventoId: number) => void;
  quitando?: number;
  onError?: (mensaje: string) => void;
};

export function textoTramo(tramo: Tramo) {
  return tramo.modo === 'A_PIE'
    ? `${tramo.minutos} min a pie`
    : `${tramo.minutos} min en transporte`;
}

function Dia({ texto }: { texto: string }) {
  return (
    <View style={styles.fila}>
      <View style={styles.columnaLinea} />
      <View style={styles.dia}>
        <Ionicons name="calendar-outline" size={14} color={colors.primario} />
        <Text style={styles.textoDia}>{texto}</Text>
      </View>
    </View>
  );
}

// Paradas numeradas con línea punteada y el tramo entre cada una (lo usan el Plan y las Rutas).
// Si hay varios días, se agrupan por día y entre días distintos no hay tramo
export function ListaParadas({ paradas, tramos, onQuitar, quitando, onError }: Props) {
  const variosDias = new Set(paradas.map((parada) => fechaCorta(parada.fechaInicio))).size > 1;

  async function abrirTramo(hasta: Evento, desde: Evento) {
    try {
      await abrirComoLlegar(hasta.lugar, desde.lugar);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  return (
    <View>
      {paradas.map((parada, i) => {
        const siguiente = paradas[i + 1];
        const tramo = siguiente
          ? tramos.find((t) => t.desdeEventoId === parada.id && t.hastaEventoId === siguiente.id)
          : undefined;
        const otroDia =
          siguiente && fechaCorta(siguiente.fechaInicio) !== fechaCorta(parada.fechaInicio);
        return (
          <View key={parada.id}>
            {variosDias && i === 0 ? <Dia texto={fechaCorta(parada.fechaInicio)} /> : null}
            <View style={styles.fila}>
              <View style={styles.columnaLinea}>
                {i > 0 ? <View style={[styles.linea, styles.lineaArriba]} /> : null}
                {siguiente ? <View style={[styles.linea, styles.lineaAbajo]} /> : null}
                <View style={styles.numero}>
                  <Text style={styles.textoNumero}>{i + 1}</Text>
                </View>
              </View>
              <View style={styles.tarjeta}>
                <Pressable
                  onPress={() => router.push(`/evento/${parada.id}`)}
                  accessibilityRole="button"
                  accessibilityLabel={`Ver ${parada.titulo}`}
                  style={({ pressed }) => [styles.contenidoTarjeta, pressed && styles.presionada]}
                >
                  <View style={styles.textoTarjeta}>
                    <Text style={styles.hora}>{horaCorta(parada.fechaInicio)}</Text>
                    <Text style={styles.titulo} numberOfLines={2}>
                      {parada.titulo}
                    </Text>
                    <Text style={text.cuerpoSm} numberOfLines={1}>
                      {parada.lugar.nombre} · {parada.lugar.distrito}
                    </Text>
                  </View>
                  {!onQuitar ? (
                    <Ionicons name="chevron-forward" size={18} color={colors.textoSuave} />
                  ) : null}
                </Pressable>
                {/* La X va al lado del Pressable: en web no puede haber un botón dentro de otro */}
                {onQuitar ? (
                  <Pressable
                    onPress={() => onQuitar(parada.id)}
                    disabled={quitando === parada.id}
                    accessibilityRole="button"
                    accessibilityLabel={`Quitar ${parada.titulo} del plan`}
                    hitSlop={8}
                    style={styles.quitar}
                  >
                    <Ionicons name="close" size={20} color={colors.textoSuave} />
                  </Pressable>
                ) : null}
              </View>
            </View>

            {otroDia ? <Dia texto={`Otro día · ${fechaCorta(siguiente.fechaInicio)}`} /> : null}

            {tramo && siguiente ? (
              <View style={styles.fila}>
                <View style={styles.columnaLinea}>
                  <View style={[styles.linea, styles.lineaCompleta]} />
                </View>
                <Pressable
                  onPress={() => abrirTramo(siguiente, parada)}
                  accessibilityRole="button"
                  accessibilityLabel={`${textoTramo(tramo)} hasta ${siguiente.titulo}. Ver en Google Maps`}
                  style={({ pressed }) => [styles.tramo, pressed && styles.presionada]}
                >
                  <Ionicons
                    name={tramo.modo === 'A_PIE' ? 'walk-outline' : 'bus-outline'}
                    size={16}
                    color={colors.texto}
                  />
                  <Text style={styles.textoTramo}>{textoTramo(tramo)}</Text>
                  {tramo.distanciaKm > 0 ? (
                    <Text style={styles.distancia}>· {tramo.distanciaKm} km</Text>
                  ) : null}
                  <Ionicons name="open-outline" size={14} color={colors.textoSuave} />
                </Pressable>
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

const ANCHO_LINEA = 40;

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  columnaLinea: {
    width: ANCHO_LINEA,
    alignItems: 'center',
    justifyContent: 'center',
  },
  linea: {
    position: 'absolute',
    left: ANCHO_LINEA / 2 - 1,
    borderLeftWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.primario,
  },
  lineaArriba: {
    top: 0,
    height: '50%',
  },
  lineaAbajo: {
    top: '50%',
    bottom: 0,
  },
  lineaCompleta: {
    top: 0,
    bottom: 0,
  },
  dia: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    marginVertical: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.primario,
    backgroundColor: colors.blanco,
  },
  textoDia: {
    fontFamily: fonts.bold,
    fontSize: 13,
    color: colors.primario,
  },
  numero: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primario,
  },
  textoNumero: {
    fontFamily: fonts.bold,
    fontSize: 15,
    color: colors.sobrePrimario,
  },
  tarjeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
    ...shadows.suave,
  },
  contenidoTarjeta: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
  },
  presionada: {
    opacity: 0.85,
  },
  textoTarjeta: {
    flex: 1,
    gap: 2,
  },
  hora: {
    ...text.etiqueta,
    fontSize: 12,
    color: colors.textoMedio,
  },
  titulo: {
    fontFamily: fonts.bold,
    fontSize: 16,
    lineHeight: 21,
    color: colors.texto,
  },
  quitar: {
    padding: spacing.md,
  },
  tramo: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: spacing.xs,
    marginVertical: spacing.sm,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.bordeSuave,
    backgroundColor: colors.crema,
  },
  textoTramo: {
    fontFamily: fonts.semibold,
    fontSize: 13,
    color: colors.texto,
  },
  distancia: {
    ...text.cuerpoSm,
    fontSize: 12,
  },
});
