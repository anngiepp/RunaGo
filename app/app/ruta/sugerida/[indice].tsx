import { StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { router, useLocalSearchParams } from 'expo-router';
import { Button, DetalleRuta, Screen } from '@/components';
import { useFavoritos } from '@/context/FavoritosContext';
import { cambiarPlan } from '@/services/favoritos';
import { obtenerSugerida } from '@/services/rutas';
import { colors, spacing, text } from '@/theme';

// Las rutas sugeridas no tienen id en la API: el detalle usa los datos que llegaron en la lista
export default function DetalleRutaSugeridaScreen() {
  const { indice } = useLocalSearchParams<{ indice: string }>();
  const { estaEnPlan } = useFavoritos();
  const ruta = obtenerSugerida(Number(indice));

  if (!ruta) {
    return (
      <Screen>
        <View style={styles.estado}>
          <Ionicons name="navigate-outline" size={40} color={colors.primario} />
          <Text style={[text.tituloMd, styles.centro]}>Esta ruta ya no está disponible</Text>
          <Text style={[text.cuerpo, styles.centro]}>
            Las rutas cerca de ti se arman al momento. Vuelve a Rutas para verlas de nuevo.
          </Text>
          <Button titulo="Ir a Rutas" onPress={() => router.navigate('/rutas')} />
        </View>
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
  estado: {
    minHeight: 320,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
  },
  centro: {
    textAlign: 'center',
  },
});
