import { StyleSheet, Text, View } from 'react-native';
import { abrirComoLlegar, abrirRutaPlan } from '@/lib/comoLlegar';
import { fechaCorta } from '@/lib/formato';
import { fonts } from '@/theme';
import type { Evento } from '@/types';
import { Button } from './Button';

type Props = {
  paradas: Evento[];
  onError: (mensaje: string) => void;
  colorPrincipal?: 'lila' | 'primario';
  sinNota?: boolean;
};

// Botones de Google Maps del Plan y de las Rutas:
// - el principal lleva a la primera parada en transporte público, desde donde estás
// - el secundario abre todas las paradas de ese día juntas (Google las muestra en carro,
//   porque no calcula transporte público con varias paradas)
export function AccionesMapa({ paradas, onError, colorPrincipal = 'lila', sinNota = false }: Props) {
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
        variante={colorPrincipal}
        iconoIzquierda="pin"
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
            variante="secundario"
            iconoIzquierda="map"
            onPress={() => abrir(() => abrirRutaPlan(delPrimerDia.map((parada) => parada.lugar)))}
          />
          {sinNota ? null : <Text style={styles.nota}>
            Con varias paradas, Google Maps muestra el recorrido en carro. Para ir en transporte
            público, toca cada tramo.
          </Text>}
        </>
      ) : (
        sinNota ? null : <Text style={styles.nota}>
          En transporte público desde tu ubicación
          {variosDias ? '. Para los otros días, toca cada parada.' : ''}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  acciones: { gap: 7 },
  nota: { fontFamily: fonts.semibold, fontSize: 11, lineHeight: 15, textAlign: 'center', color: '#7A6874' },
});
