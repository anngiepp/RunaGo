import { ErrorUbicacion, type Ubicacion } from './ubicacionComun';

export { ErrorUbicacion, type Ubicacion };

// En web se usa la ubicación del navegador (pide permiso la primera vez)
export function obtenerUbicacion(): Promise<Ubicacion> {
  return new Promise((resolve, reject) => {
    if (!('geolocation' in navigator)) {
      reject(new ErrorUbicacion('no-disponible'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (posicion) =>
        resolve({ latitud: posicion.coords.latitude, longitud: posicion.coords.longitude }),
      (error) =>
        reject(
          new ErrorUbicacion(error.code === error.PERMISSION_DENIED ? 'permiso' : 'no-disponible'),
        ),
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 5 * 60 * 1000 },
    );
  });
}
