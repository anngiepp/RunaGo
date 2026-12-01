import * as Location from 'expo-location';
import { ErrorUbicacion, type Ubicacion } from './ubicacionComun';

export { ErrorUbicacion, type Ubicacion };

// En Android se pide permiso con expo-location
export async function obtenerUbicacion(): Promise<Ubicacion> {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') {
    throw new ErrorUbicacion('permiso');
  }
  try {
    const posicion = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
    return { latitud: posicion.coords.latitude, longitud: posicion.coords.longitude };
  } catch {
    throw new ErrorUbicacion('no-disponible');
  }
}
