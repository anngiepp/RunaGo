const API_URL = process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000';
const TIEMPO_LIMITE = 15000;
const SIN_CONEXION = 'No pudimos conectar. Revisa tu internet e inténtalo de nuevo';

const mensajesPorEstado: Record<number, string> = {
  401: 'Tu sesión expiró. Vuelve a iniciar sesión',
  403: 'No tienes permiso para hacer esto',
  404: 'No encontramos lo que buscabas',
};

export type ErrorCampo = { campo: string; mensaje: string };

export class ApiError extends Error {
  status: number;
  detalles: ErrorCampo[];
  codigo?: string;

  constructor(status: number, mensaje: string, detalles: ErrorCampo[] = [], codigo?: string) {
    super(mensaje);
    this.status = status;
    this.detalles = detalles;
    this.codigo = codigo;
  }
}

// La API responde 403 con codigo LIMITE_PLAN cuando el plan no alcanza
export function esLimitePlan(error: unknown) {
  return error instanceof ApiError && error.codigo === 'LIMITE_PLAN';
}

let tokenActual: string | null = null;

export function usarToken(token: string | null) {
  tokenActual = token;
}

type Opciones = {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  archivo?: { contenido: Blob; tipo: string }; // se manda tal cual, por ejemplo una foto
  mensajes?: Record<number, string>;
};

export async function api<T>(
  ruta: string,
  { method = 'GET', body, archivo, mensajes }: Opciones = {},
) {
  const controlador = new AbortController();
  const temporizador = setTimeout(() => controlador.abort(), TIEMPO_LIMITE);

  let respuesta: Response;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      method,
      headers: {
        'Content-Type': archivo?.tipo ?? 'application/json',
        ...(tokenActual ? { Authorization: `Bearer ${tokenActual}` } : {}),
      },
      body: archivo ? archivo.contenido : body ? JSON.stringify(body) : undefined,
      signal: controlador.signal,
    });
  } catch {
    throw new ApiError(0, SIN_CONEXION);
  } finally {
    clearTimeout(temporizador);
  }

  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje =
      mensajes?.[respuesta.status] ??
      datos?.error ??
      mensajesPorEstado[respuesta.status] ??
      'Ocurrió un error inesperado. Inténtalo de nuevo';
    throw new ApiError(respuesta.status, mensaje, datos?.detalles ?? [], datos?.codigo);
  }

  return datos as T;
}
