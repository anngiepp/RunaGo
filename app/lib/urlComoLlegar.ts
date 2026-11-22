export type Coordenadas = {
  latitud: number;
  longitud: number;
};

const URL_BASE = 'https://www.google.com/maps/dir/?api=1';

function esCoordenadaValida({ latitud, longitud }: Coordenadas) {
  return (
    typeof latitud === 'number' &&
    typeof longitud === 'number' &&
    Number.isFinite(latitud) &&
    Number.isFinite(longitud) &&
    Math.abs(latitud) <= 90 &&
    Math.abs(longitud) <= 180
  );
}

export function construirUrlComoLlegar(destino: Coordenadas, origen?: Coordenadas) {
  if (!esCoordenadaValida(destino)) {
    throw new Error('Las coordenadas del destino no son válidas.');
  }
  if (origen && !esCoordenadaValida(origen)) {
    throw new Error('Las coordenadas de origen no son válidas.');
  }

  let url = `${URL_BASE}&destination=${destino.latitud},${destino.longitud}&travelmode=transit`;
  // Sin origen, Google Maps usa la ubicación actual del usuario
  if (origen) {
    url += `&origin=${origen.latitud},${origen.longitud}`;
  }
  return url;
}

// Google Maps acepta hasta 9 paradas intermedias en un enlace
export const MAXIMO_PARADAS = 10;

// Ruta con varias paradas, en orden, desde la ubicación actual.
// Google Maps no calcula transporte público con paradas intermedias, así que este
// enlace no fija el modo: cada tramo en transporte público se abre con construirUrlComoLlegar.
export function construirUrlRutaPlan(paradas: Coordenadas[]) {
  if (paradas.length === 0) {
    throw new Error('El plan no tiene paradas.');
  }
  if (paradas.length > MAXIMO_PARADAS) {
    throw new Error(`Google Maps admite hasta ${MAXIMO_PARADAS} paradas por ruta.`);
  }
  if (!paradas.every(esCoordenadaValida)) {
    throw new Error('Las coordenadas de una parada no son válidas.');
  }
  if (paradas.length === 1) {
    return construirUrlComoLlegar(paradas[0]);
  }

  const destino = paradas[paradas.length - 1];
  const intermedias = paradas
    .slice(0, -1)
    .map((parada) => `${parada.latitud},${parada.longitud}`)
    .join('%7C');
  return `${URL_BASE}&destination=${destino.latitud},${destino.longitud}&waypoints=${intermedias}`;
}
