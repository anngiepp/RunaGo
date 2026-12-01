import { StyleSheet, Text, View } from 'react-native';
import { abrirComoLlegar, abrirRutaPlan } from '@/lib/comoLlegar';
import { fechaCorta } from '@/lib/formato';
import { colors, spacing, text } from '@/theme';
import type { Evento } from '@/types';
import { Button } from './Button';

type Props = {
  paradas: Evento[];
  onError: (mensaje: string) => void;
};

// Botones de Google Maps del Plan y de las Rutas:
// - el principal lleva a la primera parada en transporte público, desde donde estás
// - el secundario abre todas las paradas de ese día juntas (Google las muestra en carro,
//   porque no calcula transporte público con varias paradas)
export function AccionesMapa({ paradas, onError }: Props) {
  if (paradas.length === 0) return null;

  const primera = paradas[0];
  const delPrimerDia = paradas.filter(
    (parada) => fechaCorta(parada.fechaInicio) === fechaCorta(primera.fechaInicio),
  );
  const variosDias = delPrimerDia.length < paradas.length;

  async function abrir(accion: () => Promise<void>) {
    try {
      await accion();
    } catch (e) {
      onError(e instanceof Error ? e.message : 'No pudimos abrir Google Maps.');
    }
  }

  return (
    <View style={styles.acciones}>
      <Button
        titulo={paradas.length === 1 ? 'Cómo llegar' : 'Cómo llegar a la primera parada'}
        variante="contorno"
        iconoDerecha="bus-outline"
        onPress={() => abrir(() => abrirComoLlegar(primera.lugar))}
      />
      {delPrimerDia.length > 1 ? (
        <>
          <Button
            titulo={
              variosDias
                ? `Ver la ruta del ${fechaCorta(primera.fechaInicio)} en Google Maps`
                : 'Abrir ruta completa en Google Maps'
            }
            variante="texto"
            iconoDerecha="map-outline"
            onPress={() => abrir(() => abrirRutaPlan(delPrimerDia.map((parada) => parada.lugar)))}
          />
          <Text style={[text.cuerpoSm, styles.nota]}>
            Con varias paradas, Google Maps muestra el recorrido en carro. Para ir en transporte
            público, toca cada tramo.
          </Text>
        </>
      ) : (
        <Text style={[text.cuerpoSm, styles.nota]}>
          En transporte público desde tu ubicación
          {variosDias ? '. Para los otros días, toca cada parada.' : ''}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  acciones: {
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  nota: {
    textAlign: 'center',
    color: colors.textoSuave,
  },
});
