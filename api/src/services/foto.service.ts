import { randomUUID } from 'node:crypto';
import { HttpError } from '../lib/http-error';
import { storageConfigurado, subirArchivo } from '../lib/storage';

const extensiones: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

// Revisa los primeros bytes: así no basta con cambiarle el Content-Type a cualquier archivo
function esImagen(contenido: Buffer, tipo: string) {
  if (tipo === 'image/jpeg')
    return contenido[0] === 0xff && contenido[1] === 0xd8 && contenido[2] === 0xff;
  if (tipo === 'image/png') return contenido.subarray(0, 4).toString('hex') === '89504e47';
  return (
    contenido.subarray(0, 4).toString('ascii') === 'RIFF' &&
    contenido.subarray(8, 12).toString('ascii') === 'WEBP'
  );
}

export async function subirFotoEvento(organizadorId: number, contenido: unknown, tipo = '') {
  if (!storageConfigurado()) {
    throw new HttpError(
      503,
      'La subida de fotos todavía no está configurada. Usa un enlace por ahora.',
    );
  }
  const extension = extensiones[tipo];
  if (
    !extension ||
    !Buffer.isBuffer(contenido) ||
    contenido.length === 0 ||
    !esImagen(contenido, tipo)
  ) {
    throw new HttpError(400, 'Sube una imagen JPG, PNG o WEBP');
  }

  const ruta = `eventos/${organizadorId}/${randomUUID()}.${extension}`;
  const url = await subirArchivo(ruta, contenido, tipo);
  return { url };
}
