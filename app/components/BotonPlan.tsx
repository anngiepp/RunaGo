import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFavoritos } from '@/context/FavoritosContext';
import { esLimitePlan } from '@/lib/api';
import { colors, fonts, radius, spacing } from '@/theme';

type Props = {
  eventoId: number;
  onError?: (mensaje: string, esLimite: boolean) => void;
};

export function BotonPlan({ eventoId, onError }: Props) {
  const { estaEnPlan, alternarPlan } = useFavoritos();
  const [ocupado, setOcupado] = useState(false);
  const enPlan = estaEnPlan(eventoId);

  async function alternar() {
    setOcupado(true);
    try {
      await alternarPlan(eventoId);
    } catch (e) {
      onError?.(e instanceof Error ? e.message : 'No pudimos cambiar tu plan', esLimitePlan(e));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <Pressable
      onPress={alternar}
      disabled={ocupado}
      accessibilityRole="button"
      accessibilityLabel={enPlan ? 'Quitar del plan' : 'Agregar al plan'}
      accessibilityState={{ selected: enPlan, disabled: ocupado }}
      style={({ pressed }) => [styles.boton, enPlan && styles.enPlan, pressed && styles.presionado]}
    >
      <Ionicons
        name={enPlan ? 'checkmark-circle' : 'add'}
        size={18}
        color={enPlan ? colors.turquesa : colors.texto}
      />
      <Text style={styles.texto}>{enPlan ? 'En tu plan' : 'Al plan'}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  boton: {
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
  enPlan: {
    backgroundColor: colors.mentaSuave,
    borderColor: colors.turquesa,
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
