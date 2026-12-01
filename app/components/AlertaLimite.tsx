import { StyleSheet, View } from 'react-native';
import { router } from 'expo-router';
import { spacing } from '@/theme';
import { Alerta } from './Alerta';
import { Button } from './Button';

// Cuando el plan no alcanza: el mensaje de la API y un botón para mejorar el plan
export function AlertaLimite({ mensaje }: { mensaje: string }) {
  return (
    <View style={styles.contenedor}>
      <Alerta mensaje={mensaje} />
      <Button
        titulo="Mejorar plan"
        iconoDerecha="arrow-up-circle-outline"
        onPress={() => router.push('/membresia')}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: spacing.sm,
  },
});
