import { useCallback, useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Button, Cargando, DetalleRuta, EstadoVista, Screen } from '@/components';
import { ApiError } from '@/lib/api';
import { volver } from '@/lib/navegacion';
import { agregarRutaAlPlan, quitarRutaDelPlan, obtenerRuta } from '@/services/rutas';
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
      <Screen tono="lavanda" estiloContenido={styles.contenido}>
        <EstadoVista
          icono={noExiste ? 'search' : 'cloud'}
          texto={noExiste ? 'No encontramos esa' : 'Algo salió'}
          acento={noExiste ? 'ruta' : 'mal'}
          color={noExiste ? 'lila' : 'rojo'}
          mensaje={noExiste ? 'Puede que ya no exista. Vuelve a Rutas para ver otras.' : error}
        >
          {!noExiste ? <Button titulo="Reintentar" iconoIzquierda="retry" onPress={reintentar} /> : null}
          <Button titulo="Volver" variante="secundario" onPress={volver} />
        </EstadoVista>
      </Screen>
    );
  }

  return (
    <DetalleRuta
      nombre={ruta.nombre}
      descripcion={ruta.descripcion}
      creadaPor={ruta.organizador?.nombre ?? 'RunaGo'}
      deOrganizador={Boolean(ruta.organizador)}
      eventos={ruta.eventos}
      tramos={ruta.tramos}
      minutosTotales={ruta.minutosTotales}
      tipo={ruta.tipo}
      dias={ruta.dias}
      rutaId={ruta.id}
      esGuardada={ruta.esGuardada}
      guardadas={ruta.guardadas}
      enPlan={ruta.enPlan}
      onQuitarPlan={async () => (await quitarRutaDelPlan(ruta.id)).quitados}
      onAgregarPlan={async () => {
        const resultado = await agregarRutaAlPlan(ruta.id);
        return { agregados: resultado.agregados.length, yaEstaban: resultado.yaEstaban.length };
      }}
    />
  );
}

const styles = StyleSheet.create({
  contenido: { paddingTop: 40 },
});
