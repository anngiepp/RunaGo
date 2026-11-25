export type Ubicacion = { latitud: number; longitud: number };

const MENSAJES = {
  permiso: 'Activa tu ubicación para ver rutas cerca de ti',
  'no-disponible': 'No pudimos obtener tu ubicación. Revisa que el GPS esté activo.',
};

export class ErrorUbicacion extends Error {
  tipo: keyof typeof MENSAJES;

  constructor(tipo: keyof typeof MENSAJES) {
    super(MENSAJES[tipo]);
    this.tipo = tipo;
  }
}
