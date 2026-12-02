import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Alerta, Button, Cargando, NavOrganizador, Screen } from '@/components';
import { FormularioRuta } from '@/components/FormularioRuta';
import { useEsMovil } from '@/hooks/useEsMovil';
import { volverAMisRutas } from '@/lib/navegacion';
import { actualizarRuta, obtenerMiRuta } from '@/services/organizador';
import type { MiRutaEditable } from '@/types';

export default function EditarRutaScreen() {
  const esMovil = useEsMovil();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ruta, setRuta] = useState<MiRutaEditable>();
  const [error, setError] = useState('');

  useEffect(() => {
    obtenerMiRuta(Number(id))
      .then(setRuta)
      .catch((e: Error) => setError(e.message));
  }, [id]);

  return (
    <View style={styles.flex}>
      <Screen
        tono="lavanda"
        pestanas
        anchoMaximo={esMovil ? undefined : 1440}
        estiloContenido={esMovil ? styles.movil : styles.web}
      >
        {ruta ? (
          <FormularioRuta
            inicial={ruta}
            tituloBoton="Guardar cambios"
            onGuardar={async (datos) => {
              await actualizarRuta(ruta.id, datos);
              volverAMisRutas();
            }}
          />
        ) : error ? (
          <View style={styles.estado}>
            <Alerta mensaje={error} />
            <Button titulo="Volver a Mis rutas" variante="secundario" onPress={volverAMisRutas} />
          </View>
        ) : (
          <View style={styles.estado}>
            <Cargando mensaje="Cargando la ruta..." />
          </View>
        )}
      </Screen>
      <NavOrganizador activa="rutas" />
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  movil: { paddingHorizontal: 18, paddingTop: 18, paddingBottom: 120 },
  web: { paddingHorizontal: 56, paddingBottom: 40 },
  estado: { minHeight: 300, alignItems: 'center', justifyContent: 'center', gap: 14 },
});
