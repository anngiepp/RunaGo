import { z } from 'zod';

function texto(nombre: string, minimo: number, maximo: number) {
  return z
    .string({ error: `${nombre} es obligatorio` })
    .trim()
    .min(minimo, `${nombre} debe tener al menos ${minimo} caracteres`)
    .max(maximo, `${nombre} puede tener como máximo ${maximo} caracteres`);
}

const fechaHora = (nombre: string) =>
  z.iso
    .datetime({ offset: true, error: `${nombre} no es válida` })
    .transform((valor) => new Date(valor));

// Recuadro aproximado de Perú, para evitar coordenadas al revés o en otro país
const latitud = z.coerce
  .number({ error: 'La latitud debe ser un número' })
  .min(-18.5, 'La ubicación debe estar en Perú')
  .max(0, 'La ubicación debe estar en Perú');
const longitud = z.coerce
  .number({ error: 'La longitud debe ser un número' })
  .min(-81.5, 'La ubicación debe estar en Perú')
  .max(-68.5, 'La ubicación debe estar en Perú');

export const eventoOrganizadorSchema = z
  .object(
    {
      titulo: texto('El título', 3, 120),
      descripcion: texto('La descripción', 10, 2000),
      categoriaId: z.coerce
        .number({ error: 'Elige una categoría' })
        .int('Elige una categoría')
        .positive('Elige una categoría'),
      lugar: texto('El nombre del lugar', 2, 120),
      direccion: texto('La dirección', 3, 200),
      distrito: texto('El distrito', 2, 60),
      fechaInicio: fechaHora('La fecha de inicio').refine((fecha) => fecha > new Date(), {
        error: 'La fecha y hora deben ser futuras',
      }),
      fechaFin: fechaHora('La hora de fin').nullable().optional(),
      // null = Gratis
      precio: z.coerce
        .number({ error: 'El precio debe ser un número' })
        .positive('Si el evento es gratis, marca "Gratis"')
        .max(10000, 'El precio no puede pasar de S/ 10 000')
        .nullable(),
      imagenUrl: z
        .url({ protocol: /^https?$/, error: 'La imagen debe ser una URL que empiece con http' })
        .nullable()
        .optional(),
      latitud,
      longitud,
    },
    { error: 'Debes enviar los datos en formato JSON' },
  )
  .refine((datos) => !datos.fechaFin || datos.fechaFin > datos.fechaInicio, {
    error: 'La hora de fin debe ser después del inicio',
    path: ['fechaFin'],
  });

export type EventoOrganizadorInput = z.infer<typeof eventoOrganizadorSchema>;
