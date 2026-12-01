import { useState } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useFavoritos } from '@/context/FavoritosContext';
import { esLimitePlan } from '@/lib/api';
import { colors, fonts, radius, spacing, degradados } from '@/theme';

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
      style={({ pressed }) => [
        styles.boton,
        !enPlan && degradados.verde,
        enPlan && styles.enPlan,
        pressed && styles.presionado,
      ]}
    >
      <Ionicons name={enPlan ? 'checkmark-circle' : 'add'} size={18} color={colors.sobreVerde} />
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
    minHeight: 48,
    paddingHorizontal: spacing.lg - 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: 'rgba(110, 170, 50, 0.45)',
    backgroundColor: colors.verde,
    boxShadow: '0px 6px 16px rgba(110, 170, 50, 0.35)',
  },
  enPlan: {
    backgroundColor: colors.mentaSuave,
    borderColor: colors.verdeClaro,
    boxShadow: 'none',
  },
  presionado: {
    opacity: 0.7,
  },
  texto: {
    fontFamily: fonts.extrabold,
    fontSize: 15,
    color: colors.sobreVerde,
  },
});
