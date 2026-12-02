import { StyleSheet } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, DetalleRuta, EstadoVista, Screen } from '@/components';
import { useFavoritos } from '@/context/FavoritosContext';
import { cambiarPlan } from '@/services/favoritos';
import { obtenerSugerida } from '@/services/rutas';

// Las rutas sugeridas no tienen id en la API: el detalle usa los datos que llegaron en la lista
export default function DetalleRutaSugeridaScreen() {
  const { indice } = useLocalSearchParams<{ indice: string }>();
  const { estaEnPlan } = useFavoritos();
  const ruta = obtenerSugerida(Number(indice));

  if (!ruta) {
    return (
      <Screen tono="lavanda" estiloContenido={styles.contenido}>
        <EstadoVista
          icono="route"
          texto="Esta ruta ya no está"
          acento="disponible"
          color="lila"
          degradado={['#F1E9FC', '#B9A0EA']}
          mensaje="Las rutas cerca de ti se arman al momento. Vuelve a Rutas para verlas de nuevo."
        >
          <Button titulo="Ir a Rutas" iconoIzquierda="route" onPress={() => router.navigate('/rutas')} />
        </EstadoVista>
      </Screen>
    );
  }

  // Se agrega evento por evento con el servicio del plan; los que ya estaban no se repiten
  async function agregarAlPlan() {
    if (!ruta) return { agregados: 0, yaEstaban: 0 };
    const nuevos = ruta.eventos.filter((evento) => !estaEnPlan(evento.id));
    for (const evento of nuevos) {
      await cambiarPlan(evento.id, true);
    }
    return { agregados: nuevos.length, yaEstaban: ruta.eventos.length - nuevos.length };
  }

  return (
    <DetalleRuta
      nombre={ruta.nombre}
      motivo={ruta.motivo}
      creadaPor="Armada por RunaGo para ti"
      descripcion={
        ruta.totalEventos === 1
          ? 'Un evento cerca de ti.'
          : `${ruta.totalEventos} eventos cerca de ti, en orden de fecha y hora.`
      }
      eventos={ruta.eventos}
      tramos={ruta.tramos}
      minutosTotales={ruta.minutosTotales}
      tipo={ruta.tipo}
      dias={ruta.dias}
      onAgregarPlan={agregarAlPlan}
    />
  );
}

const styles = StyleSheet.create({
  contenido: { paddingTop: 40 },
});
