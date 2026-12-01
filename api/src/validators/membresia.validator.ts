import { z } from 'zod';

// Tarjeta de prueba: solo se revisa el formato. No se guarda ni se envía a ningún servicio
const tarjetaSchema = z.object(
  {
    nombre: z
      .string({ error: 'Escribe el nombre que aparece en la tarjeta' })
      .trim()
      .min(3, 'Escribe el nombre que aparece en la tarjeta'),
    numero: z
      .string({ error: 'El número de tarjeta es obligatorio' })
      .transform((valor) => valor.replace(/\s/g, ''))
      .pipe(z.string().regex(/^\d{16}$/, 'El número de tarjeta debe tener 16 dígitos')),
    vence: z
      .string({ error: 'La fecha de vencimiento es obligatoria' })
      .trim()
      .regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'La fecha de vencimiento debe ser MM/AA')
      .refine((valor) => {
        const [mes, anio] = valor.split('/').map(Number);
        return new Date(Date.UTC(2000 + anio, mes, 1)) > new Date();
      }, 'La tarjeta está vencida'),
    cvc: z
      .string({ error: 'El CVC es obligatorio' })
      .trim()
      .regex(/^\d{3,4}$/, 'El CVC debe tener 3 o 4 dígitos'),
  },
  { error: 'Completa los datos de la tarjeta de prueba' },
);

export const cambiarPlanSchema = z.object(
  {
    plan: z.enum(['GRATUITO', 'EXPLORADOR_PREMIUM', 'ORGANIZADOR_BASICO', 'ORGANIZADOR_PRO'], {
      error: 'Elige un plan válido',
    }),
    tarjeta: tarjetaSchema.optional(),
  },
  { error: 'Debes enviar los datos en formato JSON' },
);
