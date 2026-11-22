import { z } from 'zod';
import { cercaQuerySchema } from './eventos.validator';

export const rutasPopularesQuerySchema = z.object({
  page: z.coerce.number().int('page debe ser un número entero').min(1).default(1),
  limit: z.coerce
    .number()
    .int('limit debe ser un número entero')
    .min(1, 'limit debe estar entre 1 y 50')
    .max(50, 'limit debe estar entre 1 y 50')
    .default(10),
});

export const rutasSugeridasQuerySchema = cercaQuerySchema.pick({ lat: true, lng: true });

export const rutaIdSchema = z.object({
  id: z.coerce
    .number({ error: 'El id de la ruta no es válido' })
    .int('El id de la ruta no es válido')
    .positive('El id de la ruta no es válido'),
});
