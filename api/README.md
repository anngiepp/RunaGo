# api/

API REST de RunaGo con Express 5 + TypeScript + Prisma 7 (PostgreSQL en Supabase).

## Instalación

Desde la carpeta `api/`:

```bash
npm install
```

Al instalar se ejecuta `prisma generate`, que crea el cliente de Prisma en `src/generated/` (esa carpeta no se sube a git).

## Variables de entorno

Copia `.env.example` como `.env` y completa tus datos:

| Variable               | Obligatoria | Para qué sirve                                                                |
| ---------------------- | ----------- | ----------------------------------------------------------------------------- |
| `PORT`                 | Sí          | Puerto de la API (por ejemplo `3000`)                                         |
| `DATABASE_URL`         | Sí          | Conexión que usa la app (Supabase, _Transaction pooler_, puerto 6543)         |
| `DIRECT_URL`           | Sí          | Conexión para migraciones de Prisma (Supabase, _Session pooler_, puerto 5432) |
| `CORS_ORIGIN`          | No          | Orígenes permitidos, separados por coma. Por defecto `http://localhost:8081`  |
| `JWT_SECRET`           | Sí          | Clave para firmar los tokens. Mínimo 32 caracteres                            |
| `JWT_EXPIRES_IN`       | No          | Duración de la sesión. Por defecto `7d`                                       |
| `ADMIN_EMAIL`          | Para seed   | Correo del administrador que crea `npm run db:seed`                           |
| `ADMIN_PASSWORD`       | Para seed   | Contraseña de ese administrador                                               |
| `ORGANIZADOR_PASSWORD` | No          | Contraseña de los organizadores de prueba del seed                            |

Si falta una variable obligatoria, el servidor no arranca y muestra cuál falta.

Para generar un `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Cómo correrlo

```bash
npm run dev         # desarrollo, se recarga solo al guardar
npm run build       # genera el cliente de Prisma y compila a dist/
npm start           # corre la versión compilada
npm test            # pruebas con vitest (no usan la base real)
npm run db:migrate  # aplica migraciones en desarrollo
npm run db:seed     # carga datos de ejemplo
```

## Endpoints

Las rutas con token necesitan la cabecera `Authorization: Bearer <token>`. Las respuestas correctas vienen como `{ "ok": true, ... }` y los errores siempre como `{ "ok": false, "error": "mensaje en español" }`.

| Método | Ruta                       | Token       | Qué hace                                                                 |
| ------ | -------------------------- | ----------- | ------------------------------------------------------------------------ |
| GET    | `/health`                  | No          | Responde `{ "ok": true }`                                                |
| GET    | `/health/db`               | No          | Prueba la conexión a la base. 503 si no conecta                          |
| POST   | `/auth/registro`           | No          | Crea una cuenta de explorador u organizador                              |
| POST   | `/auth/login`              | No          | Entra con usuario o correo; devuelve token y datos (no acepta admins)    |
| POST   | `/auth/codigo`             | No          | Código para registrarse con celular (SMS simulado, 5 pedidos / 15 min)   |
| POST   | `/auth/google`             | No          | Entra o crea la cuenta con Google (necesita `GOOGLE_CLIENT_IDS`)         |
| POST   | `/auth/admin/login`        | No          | Login solo para administradores (máximo 5 intentos fallidos cada 15 min) |
| GET    | `/events`                  | Opcional    | Lista eventos próximos con filtros y paginación                          |
| GET    | `/events/near`             | Opcional    | Eventos cercanos a un punto, ordenados por distancia                     |
| GET    | `/events/:id`              | Opcional    | Detalle de un evento                                                     |
| GET    | `/categories`              | No          | Lista las categorías (son los intereses)                                 |
| GET    | `/districts`               | No          | Lista los distritos donde hay lugares                                    |
| GET    | `/me`                      | Sí          | Datos del usuario actual con sus intereses                               |
| PATCH  | `/me`                      | Sí          | Cambia el nombre                                                         |
| PUT    | `/me/interests`            | Sí          | Reemplaza los intereses del usuario                                      |
| GET    | `/favorites`               | Sí          | Lista los eventos guardados                                              |
| POST   | `/favorites/:eventId`      | Sí          | Guarda un evento en favoritos                                            |
| DELETE | `/favorites/:eventId`      | Sí          | Quita un evento de favoritos                                             |
| PUT    | `/favorites/:eventId/plan` | Sí          | Agrega o quita un evento del plan de salida                              |
| GET    | `/plan`                    | Sí          | Plan de salida ordenado por fecha, con los tramos del mismo día          |
| GET    | `/recommendations`         | Sí          | Los 10 eventos recomendados para el usuario, o los populares             |
| GET    | `/routes/popular`          | Opcional    | Rutas populares ordenadas por popularidad                                |
| GET    | `/routes/suggested`        | Opcional    | Hasta 3 rutas armadas con los eventos cerca de ti                        |
| GET    | `/routes/:id`              | Opcional    | Detalle de una ruta con sus eventos en orden y tramos                    |
| POST   | `/routes/:id/save`         | Sí          | Guarda una ruta                                                          |
| DELETE | `/routes/:id/save`         | Sí          | Quita una ruta de guardadas                                              |
| GET    | `/me/routes`               | Sí          | Rutas guardadas del usuario                                              |
| POST   | `/routes/:id/plan`         | Sí          | Agrega todos los eventos de la ruta al plan de salida                    |
| GET    | `/me/membership`           | Sí          | Plan actual, uso del límite y planes de su rol                           |
| POST   | `/me/membership`           | Sí          | Cambia de plan (con pago de prueba si el plan cuesta)                    |
| GET    | `/organizer/events`        | Organizador | Eventos del organizador, con su estado                                   |
| GET    | `/organizer/events/:id`    | Organizador | Un evento suyo, para editarlo                                            |
| POST   | `/organizer/events`        | Organizador | Crea un evento (respeta el límite del plan)                              |
| PUT    | `/organizer/events/:id`    | Organizador | Edita un evento suyo                                                     |
| DELETE | `/organizer/events/:id`    | Organizador | Elimina un evento suyo                                                   |

`GET /categorias` y `PUT /me/intereses` siguen funcionando con sus nombres anteriores, porque la app los usa desde el Sprint 1.

**Token opcional:** en `/events`, `/events/near`, `/events/:id` y las rutas, si llega un token válido cada evento trae `esFavorito` (y cada ruta, `esGuardada`). Sin token, o con un token inválido, responden igual pero sin ese campo.

### Cómo viene un evento

```json
{
  "id": 1,
  "titulo": "Noche de Guitarras Eléctricas Vol. 3",
  "descripcion": "...",
  "etiquetas": ["rock", "en vivo"],
  "fechaInicio": "2026-11-15T01:00:00.000Z",
  "fechaFin": "2026-11-15T04:00:00.000Z",
  "latitud": -12.1495,
  "longitud": -77.0228,
  "imagenUrl": null,
  "precioReferencia": 35,
  "categoria": { "id": 1, "nombre": "Rock" },
  "lugar": {
    "id": 7,
    "nombre": "Bajada de Baños",
    "direccion": "Bajada de Baños s/n",
    "distrito": "Barranco",
    "latitud": -12.1495,
    "longitud": -77.0228,
    "paraderoCercano": "Estación Bulevar",
    "servicioTransporte": "Metropolitano",
    "minutosAPie": 7
  },
  "organizador": { "nombre": "Colectivo Sonido Lima (prueba)" },
  "esFavorito": false
}
```

- `precioReferencia` es solo un precio **referencial** en soles (`null` = libre). RunaGo no vende entradas.
- `etiquetas` son los intereses o temas del evento, además de su `categoria`.
- La ficha de transporte del lugar (`paraderoCercano`, `servicioTransporte`, `minutosAPie`) es opcional y puede venir en `null`.

### GET /events

Solo devuelve eventos **publicados que todavía no terminan**, ordenados por fecha de inicio.

| Parámetro  | Ejemplo      | Qué hace                                                            |
| ---------- | ------------ | ------------------------------------------------------------------- |
| `page`     | `2`          | Página. Por defecto 1                                               |
| `limit`    | `10`         | Eventos por página, de 1 a 50. Por defecto 20                       |
| `category` | `4`          | Id de la categoría                                                  |
| `interest` | `jazz`       | Nombre de una categoría o una etiqueta (sin distinguir mayúsculas)  |
| `district` | `Barranco`   | Distrito del lugar (sin distinguir mayúsculas)                      |
| `q`        | `trivia`     | Busca en el título, la descripción y las etiquetas                  |
| `from`     | `2026-11-20` | Desde ese día (hora de Lima). También acepta una fecha ISO completa |
| `to`       | `2026-11-25` | Hasta ese día, incluido (hora de Lima)                              |

Ejemplos:

```
GET /events
GET /events?page=2&limit=10
GET /events?category=4
GET /events?interest=jazz&district=Barranco
GET /events?q=feria
GET /events?from=2026-11-20&to=2026-11-25
```

Responde `{ "ok": true, "eventos": [...], "pagina": 1, "porPagina": 20, "total": 30, "totalPaginas": 2 }`.

### GET /events/near

```
GET /events/near?lat=-12.1495&lng=-77.0228
GET /events/near?lat=-12.1495&lng=-77.0228&radiusKm=10
```

- `lat` y `lng` son obligatorios. `radiusKm` va de 0.1 a 50 y por defecto es 5.
- Cada evento trae `distanciaKm` en línea recta (fórmula de Haversine), y vienen del más cercano al más lejano.
- Responde `{ "ok": true, "eventos": [...], "radioKm": 5, "total": 6 }`. Si las coordenadas no son válidas, responde `400`.

### GET /events/:id

```
GET /events/1
```

Responde `{ "ok": true, "evento": {...} }` con todos los datos del evento y además `resenas: { promedio, total }`. Si no existe o está oculto, responde `404` con `"No encontramos ese evento"`.

### GET /categories y GET /districts

```
GET /categories   → { "ok": true, "categorias": [{ "id", "nombre" }] }
GET /districts    → { "ok": true, "distritos": ["Barranco", "Cercado de Lima", ...] }
```

### PATCH /me

```json
{ "nombre": "Micaela Ríos" }
```

Responde el perfil actualizado. El nombre debe tener entre 2 y 80 caracteres.

### PUT /me/interests

```json
{ "categoriaIds": [1, 3, 7] }
```

Reemplaza todos los intereses por los de la lista (una lista vacía los borra todos). Responde el usuario actualizado, o `400` si alguna categoría no existe.

### Favoritos

```
POST   /favorites/12   → 201 { "ok": true, "favorito": { "eventoId": 12, "enPlan": false, "guardadoEn": "..." } }
DELETE /favorites/12   → { "ok": true }
GET    /favorites      → { "ok": true, "favoritos": [...], "total": 3 }
```

- Guardar dos veces el mismo evento no lo duplica. Si el evento no existe, responde `404`.
- Quitar un evento que no estaba guardado también responde `ok`.
- En `GET /favorites`, cada evento trae `enPlan` y `guardadoEn`. Vienen del más reciente al más antiguo.

### Plan de salida

```
PUT /favorites/12/plan
{ "enPlan": true }
```

Agregar un evento al plan también lo guarda en favoritos. Con `{ "enPlan": false }` sale del plan pero sigue en favoritos.

```
GET /plan
```

```json
{
  "ok": true,
  "paradas": [
    { "id": 1, "...": "..." },
    { "id": 5, "...": "..." }
  ],
  "tramos": [
    {
      "desdeEventoId": 1,
      "hastaEventoId": 5,
      "distanciaKm": 11.48,
      "minutos": 35,
      "modo": "TRANSPORTE_PUBLICO"
    }
  ],
  "minutosTotales": 35
}
```

- Las paradas son los eventos con `enPlan: true` que todavía no terminan, ordenados por fecha.
- Hay un tramo entre cada par de paradas seguidas **del mismo día** (en hora de Lima). Entre paradas de días distintos no hay tramo, porque no tiene sentido calcular un traslado de un día a otro; por eso `tramos` puede tener menos elementos que paradas − 1.
- **Supuestos para estimar los tramos:**
  - la distancia es en línea recta (Haversine), no por calles
  - menos de 1 km se camina a **5 km/h** (`modo: "A_PIE"`)
  - desde 1 km se va en transporte público a unos **20 km/h** (`modo: "TRANSPORTE_PUBLICO"`)
  - los minutos se redondean hacia arriba, con un mínimo de 1

  Son tiempos estimados, como avisa la pantalla del plan.

### GET /recommendations

```
GET /recommendations
GET /recommendations?lat=-12.1495&lng=-77.0228
```

Recomendador propio basado en contenido (sin IA externa), en `src/services/recommender.service.ts`. Por ahora está disponible para todos los usuarios con sesión. Revisa los eventos próximos y les da un puntaje:

| Parte                       | Puntos                                                                                 |
| --------------------------- | -------------------------------------------------------------------------------------- |
| Intereses en común          | 3 por cada interés del usuario que coincide con la categoría o una etiqueta del evento |
| Cercanía (si hay ubicación) | De 3 (a 0 km) a 0 (a 20 km o más)                                                      |
| Cercanía de la fecha        | De 2 (hoy) a 0 (en 30 días o más)                                                      |

- Las coincidencias no distinguen mayúsculas ni tildes ("Electrónica" = "electronica").
- Devuelve `fuente: "intereses"` y los 10 mejores con `puntaje`, `motivo` (por ejemplo `"Coincide con: rock, indie"`, `"Está cerca de ti"` o `"Es pronto"`), `coincidencias`, `distanciaKm` si enviaste ubicación y `esFavorito`.
- Si el usuario no tiene intereses o ninguno coincide con un evento, devuelve `fuente: "populares"`: los 10 eventos más guardados (si empatan, el más pronto), con `motivo: "Popular en RunaGo"`.
- `lat` y `lng` son opcionales, pero deben ir juntos.

### Rutas

Una **ruta** es una lista ordenada de 1 a 4 eventos para hacer en una salida. Hay dos tipos:

- **Populares:** están guardadas en la base (tablas `rutas` y `rutas_eventos`) y el seed crea 8.
- **Sugeridas:** se arman al momento con los eventos cercanos al usuario y no se guardan.

Cada ruta trae su `tipo`, que se calcula solo a partir de las fechas de sus eventos (en hora de Lima). No es un campo de la base:

| `tipo`   | Cuándo                                            | Tramos                                           |
| -------- | ------------------------------------------------- | ------------------------------------------------ |
| `UN_DIA` | Todos los eventos caen el mismo día               | Entre cada par de paradas, a pie o en transporte |
| `SEMANA` | Los eventos entran en **7 días seguidos o menos** | Solo entre paradas del mismo día                 |

También trae `dias`, el número de días distintos que ocupa. Una ruta que pasa de 7 días no se permite:

- el seed no la crea (se detiene con un error)
- `GET /routes/popular` y `GET /me/routes` no la muestran
- `GET /routes/:id` y `POST /routes/:id/plan` responden `409` con `"Esta ruta ya no entra en 7 días"`

Las rutas no venden nada ni agregan precios: cada evento conserva su precio referencial. Solo se muestran los eventos que todavía no terminan. Si una ruta popular se queda sin eventos próximos, deja de aparecer; vuelve al correr el seed otra vez, porque el seed calcula las fechas desde hoy.

#### GET /routes/popular

```
GET /routes/popular
GET /routes/popular?page=2&limit=5
```

- `page` empieza en 1. `limit` va de 1 a 50 y por defecto es 10.
- Vienen ordenadas por `popularidad` = guardadas × 2 + veces agregada al plan + coincidencias con tus intereses.
- Las coincidencias son los eventos de la ruta cuya categoría o etiqueta coincide con un interés del usuario, y solo cuentan si hay sesión.

```json
{
  "ok": true,
  "rutas": [
    {
      "id": 7,
      "nombre": "Del Centro al mar en transporte",
      "descripcion": "Del Cercado a Barranco pasando por Miraflores, en un solo día.",
      "tipo": "UN_DIA",
      "dias": 1,
      "totalEventos": 3,
      "guardadas": 4,
      "esGuardada": false,
      "popularidad": 11,
      "eventos": [
        {
          "id": 17,
          "titulo": "Ciclo de Cine Peruano Inventado",
          "categoria": { "id": 9, "nombre": "Cine" },
          "fechaInicio": "2026-12-01T16:00:00.000Z",
          "distrito": "Cercado de Lima"
        }
      ]
    }
  ],
  "pagina": 1,
  "porPagina": 10,
  "total": 8,
  "totalPaginas": 1
}
```

`esGuardada` solo viene si hay sesión.

#### GET /routes/suggested

```
GET /routes/suggested?lat=-12.1211&lng=-77.0296   (Miraflores)
GET /routes/suggested?lat=-12.1495&lng=-77.0228   (Barranco)
```

`lat` y `lng` son obligatorios. Toma los eventos a **5 km o menos** que empiezan en los **próximos 7 días**, para que cada ruta se pueda hacer en una semana, y arma **hasta 3 rutas de 1 a 4 eventos**:

1. **Con sesión:** la primera ruta junta los eventos que coinciden con tus intereses (hasta 4, los mejor puntuados por el recomendador). Su motivo es, por ejemplo, `"Coincide con: rock, indie"`.
2. **Rutas de un día:** cada día que tiene 2 o más eventos cerca da una ruta de ese día, con los más cercanos. Primero van los días con más eventos. Su motivo es `"Cerca de ti"`.
3. **Ruta de la semana:** con los eventos sueltos que sobran, una ruta con los más cercanos.

- **Orden de cada ruta:** por fecha y hora, como se haría la salida. Si dos eventos empiezan a la misma hora, va primero el más cercano a ti.
- **Nombre:** sale de una plantilla.
  - Ruta de un día con todos los eventos de la misma categoría: "Tarde de jazz en Barranco" (Mañana antes de las 12, Tarde hasta las 19 y Noche después, en hora de Lima).
  - Ruta que sale de tus intereses: "Tu plan de rock e indie" si es de un día, o "Tu semana de rock e indie" si es de varios días.
  - Si no: "Plan del sábado cerca de ti" (un día) o "Tu semana cerca de ti" (varios días).
- **Tramos:** se calculan igual que en el plan, solo entre paradas del mismo día. A pie (5 km/h) si es menos de 1 km; en transporte público (20 km/h) desde 1 km.

```json
{
  "ok": true,
  "radioKm": 5,
  "rutas": [
    {
      "nombre": "Tu plan de indie, jazz y rock",
      "motivo": "Coincide con: indie, jazz, rock",
      "tipo": "UN_DIA",
      "dias": 1,
      "totalEventos": 4,
      "eventos": [{ "id": 4, "...": "...", "distanciaKm": 0.15 }],
      "tramos": [
        { "desdeEventoId": 4, "hastaEventoId": 6, "distanciaKm": 0, "minutos": 1, "modo": "A_PIE" }
      ],
      "minutosTotales": 12
    }
  ]
}
```

Si no hay eventos cerca, responde `"rutas": []`. Si `lat` o `lng` no son válidos, responde `400`.

#### GET /routes/:id

```
GET /routes/7
```

Responde `{ "ok": true, "ruta": {...} }` con los mismos datos de la lista, más:

- los eventos completos en orden, igual que en `/events`
- los `tramos` entre paradas del mismo día y `minutosTotales`

Si no existe o está inactiva, responde `404` con `"No encontramos esa ruta"`. Si ya pasa de 7 días, responde `409`. Si el id no es un número, responde `400`.

#### Guardar rutas

```
POST   /routes/7/save   → 201 { "ok": true, "rutaId": 7, "esGuardada": true }
DELETE /routes/7/save   → { "ok": true, "rutaId": 7, "esGuardada": false }
GET    /me/routes       → { "ok": true, "rutas": [...], "total": 2 }
```

- Guardar dos veces la misma ruta no la duplica.
- Quitar una ruta que no estaba guardada también responde `ok`.
- En `/me/routes`, cada ruta trae `guardadaEn` y vienen de la más reciente a la más antigua.

#### POST /routes/:id/plan

```
POST /routes/7/plan
→ { "ok": true, "rutaId": 7, "agregados": [6, 3], "yaEstaban": [5] }
```

Agrega al plan de salida todos los eventos próximos de la ruta, con la misma lógica que `PUT /favorites/:eventId/plan`, así que también quedan en favoritos.

- Los eventos que ya estaban en el plan no se duplican.
- `vecesAgregada` de la ruta sube en 1 solo cuando entró al menos un evento nuevo.
- Si la ruta ya no tiene eventos próximos, responde `409`.

### Eventos del organizador

Solo para el rol `ORGANIZADOR` (`authenticate` + `requireRol('ORGANIZADOR')`). Un explorador o un administrador reciben `403`.

```json
POST /organizer/events
{
  "titulo": "Jam de jazz en el parque",
  "descripcion": "Una tarde de jazz al aire libre.",
  "categoriaId": 3,
  "lugar": "Parque Kennedy",
  "direccion": "Av. Larco s/n",
  "distrito": "Miraflores",
  "fechaInicio": "2026-12-05T19:30:00-05:00",
  "fechaFin": null,
  "precio": null,
  "imagenUrl": null,
  "latitud": -12.1211,
  "longitud": -77.0297
}
```

- `precio: null` es Gratis. La imagen es solo una URL (no hay subida de archivos todavía).
- Se valida con zod: la fecha debe ser futura, la hora de fin después del inicio y la ubicación dentro de Perú.
- El lugar se reutiliza si ya existe uno con los mismos datos; si no, se crea. Así editar un evento no cambia el lugar de otros.
- Editar o eliminar un evento de otro organizador responde `403` ("Solo puedes gestionar tus propios eventos"). Si no existe, `404`.
- Eliminar un evento también lo quita de favoritos, planes y rutas.

### Membresías y límites por plan

Los pagos son **de prueba**: no hay venta de entradas ni comisiones, no se cobra nada y la tarjeta no se guarda. Solo se registra el plan, el monto, la fecha y el estado `SIMULADO` en la tabla `pagos`.

| Rol         | Plan     | Precio   | Límite                              |
| ----------- | -------- | -------- | ----------------------------------- |
| Explorador  | Gratuito | S/ 0     | Hasta 5 eventos próximos en Mi plan |
| Explorador  | Premium  | S/ 9,90  | Sin límite                          |
| Organizador | Gratuito | S/ 0     | 2 eventos publicados por mes        |
| Organizador | Básico   | S/ 15,90 | 5 eventos publicados por mes        |
| Organizador | Pro      | S/ 29,90 | Sin límite                          |

- Los planes están en `src/lib/planes.ts`. "Gratuito" no se guarda: es no tener una membresía activa.
- El mes se cuenta desde el día 1 a las 00:00 de Lima, con la fecha de creación del evento. Editar no cuenta y eliminar libera el cupo.
- Al pasarse del límite (`PUT /favorites/:eventId/plan`, `POST /routes/:id/plan` o `POST /organizer/events`) la API responde:

```json
{
  "ok": false,
  "error": "Con el plan Gratuito puedes publicar 2 eventos por mes. Mejora tu plan para publicar más.",
  "codigo": "LIMITE_PLAN"
}
```

con estado `403`. La app reconoce `codigo` y muestra el botón "Mejorar plan".

```json
POST /me/membership
{ "plan": "EXPLORADOR_PREMIUM", "tarjeta": { "nombre": "Ani Prueba", "numero": "4242 4242 4242 4242", "vence": "12/30", "cvc": "123" } }
```

- `tarjeta` es obligatoria si el plan cuesta. Solo se revisa el formato (16 dígitos, MM/AA no vencido, CVC de 3 o 4).
- Responde la membresía nueva y el `pago` (`{ plan, monto, estado: "SIMULADO", creadoEn }`). Para volver a Gratuito se envía `{ "plan": "GRATUITO" }`, sin tarjeta y sin pago.
- Un plan de otro rol responde `400`; el mismo plan que ya tienes, `409`.

### Usuarios de prueba

`npm run db:seed` los crea (o los deja como al inicio, si ya existen: activos y con su plan). También vuelve a publicar los eventos de ejemplo que se hayan ocultado. Todos usan la contraseña **`RunaGo2026`**.

También puedes entrar con el **usuario**: es lo de antes de la @ con `_` en vez de punto (por ejemplo `explorador_gratis`).

| Correo                           | Rol           | Plan     | Cómo empieza                                       |
| -------------------------------- | ------------- | -------- | -------------------------------------------------- |
| `explorador.gratis@runago.test`  | Explorador    | Gratuito | 4 eventos en Mi plan: con 1 más llega al límite    |
| `explorador.premium@runago.test` | Explorador    | Premium  | Sin eventos en el plan                             |
| `organizador.gratis@runago.test` | Organizador   | Gratuito | 1 evento este mes: puede crear 1 más               |
| `organizador.basico@runago.test` | Organizador   | Básico   | Sin eventos                                        |
| `organizador.pro@runago.test`    | Organizador   | Pro      | Sin eventos                                        |
| `admin.demo@runago.test`         | Administrador | —        | Entra solo por `/admin` (`POST /auth/admin/login`) |

⚠️ La contraseña es pública a propósito, para la demo. Si la base se usa con personas reales, borra estos usuarios.

`organizador1@runago.test` y `organizador2@runago.test` (los dueños de los 30 eventos de ejemplo) quedan con plan Pro; su contraseña sigue saliendo de `ORGANIZADOR_PASSWORD`.

### Registro e inicio de sesión

- **Usuario único:** cada cuenta tiene un usuario (3 a 20 letras, números, punto o guion bajo). Se guarda en minúsculas y sin `@`. Las cuentas que ya existían recibieron uno automático con la migración.
- **Correo o celular:** `POST /auth/registro` pide `nombre`, `usuario`, `contrasena`, `rol` y además `correo` **o** `telefono` + `codigo`.
- **Celular con SMS simulado (costo S/ 0):** `POST /auth/codigo` con `{ telefono }` (celular peruano, se guarda como `+519XXXXXXXX`) crea un código de 6 números válido 10 minutos y lo devuelve en `codigoDePrueba`, como los pagos de prueba. En la base solo queda cifrado; 5 intentos fallidos lo invalidan.
- **Login:** `POST /auth/login` con `{ identificador, contrasena }`. Si `identificador` tiene una @ en medio es un correo; si no, un usuario (con o sin `@`).
- **Google:** `POST /auth/google` con `{ idToken, rol? }` revisa el token con Google (`google-auth-library`, gratis). Si el correo ya tenía cuenta la vincula; si no, crea una cuenta sin contraseña con un usuario sacado del correo. Sin `GOOGLE_CLIENT_IDS` en el `.env` responde `503`.

### Acceso de administración

El administrador tiene su propio login y **el login normal lo rechaza**:

- **`POST /auth/admin/login`** (`{ correo, contrasena }`) solo acepta cuentas `ADMIN` activas.
  - En cualquier otro caso (correo que no existe, contraseña mala, cuenta que no es admin o admin desactivado) responde siempre `401` "Credenciales incorrectas". Así no se revela qué cuentas existen ni de qué rol son.
- **`POST /auth/login`** rechaza a los administradores con el mismo "Usuario, correo o contraseña incorrectos" de siempre, como si no existieran. Tampoco pueden entrar con Google.
- **Límite de intentos:** con `express-rate-limit` (`src/middlewares/limite.middleware.ts`), 5 intentos fallidos por IP cada 15 minutos. Los correctos no cuentan. Al pasarse responde `429` "Demasiados intentos fallidos. Espera 15 minutos antes de volver a intentarlo.".
  - El contador vive en memoria: reiniciar la API lo borra. Si en un ensayo te bloqueas, reinicia `npm run dev`.
  - `app.set('trust proxy', 1)` hace que en Render se use la IP real del visitante y no la del proxy.
- **Registro:** `POST /auth/registro` solo acepta `EXPLORADOR` u `ORGANIZADOR`. Con `ADMIN` o cualquier otro valor responde `400`, así que no hay forma de crear un administrador desde la app.

**Trabajo futuro:** agregar verificación en dos pasos al acceso de administración (por ejemplo, un código de una app autenticadora o enviado al correo), para que una contraseña filtrada no baste para entrar al panel.

### Administración

Solo para el rol `ADMIN` (`authenticate` + `requireRol('ADMIN')`). Explorador y organizador reciben `403`.

- **`GET /admin/summary`:** usuarios por rol (y cuántos están desactivados), eventos publicados (próximos y visibles) y ocultos, membresías activas por plan, y `ingresosDelMes`.
  - Los ingresos son la suma de los pagos `SIMULADO` desde el día 1 del mes a las 00:00 de Lima. Son de prueba: no hay dinero real.
- **`GET /admin/users`:** hasta 100 usuarios, los más recientes primero, con `activo` y el nombre de su `plan` (`null` para administradores). Filtros: `rol` y `q` (nombre o correo).
- **`PATCH /admin/users/:id`:** `{ "activo": false }` desactiva la cuenta.
  - Ya no puede iniciar sesión: `403` "Tu cuenta está desactivada…". El mensaje solo sale si la contraseña es correcta, así no se revela qué cuentas existen.
  - Su token deja de servir en la siguiente petición: `authenticate` revisa `activo` en la base y responde `401` "Tu cuenta fue desactivada por un administrador". Con token opcional se le trata como visitante.
  - El administrador no puede desactivarse a sí mismo (`400`).
- **`GET /admin/events`:** hasta 200 eventos (también ocultos y pasados) con su organizador y `estado`. Filtro `q` (título u organizador).
- **`PATCH /admin/events/:id`:** `{ "estado": "OCULTO" }` o `"PUBLICADO"`. Un evento oculto no sale en `/events`, el mapa, el detalle (`404`), recomendaciones ni rutas, y no se puede agregar al plan. El organizador lo sigue viendo en `/organizer/events`.
- **`DELETE /admin/events/:id`:** lo borra para siempre (también de favoritos, planes y rutas).

## Roles

El middleware `authenticate` verifica el token y deja `{ id, rol }` en `req.usuario`. Para limitar una ruta por rol se usa `requireRol`:

```ts
router.use(authenticate, requireRol('ORGANIZADOR')); // así está en organizador.routes.ts
```

Si el rol no corresponde, responde `403`.

## Estructura

```
src/
├── config/       → variables de entorno (validadas con zod)
├── routes/       → solo definen las rutas
├── controllers/  → reciben la petición y responden
├── services/     → lógica del negocio (Prisma solo aquí)
├── middlewares/  → autenticación, roles, validación y errores
├── validators/   → esquemas de zod
├── lib/          → cliente de Prisma, JWT y errores HTTP
├── types/        → tipos extra de Express
├── app.ts        → configuración de Express
└── index.ts      → arranque del servidor
prisma/
├── schema.prisma → modelos de la base
├── migrations/   → migraciones
└── seed.ts       → datos de ejemplo
tests/            → pruebas con vitest + supertest
```
