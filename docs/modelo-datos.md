# Modelo de datos de RunaGo

El modelo está definido con Prisma en `api/prisma/schema.prisma` y parte del diagrama entidad-relación (`docs/er-runago.mmd`).

Los modelos usan nombres en español sin tildes. En la base, las tablas y columnas van en plural y snake_case, igual que en el diagrama (por ejemplo, `Usuario.contrasenaHash` → `usuarios.contrasena_hash`).

## Usuario (`usuarios`)

| Campo          | Tipo                                         | Notas                                                                                                            |
| -------------- | -------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| id             | Int                                          | PK, autoincremental                                                                                              |
| nombre         | String                                       |                                                                                                                  |
| correo         | String                                       | Único                                                                                                            |
| contrasenaHash | String                                       | Hash con bcrypt                                                                                                  |
| rol            | Enum: `EXPLORADOR` · `ORGANIZADOR` · `ADMIN` | Por defecto `EXPLORADOR`                                                                                         |
| activo         | Boolean                                      | Por defecto `true`. En `false` (lo desactiva un administrador) no puede iniciar sesión y su token deja de servir |
| creadoEn       | DateTime                                     | Fecha de registro                                                                                                |

**Relaciones:** publica muchos `Evento` (como organizador), tiene muchos `Favorito`, `InteresUsuario`, `Membresia`, `Pago`, `Resena` y `RutaGuardada`. Si se borra un usuario, se borran sus eventos, favoritos, intereses, membresías, pagos, reseñas y rutas guardadas.

## Categoria (`categorias`)

| Campo  | Tipo   | Notas               |
| ------ | ------ | ------------------- |
| id     | Int    | PK, autoincremental |
| nombre | String | Único               |

Las categorías también son los intereses de los usuarios (géneros, subculturas y tipos de evento).

**Relaciones:** clasifica muchos `Evento` y aparece en muchos `InteresUsuario`. No se puede borrar una categoría que tenga eventos.

## Lugar (`lugares`)

| Campo              | Tipo    | Notas                                                                     |
| ------------------ | ------- | ------------------------------------------------------------------------- |
| id                 | Int     | PK, autoincremental                                                       |
| nombre             | String  |                                                                           |
| direccion          | String  |                                                                           |
| distrito           | String  |                                                                           |
| latitud            | Float   |                                                                           |
| longitud           | Float   |                                                                           |
| paraderoCercano    | String? | Opcional. Estación o paradero más cercano, por ejemplo "Estación Bulevar" |
| servicioTransporte | String? | Opcional. Por ejemplo "Metropolitano" o "Metro de Lima · Línea 1"         |
| minutosAPie        | Int?    | Opcional. Minutos caminando desde el paradero                             |

**Relaciones:** aloja muchos `Evento`. No se puede borrar un lugar que tenga eventos.

## Evento (`eventos`)

| Campo            | Tipo                         | Notas                                                           |
| ---------------- | ---------------------------- | --------------------------------------------------------------- |
| id               | Int                          | PK, autoincremental                                             |
| organizadorId    | Int                          | FK → Usuario                                                    |
| categoriaId      | Int                          | FK → Categoria                                                  |
| lugarId          | Int                          | FK → Lugar                                                      |
| titulo           | String                       |                                                                 |
| descripcion      | String                       |                                                                 |
| etiquetas        | String[]                     | Lista de texto, por defecto vacía                               |
| fechaInicio      | DateTime                     |                                                                 |
| fechaFin         | DateTime?                    | Opcional                                                        |
| latitud          | Float                        |                                                                 |
| longitud         | Float                        |                                                                 |
| imagenUrl        | String?                      | Opcional                                                        |
| precioReferencia | Decimal(8,2)?                | Opcional, solo informativo (no se venden entradas)              |
| estado           | Enum: `PUBLICADO` · `OCULTO` | Por defecto `PUBLICADO`                                         |
| creadoEn         | DateTime                     | Cuándo se publicó. Sirve para el límite mensual del organizador |

**Relaciones:** pertenece a un `Usuario` (organizador), una `Categoria` y un `Lugar`. Tiene muchos `Favorito`, `Resena` y `RutaEvento`, que se borran si se borra el evento.

**Índices:** `fechaInicio`, `categoriaId`, `lugarId` y `organizadorId` + `creadoEn` (para contar los eventos del mes).

## Favorito (`favoritos`)

| Campo      | Tipo     | Notas                                             |
| ---------- | -------- | ------------------------------------------------- |
| usuarioId  | Int      | PK compuesta, FK → Usuario                        |
| eventoId   | Int      | PK compuesta, FK → Evento                         |
| guardadoEn | DateTime | Fecha en que se guardó                            |
| enPlan     | Boolean  | Si está en el plan de salida. Por defecto `false` |

## InteresUsuario (`intereses_usuario`)

| Campo       | Tipo | Notas                        |
| ----------- | ---- | ---------------------------- |
| usuarioId   | Int  | PK compuesta, FK → Usuario   |
| categoriaId | Int  | PK compuesta, FK → Categoria |

## Membresia (`membresias`)

| Campo       | Tipo                                                                  | Notas                |
| ----------- | --------------------------------------------------------------------- | -------------------- |
| id          | Int                                                                   | PK, autoincremental  |
| usuarioId   | Int                                                                   | FK → Usuario         |
| plan        | Enum: `EXPLORADOR_PREMIUM` · `ORGANIZADOR_BASICO` · `ORGANIZADOR_PRO` |                      |
| estado      | Enum: `ACTIVA` · `VENCIDA` · `CANCELADA`                              | Por defecto `ACTIVA` |
| fechaInicio | Date                                                                  |                      |
| fechaFin    | Date                                                                  |                      |

- El plan **Gratuito** no se guarda: es no tener una membresía `ACTIVA`.
- Al cambiar de plan, la membresía activa pasa a `CANCELADA` y se crea otra que dura 30 días.

## Pago (`pagos`)

| Campo     | Tipo                 | Notas                    |
| --------- | -------------------- | ------------------------ |
| id        | Int                  | PK, autoincremental      |
| usuarioId | Int                  | FK → Usuario             |
| plan      | Enum `PlanMembresia` | El plan que se pagó      |
| monto     | Decimal(8,2)         | 9.90, 15.90 o 29.90      |
| estado    | Enum: `SIMULADO`     | Por defecto `SIMULADO`   |
| creadoEn  | DateTime             | Fecha del pago de prueba |

Los pagos son de prueba: no se cobra nada y **no se guarda ningún dato de la tarjeta**. Solo queda el plan, el monto, la fecha y el estado. Si se borra el usuario, se borran sus pagos.

**Índices:** `usuarioId`.

## Resena (`resenas`)

| Campo        | Tipo     | Notas                                     |
| ------------ | -------- | ----------------------------------------- |
| id           | Int      | PK, autoincremental                       |
| usuarioId    | Int      | FK → Usuario                              |
| eventoId     | Int      | FK → Evento                               |
| calificacion | Int      | De 1 a 5 (restricción `CHECK` en la base) |
| comentario   | String   |                                           |
| creadaEn     | DateTime | Fecha de creación                         |

**Restricción única:** un usuario solo puede dejar una reseña por evento (`usuarioId` + `eventoId`).

**Índices:** `eventoId`.

**Relaciones:** tiene muchas `Foto`, que se borran si se borra la reseña.

## Foto (`fotos`)

| Campo    | Tipo   | Notas               |
| -------- | ------ | ------------------- |
| id       | Int    | PK, autoincremental |
| resenaId | Int    | FK → Resena         |
| url      | String |                     |

## Ruta (`rutas`)

| Campo         | Tipo     | Notas                                            |
| ------------- | -------- | ------------------------------------------------ |
| id            | Int      | PK, autoincremental                              |
| nombre        | String   | Único                                            |
| descripcion   | String   | Una frase                                        |
| activa        | Boolean  | Por defecto `true`. Las inactivas no se muestran |
| vecesAgregada | Int      | Veces que se agregó al plan. Por defecto `0`     |
| creadaEn      | DateTime | Fecha de creación                                |

Son las rutas populares (curadas). Las rutas sugeridas no se guardan: se calculan al momento. El tipo de ruta (de un día o de semana) tampoco se guarda: la API lo calcula con las fechas de sus eventos.

**Relaciones:** tiene muchos `RutaEvento` y `RutaGuardada`, que se borran si se borra la ruta.

## RutaEvento (`rutas_eventos`)

| Campo    | Tipo | Notas                         |
| -------- | ---- | ----------------------------- |
| rutaId   | Int  | PK compuesta, FK → Ruta       |
| eventoId | Int  | PK compuesta, FK → Evento     |
| orden    | Int  | Posición en la ruta, de 1 a 4 |

**Restricción única:** `rutaId` + `orden` (no hay dos eventos en la misma posición). La PK evita repetir un evento en la misma ruta.

**Índices:** `eventoId`.

## RutaGuardada (`rutas_guardadas`)

| Campo     | Tipo     | Notas                      |
| --------- | -------- | -------------------------- |
| usuarioId | Int      | PK compuesta, FK → Usuario |
| rutaId    | Int      | PK compuesta, FK → Ruta    |
| creadaEn  | DateTime | Fecha en que se guardó     |

Un usuario guarda cada ruta una sola vez (PK `usuarioId` + `rutaId`).

**Índices:** `rutaId`.

## Seguridad en Supabase

La migración inicial activa RLS (Row Level Security) en todas las tablas. Así nadie puede leerlas directamente con la clave anónima de Supabase; todo pasa por la API, que se conecta con Prisma.

## Datos de ejemplo (seed)

`npm run db:seed` crea 15 categorías, 8 lugares de Lima (coordenadas y ficha de transporte aproximadas), 30 eventos ficticios con fechas en los próximos 30 días, 8 rutas populares armadas solo con esos eventos (5 de un día y 3 de semana, ninguna de más de 7 días), 1 administrador (`ADMIN_EMAIL` / `ADMIN_PASSWORD`) y 2 organizadores de prueba (`organizador1@runago.test` y `organizador2@runago.test`).

Además crea los **usuarios de prueba por rol y plan** (explorador gratuito y premium; organizador gratuito, básico y pro; y un administrador de prueba), con la contraseña documentada en `api/README.md`. Cada vez que se corre, esos usuarios vuelven a su estado inicial (activos, con su plan, sus eventos en Mi plan y los eventos del organizador gratuito) y los eventos de ejemplo vuelven a quedar publicados, así se puede ensayar la demo varias veces.

Se puede correr varias veces sin duplicar datos. La contraseña de los organizadores sale de `ORGANIZADOR_PASSWORD` o, si no existe, se genera al azar y se muestra una sola vez en la consola, al crearlos.

## Recrear todo desde cero

Desde `api/`:

```bash
npx prisma migrate reset   # borra la base, vuelve a aplicar las migraciones
npm run db:seed            # carga los datos de ejemplo
```

⚠️ `migrate reset` borra **todos** los datos de la base a la que apunta `DIRECT_URL`.

Para aplicar cambios nuevos del schema durante el desarrollo:

```bash
npm run db:migrate -- --name nombre_del_cambio
```
