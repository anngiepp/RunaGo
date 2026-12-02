import { OAuth2Client } from 'google-auth-library';
import { env } from '../config/env';

const cliente = new OAuth2Client();

export type DatosGoogle = { googleId: string; correo: string; nombre: string };

// Revisa con Google que el token sea real y sea para nuestra app. Devuelve null si no sirve
export async function verificarTokenGoogle(idToken: string): Promise<DatosGoogle | null> {
  const ticket = await cliente
    .verifyIdToken({ idToken, audience: env.GOOGLE_CLIENT_IDS })
    .catch(() => null);
  const datos = ticket?.getPayload();
  if (!datos?.sub || !datos.email || !datos.email_verified) return null;
  return {
    googleId: datos.sub,
    correo: datos.email.toLowerCase(),
    nombre: datos.name ?? datos.email.split('@')[0],
  };
}
