import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFavoritos } from '@/context/FavoritosContext';
import { colors, fonts, radius, shadows, spacing } from '@/theme';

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
        guardado && conTexto && styles.guardado,
        pressed && styles.presionado,
      ]}
    >
      <Ionicons
        name={guardado ? 'heart' : 'heart-outline'}
        size={conTexto ? 18 : 20}
        color={guardado ? colors.primario : colors.texto}
      />
      {conTexto ? <Text style={styles.texto}>{guardado ? 'Guardado' : 'Guardar'}</Text> : null}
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
    backgroundColor: colors.blanco,
    borderWidth: 1,
    borderColor: colors.borde,
    ...shadows.suave,
  },
  conTexto: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    minHeight: 44,
    paddingHorizontal: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borde,
    backgroundColor: colors.blanco,
  },
  guardado: {
    backgroundColor: colors.crema,
    borderColor: colors.primario,
  },
  presionado: {
    opacity: 0.7,
  },
  texto: {
    fontFamily: fonts.semibold,
    fontSize: 14,
    color: colors.texto,
  },
});
