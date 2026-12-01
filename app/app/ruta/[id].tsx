import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { useLocalSearchParams } from 'expo-router';
import { Alerta, Button, Cargando, DetalleRuta, Screen } from '@/components';
import { ApiError } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { agregarRutaAlPlan, obtenerRuta } from '@/services/rutas';
import { colors, spacing, text } from '@/theme';
import type { RutaDetalle } from '@/types';

export default function DetalleRutaPopularScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [ruta, setRuta] = useState<RutaDetalle>();
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [noExiste, setNoExiste] = useState(false);

  const cargar = useCallback(() => {
    return obtenerRuta(Number(id))
      .then((datos) => {
        setRuta(datos);
        setError('');
      })
      .catch((e: Error) => {
        setNoExiste(e instanceof ApiError && (e.status === 404 || e.status === 400));
        setError(e.message);
      })
      .finally(() => setCargando(false));
  }, [id]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  function reintentar() {
    setCargando(true);
    cargar();
  }

  if (cargando) return <Cargando mensaje="Cargando ruta..." />;

  if (!ruta) {
    return (
      <Screen>
        <View style={styles.estado}>
          <Ionicons
            name={noExiste ? 'search-outline' : 'cloud-offline-outline'}
            size={40}
            color={colors.primario}
          />
          <Text style={text.tituloMd}>
            {noExiste ? 'No encontramos esa ruta' : 'No pudimos cargar la ruta'}
          </Text>
          {!noExiste ? <Alerta mensaje={error} /> : null}
          {!noExiste ? <Button titulo="Reintentar" onPress={reintentar} /> : null}
          <Button titulo="Volver" variante="contorno" onPress={volver} />
        </View>
      </Screen>
    );
  }

  return (
    <DetalleRuta
      nombre={ruta.nombre}
      descripcion={ruta.descripcion}
      eventos={ruta.eventos}
      tramos={ruta.tramos}
      minutosTotales={ruta.minutosTotales}
      tipo={ruta.tipo}
      dias={ruta.dias}
      rutaId={ruta.id}
      esGuardada={ruta.esGuardada}
      guardadas={ruta.guardadas}
      onAgregarPlan={async () => {
        const resultado = await agregarRutaAlPlan(ruta.id);
        return { agregados: resultado.agregados.length, yaEstaban: resultado.yaEstaban.length };
      }}
    />
  );
}

const styles = StyleSheet.create({
  estado: {
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
});
