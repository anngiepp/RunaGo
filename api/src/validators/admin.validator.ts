import { z } from 'zod';

export const usuarioIdSchema = z.object({
  id: z.coerce
    .number({ error: 'El id del usuario no es válido' })
    .int('El id del usuario no es válido')
    .positive('El id del usuario no es válido'),
});

export const filtrosUsuariosSchema = z.object({
  rol: z.enum(['EXPLORADOR', 'ORGANIZADOR', 'ADMIN'], { error: 'El rol no es válido' }).optional(),
  q: z.string().trim().max(100).optional(),
});

export const filtrosEventosSchema = z.object({
  q: z.string().trim().max(100).optional(),
});

export const estadoUsuarioSchema = z.object(
  { activo: z.boolean({ error: 'Indica si la cuenta queda activa (true o false)' }) },
  { error: 'Debes enviar los datos en formato JSON' },
);

export const estadoEventoSchema = z.object(
  {
    estado: z.enum(['PUBLICADO', 'OCULTO'], { error: 'El estado debe ser PUBLICADO u OCULTO' }),
  },
  { error: 'Debes enviar los datos en formato JSON' },
);
