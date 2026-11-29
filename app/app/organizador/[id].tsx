import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Alerta, Button, Cargando, FormularioEvento, Screen } from '@/components';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volverAlPanel } from '@/lib/navegacion';
import { valoresDesdeEvento } from '@/lib/formularioEvento';
import { actualizarEvento, obtenerMiEvento } from '@/services/organizador';
import { spacing } from '@/theme';
import type { EventoOrganizador } from '@/types';

export default function EditarEventoScreen() {
  const esMovil = useEsMovil();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [evento, setEvento] = useState<EventoOrganizador>();
  const [error, setError] = useState('');

  const cargar = useCallback(() => {
    obtenerMiEvento(Number(id))
      .then(setEvento)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  return (
    <Screen anchoMaximo={esMovil ? undefined : 880} bordes={['bottom']}>
      {evento ? (
        <FormularioEvento
          inicial={valoresDesdeEvento(evento)}
          tituloBoton="Guardar cambios"
          onGuardar={async (datos) => {
            await actualizarEvento(evento.id, datos);
            volverAlPanel();
          }}
        />
      ) : error ? (
        <View style={styles.estado}>
          <Alerta mensaje={error} />
          <Button
            titulo="Volver a mis eventos"
            variante="contorno"
            onPress={() => volverAlPanel()}
          />
        </View>
      ) : (
        <View style={styles.estado}>
          <Cargando mensaje="Cargando el evento..." />
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  estado: {
    minHeight: 240,
    justifyContent: 'center',
    gap: spacing.md,
  },
});
