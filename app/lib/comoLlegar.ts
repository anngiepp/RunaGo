import { Linking, Platform } from 'react-native';
import { construirUrlComoLlegar, construirUrlRutaPlan, type Coordenadas } from './urlComoLlegar';

export { construirUrlComoLlegar, construirUrlRutaPlan, type Coordenadas };

const MENSAJE_ERROR = 'No pudimos abrir Google Maps. Inténtalo de nuevo.';

// En web abre una pestaña nueva y en Android usa Linking. Si falla, lanza un error en español.
async function abrirEnMaps(url: string) {
  if (Platform.OS === 'web') {
    const pestana = window.open(url, '_blank');
    if (!pestana) {
      throw new Error('Tu navegador bloqueó la pestaña nueva. Permite las ventanas emergentes.');
    }
    pestana.opener = null;
    return;
  }

  try {
    await Linking.openURL(url);
  } catch {
    throw new Error(MENSAJE_ERROR);
  }
}

// Ruta en transporte público hasta el destino (desde la ubicación actual o desde un origen)
export async function abrirComoLlegar(destino: Coordenadas, origen?: Coordenadas) {
  await abrirEnMaps(construirUrlComoLlegar(destino, origen));
}

// Ruta con todas las paradas del plan, en orden
export async function abrirRutaPlan(paradas: Coordenadas[]) {
  await abrirEnMaps(construirUrlRutaPlan(paradas));
}
