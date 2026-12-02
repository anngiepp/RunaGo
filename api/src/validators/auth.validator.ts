import { z } from 'zod';

const correo = z
  .string({ error: 'El correo es obligatorio' })
  .trim()
  .toLowerCase()
  .pipe(z.email('El correo no es válido'));

// Se guarda sin @ y en minúsculas: "@Mica_EnRuta" queda "mica_enruta"
const usuario = z
  .string({ error: 'El usuario es obligatorio' })
  .trim()
  .toLowerCase()
  .transform((valor) => valor.replace(/^@/, ''))
  .pipe(
    z
      .string()
      .regex(
        /^[a-z0-9._]{3,20}$/,
        'El usuario debe tener de 3 a 20 letras, números, punto o guion bajo',
      ),
  );

// Celular peruano: 9 dígitos que empiezan con 9. Se guarda como +519XXXXXXXX
export const telefono = z
  .string({ error: 'El celular es obligatorio' })
  .transform((valor) => valor.replace(/[\s-]/g, ''))
  .pipe(
    z.string().regex(/^(\+?51)?9\d{8}$/, 'Ingresa un celular peruano de 9 dígitos (empieza con 9)'),
  )
  .transform((valor) => `+51${valor.slice(-9)}`);

const contrasena = z
  .string({ error: 'La contraseña es obligatoria' })
  .min(8, 'La contraseña debe tener al menos 8 caracteres')
  .max(72, 'La contraseña puede tener como máximo 72 caracteres');

const rol = z.enum(['EXPLORADOR', 'ORGANIZADOR'], {
  error: 'El rol debe ser EXPLORADOR u ORGANIZADOR',
});

const formatoJson = { error: 'Debes enviar los datos en formato JSON' };

// Se registra con correo o con celular (el celular necesita el código que se le envió)
export const registroSchema = z
  .object(
    {
      nombre: z
        .string({ error: 'El nombre es obligatorio' })
        .trim()
        .min(2, 'El nombre debe tener al menos 2 caracteres')
        .max(80, 'El nombre puede tener como máximo 80 caracteres'),
      usuario,
      correo: correo.optional(),
      telefono: telefono.optional(),
      codigo: z
        .string()
        .trim()
        .regex(/^\d{6}$/, 'El código tiene 6 números')
        .optional(),
      contrasena,
      rol,
    },
    formatoJson,
  )
  .refine((datos) => datos.correo || datos.telefono, {
    message: 'Ingresa tu correo o tu celular',
    path: ['correo'],
  })
  .refine((datos) => !datos.telefono || datos.codigo, {
    message: 'Ingresa el código que te enviamos al celular',
    path: ['codigo'],
  });

// Exploradores y organizadores entran con su usuario o su correo
export const loginSchema = z.object(
  {
    identificador: z
      .string({ error: 'Ingresa tu usuario o correo' })
      .trim()
      .toLowerCase()
      .min(1, 'Ingresa tu usuario o correo'),
    contrasena: z
      .string({ error: 'La contraseña es obligatoria' })
      .min(1, 'La contraseña es obligatoria'),
  },
  formatoJson,
);

// El acceso de administración sigue siendo solo con correo
export const loginAdminSchema = z.object(
  {
    correo,
    contrasena: z
      .string({ error: 'La contraseña es obligatoria' })
      .min(1, 'La contraseña es obligatoria'),
  },
  formatoJson,
);

export const codigoSchema = z.object({ telefono }, formatoJson);

export const googleSchema = z.object(
  {
    idToken: z.string({ error: 'Falta el token de Google' }).min(1, 'Falta el token de Google'),
    rol: rol.default('EXPLORADOR'),
  },
  formatoJson,
);

export type RegistroInput = z.infer<typeof registroSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type LoginAdminInput = z.infer<typeof loginAdminSchema>;
export type GoogleInput = z.infer<typeof googleSchema>;
