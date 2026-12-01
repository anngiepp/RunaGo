import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFavoritos } from '@/context/FavoritosContext';
import { colors, degradados, fonts, radius, shadows, spacing } from '@/theme';

type Props = {
  eventoId: number;
  conTexto?: boolean;
  onError?: (mensaje: string) => void;
};

export function BotonFavorito({ eventoId, conTexto = false, onError }: Props) {
  const { esFavorito, alternarFavorito } = useFavoritos();
  const [ocupado, setOcupado] = useState(false);
  const guardado = esFavorito(eventoId);

  async function alternar() {
    setOcupado(true);
    try {
      await alternarFavorito(eventoId);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos guardar el evento');
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Pressable
      onPress={alternar}
      disabled={ocupado}
      accessibilityRole="button"
      accessibilityLabel={guardado ? 'Quitar de favoritos' : 'Guardar en favoritos'}
      accessibilityState={{ selected: guardado, disabled: ocupado }}
      hitSlop={6}
      style={({ pressed }) => [
        conTexto ? styles.conTexto : styles.circulo,
        guardado && styles.guardado,
        guardado && degradados.rosa,
        pressed && styles.presionado,
      ]}
    >
      <Ionicons
        name={guardado ? 'heart' : 'heart-outline'}
        size={conTexto ? 18 : 20}
        color={guardado ? colors.blanco : colors.rosaOscuro}
      />
      {conTexto ? (
        <Text style={[styles.texto, guardado && { color: colors.blanco }]}>
          {guardado ? 'Guardado' : 'Guardar'}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  circulo: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.superficie,
    ...shadows.suave,
  },
  conTexto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 48,
    paddingHorizontal: spacing.lg - 4,
    borderRadius: radius.pill,
    backgroundColor: colors.superficie,
    ...shadows.suave,
  },
  guardado: {
    backgroundColor: colors.rosa,
  },
  presionado: {
    opacity: 0.7,
  },
  texto: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.texto,
  },
});
