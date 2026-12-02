import { rateLimit } from 'express-rate-limit';

// Login de administración: 5 intentos fallidos por IP cada 15 minutos.
// Los intentos correctos no cuentan. El contador vive en memoria: se borra al reiniciar la API
export const limiteLoginAdmin = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo.',
  },
});

// Códigos por SMS: 5 pedidos por IP cada 15 minutos (aunque el SMS sea simulado)
export const limiteCodigo = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Pediste muchos códigos. Espera 15 minutos antes de volver a intentarlo.',
  },
});

// Fotos: 30 subidas por IP cada hora
export const limiteFotos = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    ok: false,
    error: 'Subiste muchas fotos seguidas. Espera un rato antes de volver a intentarlo.',
  },
});
