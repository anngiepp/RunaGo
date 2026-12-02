import { env } from '../config/env';
import { HttpError } from './http-error';

export function storageConfigurado() {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

// Sube un archivo al bucket de Supabase Storage y devuelve su URL pública
export async function subirArchivo(ruta: string, contenido: Buffer, tipo: string) {
  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const respuesta = await fetch(`${base}/storage/v1/object/${env.SUPABASE_BUCKET}/${ruta}`, {
    method: 'POST',
    headers: {
      apikey: env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
      'Content-Type': tipo,
    },
    body: new Uint8Array(contenido),
  });

  if (!respuesta.ok) {
    console.error('Supabase Storage respondió', respuesta.status, await respuesta.text());
    throw new HttpError(502, 'No se pudo guardar la foto. Intenta de nuevo en un momento.');
  }
  return `${base}/storage/v1/object/public/${env.SUPABASE_BUCKET}/${ruta}`;
}
