import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Alerta, Button, Cargando, FormularioEvento, NavOrganizador, Screen } from '@/components';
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
    <View style={styles.flex}>
      <Screen
        scroll={!esMovil}
        tono="lavanda"
        pestanas={!esMovil}
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={esMovil ? styles.movil : styles.web}
      >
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
          <View style={[styles.estado, esMovil && styles.relleno]}>
            <Alerta mensaje={error} />
            <Button
              titulo="Volver a mis eventos"
              variante="secundario"
              onPress={() => volverAlPanel()}
            />
          </View>
        ) : (
          <View style={[styles.estado, esMovil && styles.relleno]}>
            <Cargando mensaje="Cargando el evento..." />
          </View>
        )}
      </Screen>
      {esMovil ? null : <NavOrganizador />}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  movil: { paddingHorizontal: 0 },
  web: { paddingHorizontal: 56, paddingBottom: 40 },
  estado: {
    minHeight: 240,
    justifyContent: 'center',
    gap: spacing.md,
  },
  relleno: { padding: 18 },
});
