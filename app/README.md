# app/

App de RunaGo para **web y Android**, hecha con Expo (SDK 57) + TypeScript y expo-router. iOS está fuera de alcance.

## Instalación

1. Instala las herramientas de calidad en la raíz del repo (ESLint y Prettier se comparten con `api/`):

   ```bash
   npm install
   ```

2. Instala la app desde la carpeta `app/`:

   ```bash
   cd app
   npm install
   ```

3. Copia `.env.example` como `.env` (ver [Variables de entorno](#variables-de-entorno)).

## Cómo correrla

### En el navegador

```bash
npx expo start
```

Cuando aparezca el menú en la terminal, presiona **`w`** para abrir la app en el navegador. También puedes usar `npm run web`.

### En tu teléfono Android con Expo Go

1. Instala **Expo Go** desde la Play Store.
2. Conecta el teléfono a la **misma red Wi-Fi** que tu PC.
3. Corre `npx expo start` y escanea el código QR de la terminal desde Expo Go.

Si el teléfono no conecta (por ejemplo, en una red de la universidad que bloquea dispositivos), prueba con:

```bash
npx expo start --tunnel
```

> Usamos SDK 57 porque es la versión que soporta la app Expo Go de la Play Store. Las sombras duras usan `boxShadow`, que en Android funciona desde la versión 9.

### Otros scripts

```bash
npm run android   # abre directo en Android (teléfono conectado o emulador)
npm run lint      # ESLint con la configuración de la raíz
npm test          # pruebas con vitest (las URLs de "Cómo llegar" y de la ruta del plan)
npx expo export -p web   # compila la versión web en dist/
npx tsc --noEmit         # revisa los tipos (antes corre una vez npx expo start para generar los tipos de rutas)
```

## Variables de entorno

| Variable                   | Ejemplo                                          | Para qué sirve                    |
| -------------------------- | ------------------------------------------------ | --------------------------------- |
| `EXPO_PUBLIC_API_URL`      | `http://localhost:3000`                          | URL de la API                     |
| `EXPO_PUBLIC_MAPA_TESELAS` | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | Mosaicos del mapa de Buscar (web) |

⚠️ **Las variables `EXPO_PUBLIC_` son públicas.** Expo las mete dentro del código de la app, así que cualquiera puede leerlas. Nunca pongas ahí claves, contraseñas ni tokens.

Después de cambiar el `.env`, reinicia el servidor con `npx expo start --clear`.

## Probar contra la API

1. Levanta la API (ver `api/README.md`):

   ```bash
   cd api
   npm run dev
   ```

2. En `app/`, crea el `.env` a partir de `.env.example` y pon la URL de la API:
   - **En el navegador de tu PC:** `EXPO_PUBLIC_API_URL=http://localhost:3000`
   - **En tu celular con Expo Go:** `localhost` **no funciona**, porque en el celular apunta al propio celular. Usa la IP de tu PC en la red Wi-Fi, por ejemplo `EXPO_PUBLIC_API_URL=http://192.168.1.10:3000`.

     Para ver tu IP en Windows, corre `ipconfig` y busca "Dirección IPv4" en el adaptador Wi-Fi. El celular y la PC tienen que estar en la misma red, y la primera vez Windows puede pedirte permiso en el firewall para Node.js: acepta en **redes privadas**.

3. Corre `npx expo start --clear`.

4. Prueba el flujo: **Crear cuenta → elegir intereses → Explorar (filtra por categoría) → Detalle → Cómo llegar → Perfil → Cerrar sesión → Iniciar sesión**. El administrador del seed (`ADMIN_EMAIL`) entra a la pantalla temporal "Panel en construcción", igual que los organizadores.

La API ya permite el origen `http://localhost:8081` (la web de Expo en desarrollo). Si usas otro, agrégalo en `CORS_ORIGIN` del `.env` de la API, separado por comas.

## Sesión y redirecciones

- **Sin sesión:** Bienvenida → Iniciar sesión o Crear cuenta.
- **Explorador sin intereses:** pantalla para elegir intereses (mínimo 3). Solo aparece la primera vez.
- **Explorador con intereses:** pestañas.
- **Organizador:** su panel (Mis eventos).
- **Administrador:** entra solo por `/admin` y va al panel de administración.
- **"Recordar mi sesión":** activado, el token queda guardado (`localStorage` en web, `expo-secure-store` en Android). Desactivado, solo dura mientras la pestaña o la app sigan abiertas.
- **Diseño:** las pantallas de acceso siguen `docs/stitch/`: por debajo de 768 px usan los diseños MOV y desde ahí los WEB (`hooks/useEsMovil.ts`). En lugar de fotos y datos inventados usan ilustraciones (`Polaroid`, `MapaDecorativo`, `Destello`) con intereses reales del seed.
- **Al abrir la app** con un token guardado, se valida con `GET /me`. Si la API responde 401, el token se borra y vuelves a la bienvenida. Si no hay conexión, aparece un botón para reintentar.

## Explorar y Detalle

- **Explorar** (`app/(tabs)/index.tsx`) lista los eventos próximos de `GET /events`, de 10 en 10 con "Ver más eventos". Los chips de arriba filtran por categoría y empiezan por los intereses del usuario. Tiene estados de cargando, vacío y error con "Reintentar".
- **Detalle** (`app/evento/[id].tsx`) muestra `GET /events/:id`: categoría, etiquetas, fecha y horario, lugar, precio referencial, organizador, descripción, la ficha de transporte del lugar (solo si existe) y el botón "Cómo llegar". En celular el botón queda fijo abajo; en web va en la columna derecha.
- Las llamadas están en `services/eventos.ts`. Si un evento no tiene imagen, se muestra el ícono de su categoría (`components/PortadaEvento.tsx`), sin fotos inventadas.

### Recomendados para ti

En Explorar, arriba de los próximos eventos (solo con "Todos" elegido), aparece **Recomendados para ti** con `GET /recommendations`:

- Cada tarjeta dice por qué aparece: "Porque te interesa Jazz", "Está cerca de ti" o "Es pronto".
- Si tus intereses no coinciden con ningún evento, la sección se llama **Populares en RunaGo** y muestra los más guardados.
- En celular las tarjetas se deslizan de lado; en web se ven en una fila.
- Si la llamada falla, la sección no aparece y el resto de la pantalla sigue igual.

## Buscar

Pestaña **Buscar** (`app/(tabs)/buscar.tsx`), con `GET /events`:

- **Texto:** busca en título, descripción y etiquetas. Espera 400 ms después de la última tecla (`hooks/useRetrasado.ts`).
- **Filtros combinables:** categoría, distrito y fecha ("Hoy", "Este fin de semana" o "Elegir fecha" entre los próximos 14 días).
  - Las fechas se calculan en hora de Lima en `lib/fechasBusqueda.ts`, que tiene sus pruebas. Si hoy es sábado o domingo, "Este fin de semana" es el que está pasando.
  - "Limpiar filtros" aparece cuando hay algún filtro.
- **Estados:** cargando, sin resultados (sugiere quitar filtros) y error con "Reintentar".
- Trae hasta 50 eventos de una vez, para que la lista y el mapa muestren lo mismo.

**Lista / Mapa:**

- **Web** (`components/MapaEventos.web.tsx`): mapa de MapLibre GL JS con mosaicos de OpenStreetMap y la atribución "© OpenStreetMap contributors".
  - Un marcador por evento. Los del mismo lugar se separan unos metros para poder tocarlos.
  - Al tocar uno aparece una mini tarjeta con título, fecha, distrito y "Ver detalle".
  - El mapa encuadra los resultados cada vez que cambian los filtros. Si diste tu ubicación, también te muestra a ti; si no, se centra en Lima y en los eventos, sin fallar.
- **Android** (`components/MapaEventos.tsx`): todavía no hay mapa. Muestra el aviso "El mapa estará disponible pronto en Android" y la lista debajo. Al estar en archivos separados, MapLibre no entra en el build de Android.

## Administración

**Acceso propio** (`app/admin.tsx`, ruta `/admin`):

- Pantalla "Acceso de administración" con el aviso "Solo personal autorizado". Usa `iniciarSesionAdmin` del `AuthContext`, que llama a `POST /auth/admin/login` (`services/auth.ts`).
- **No hay ningún enlace** a esta pantalla (ni en el login, ni en el registro, ni en menús): solo se llega escribiendo la ruta, por ejemplo `http://localhost:8081/admin`.
- Muestra los mensajes de la API: "Credenciales incorrectas" o el bloqueo después de 5 intentos fallidos.
- No tiene guardia en `_layout.tsx` (está al final del Stack para que el router no la abra después de un login normal). Si ya hay sesión, la pantalla redirige: el explorador va a Explorar y el organizador o el administrador, a su panel.
- **Cerrar sesión** en el panel de administración vuelve a `/admin`.
- El login normal ya no sirve para administradores: la API responde "Correo o contraseña incorrectos", igual que con un correo que no existe.

**Trabajo futuro:** verificación en dos pasos para el acceso de administración.

Al entrar como administrador se abre el **panel de administración** (`app/panel.tsx` → `components/PanelAdmin.tsx`), con tres secciones:

- **Resumen** (`AdminResumen.tsx`): tarjetas de usuarios por rol, eventos publicados, membresías activas por plan e ingresos del mes, con el aviso "Ingresos simulados de prueba". Se recarga al volver a la sección o con "Actualizar".
- **Usuarios** (`AdminUsuarios.tsx`): búsqueda por nombre o correo, filtro por rol, y para cada uno su rol, plan y si está activo.
  - **Desactivar / Activar.** En tu propia cuenta dice "Eres tú" y no hay botón.
  - Un usuario desactivado ve "Tu cuenta está desactivada…" al entrar. Si tenía la sesión abierta, la pierde al recargar.
- **Eventos** (`AdminEventos.tsx`): búsqueda por título u organizador, con su estado.
  - **Ocultar / Mostrar.**
  - **Eliminar**, con confirmación en la tarjeta.

El organizador ve sus eventos ocultos en "Mis eventos" con la etiqueta **Oculto por administración**. Las llamadas están en `services/admin.ts`, y un explorador no ve el panel.

## Organizador

Al entrar como organizador se abre el **panel** (`app/panel.tsx` → `components/MisEventos.tsx`):

- Arriba, su plan y cuántos eventos publicó este mes ("1 de 2"), con el botón **Membresía**.
- **Mis eventos:** cada evento con su categoría, estado (Publicado/Oculto), fecha, hora, distrito y precio.
  - **Editar** abre el formulario con sus datos (`app/organizador/[id].tsx`).
  - **Eliminar** pide confirmación en la misma tarjeta, porque en web no hay ventanas de confirmación.
- **Crear evento** abre `app/organizador/nuevo.tsx`. Si ya llegó al límite del mes, el panel lo avisa con "Mejorar plan".

**Formulario** (`components/FormularioEvento.tsx`):

- Título, descripción, categoría, fecha (AAAA-MM-DD), hora de inicio y de fin (opcional), Gratis o precio, imagen por URL, nombre del lugar, dirección, distrito y ubicación.
- Al elegir el distrito se llenan la latitud y la longitud con su centro aproximado (`lib/distritos.ts`). Se pueden cambiar.
- `lib/formularioEvento.ts` valida en la app (con pruebas) y arma los datos para la API, que vuelve a validar todo.
- Si la API responde que se pasó del límite, aparece el mensaje con "Mejorar plan".

Las llamadas están en `services/organizador.ts`. Un explorador no puede abrir estas pantallas (las protege `_layout.tsx`) ni llamar a esos endpoints (la API responde 403).

## Membresía

Pantalla `app/membresia.tsx`, para exploradores (desde Perfil → "Ver planes") y organizadores (desde el panel):

- Plan actual y su uso ("3 de 5 eventos en Mi plan" o "2 de 2 eventos publicados este mes").
- Los planes de su rol con precio y beneficios, y "Cambiar a …".
- **Pago de prueba:** formulario de tarjeta con el aviso "Pago de prueba, no se realiza ningún cobro". `lib/tarjeta.ts` solo ordena y revisa el formato (se puede usar 4242 4242 4242 4242). La API no guarda la tarjeta.
- Después del pago muestra "Listo, ahora tienes el plan …" y un botón **Volver**, que regresa a donde estabas (por ejemplo, al evento que no entraba en tu plan).

**Límites en la app:** cuando la API responde `403` con `codigo: "LIMITE_PLAN"` (`esLimitePlan` en `lib/api.ts`), se muestra `components/AlertaLimite.tsx`: el mensaje y el botón "Mejorar plan". Pasa al agregar un evento al plan (Detalle), al agregar una ruta al plan y al crear un evento.

## Favoritos, plan y perfil

- **Favoritos:** `context/FavoritosContext.tsx` carga `GET /favorites` al iniciar sesión y guarda qué eventos son favoritos y cuáles están en el plan. Así el corazón (`components/BotonFavorito.tsx`) y "Al plan" (`components/BotonPlan.tsx`) se ven igual en Explorar, el Detalle, Favoritos y Perfil. Los cambios se ven al instante y, si la API falla, se deshacen y se muestra el error.
- **Plan** (`app/(tabs)/plan.tsx`): usa `GET /plan`, que devuelve las paradas ordenadas por fecha y los tramos entre las del mismo día. Los minutos son estimados por la API (a pie bajo 1 km, en transporte público desde 1 km). Usa los mismos componentes de paradas y de Google Maps que las Rutas.
- **Rutas en Google Maps:**
  - cada tramo se abre en transporte público, desde la parada anterior hasta la siguiente
  - "Abrir ruta en Google Maps" abre todas las paradas en orden (hasta 10)
  - Google Maps no calcula transporte público con paradas intermedias, por eso ese enlace no fija el modo; con una sola parada sí usa transporte público
- **Perfil** (`app/(tabs)/perfil.tsx`): edita el nombre con `PATCH /me` y los intereses con `PUT /me/interests`, con un mínimo de 3. Muestra los últimos 3 favoritos y el total.
- Las llamadas están en `services/favoritos.ts`, `services/perfil.ts` y `services/intereses.ts`. Si la API responde 401, la pantalla muestra `components/PideSesion.tsx`.

## Rutas

Pestaña **Rutas** (`app/(tabs)/rutas.tsx`). Hay rutas de **un día** (varios eventos el mismo día, en horas seguidas) y de **semana** (eventos en 7 días o menos). La API calcula el tipo con las fechas, y cada tarjeta lo muestra: "Un día · Sáb 28 nov" o "Semana · 3 días".

Tiene tres secciones:

- **Cerca de ti:** pide la ubicación y muestra hasta 3 rutas sugeridas de `GET /routes/suggested`, armadas con eventos a 5 km o menos y de los próximos 7 días.
  - Cada ruta muestra su nombre, el motivo ("Coincide con: …" o "Cerca de ti") y sus paradas.
  - En web usa la ubicación del navegador (`lib/ubicacion.web.ts`) y en Android, `expo-location` (`lib/ubicacion.ts`).
  - Si no hay permiso, muestra "Activa tu ubicación para ver rutas cerca de ti" con un botón para reintentar.
  - La ubicación no se guarda.
- **Populares:** las rutas de `GET /routes/popular`, con su descripción, cantidad de eventos, cuántos la guardaron y el indicador de guardada.
- **Guardadas:** las rutas de `GET /me/routes`, con su estado vacío ("Aún no guardas rutas").

**Paradas y tramos** (`components/ListaParadas.tsx`, compartido con la pestaña Plan):

- Las paradas van numeradas, en orden de fecha y hora.
- Si son de varios días, se agrupan por día ("Vie 27 nov", "Otro día · Mié 2 dic").
- Entre paradas del mismo día aparece el tramo ("N min a pie" o "N min en transporte"); entre días distintos no hay tramo.
- Tocar una parada abre el Detalle del evento, y tocar un tramo abre ese tramo en transporte público.

**Botones de Google Maps** (`components/AccionesMapa.tsx`, en el detalle de ruta y en el Plan):

- **Principal:** "Cómo llegar a la primera parada", en transporte público desde tu ubicación ("Cómo llegar" si solo hay un evento).
- **Secundario:** "Abrir ruta completa en Google Maps" en las rutas de un día. Si hay varios días, "Ver la ruta del Mié 2 dic", solo con las paradas del primer día.
- Avisa que con varias paradas Google Maps muestra el recorrido en carro, porque no calcula transporte público con paradas intermedias.

**Detalle de ruta** (`components/DetalleRuta.tsx`):

- **Rutas populares** (`app/ruta/[id].tsx`): se cargan con `GET /routes/:id`. Se pueden guardar ("Guardar ruta") y se agregan al plan con `POST /routes/:id/plan`.
- **Rutas sugeridas** (`app/ruta/sugerida/[indice].tsx`): no tienen id en la API ni se guardan.
  - El detalle usa los datos que llegaron en la lista, que `services/rutas.ts` recuerda mientras la app está abierta.
  - Se agregan al plan evento por evento con `PUT /favorites/:eventId/plan`, sin repetir los que ya estaban.
  - Si se recarga la página, el detalle pide volver a Rutas.
- Después de agregar, avisa cuántos eventos entraron y cuántos ya estaban, con un enlace a "Ver mi plan". Si la sesión venció, pide iniciar sesión.

## Cómo llegar

`lib/comoLlegar.ts` abre Google Maps con la ruta en transporte público (`travelmode=transit`). No usa claves ni cuentas de Google: solo es un enlace.

```ts
await abrirComoLlegar({ latitud: -12.0605, longitud: -77.0372 }); // desde la ubicación actual
await abrirComoLlegar(destino, origen); // desde un origen fijo
```

- En web abre una pestaña nueva y en Android usa `Linking`. Si no puede abrir Google Maps, lanza un error con el mensaje en español.
- La URL se arma en `lib/urlComoLlegar.ts` (`construirUrlComoLlegar`), una función pura que rechaza coordenadas que no sean números o estén fuera de rango.
- Se usa en el **Detalle del evento**, con las coordenadas del lugar.

## Estructura

```
app/
├── app/          → pantallas (expo-router: cada archivo es una ruta)
│   ├── _layout.tsx       → fuentes, sesión y redirecciones
│   ├── (auth)/           → bienvenida, login, registro, recuperar e intereses
│   ├── (tabs)/           → pestañas Explorar, Buscar, Rutas, Plan y Perfil
│   ├── panel.tsx         → panel del organizador (Mis eventos) o de administración
│   ├── organizador/      → crear y editar eventos
│   ├── membresia.tsx     → planes y pago de prueba
│   ├── admin.tsx         → acceso de administración (/admin), sin enlaces
│   └── componentes.tsx   → vitrina TEMPORAL del sistema de diseño
├── components/   → componentes base: Button, Input, Card, Chip, Screen, AuthLayout, Checkbox, Segmentado, TarjetaSeleccionable, Alerta…
├── theme/        → colores, tipografías, espaciados, radios y sombras
├── services/     → llamadas a la API (las pantallas no hacen fetch directo)
├── context/      → AuthContext: usuario, token y sesión
├── hooks/        → hooks propios
├── lib/          → cliente de la API, almacenamiento del token, Cómo llegar y utilidades
├── types/        → tipos compartidos (Usuario, Categoria, Rol)
└── assets/       → íconos y splash
```

## Sistema de diseño

Todo sale de `theme/`. Los componentes no usan colores escritos a mano.

- **Colores:** primario `#694A47`, menta `#96C1C5` (siempre con texto oscuro encima), crema `#FFF0DE`, texto `#221614`, fondos `#FFFFFF` y `#FAF8F5`, además de error y éxito.
- **Tipografías:** como en los diseños de Stitch, los títulos van en Manrope ExtraBold y la palabra de acento en Playfair Display cursiva (`text.acento`). El resto de la interfaz usa Manrope. Mientras cargan las fuentes se muestra una pantalla de carga.
- **Radios:** 8 (0.5rem), 12 (0.75rem) y 16 (1rem); los chips usan forma de píldora.
- **Sombras:** duras y sin desenfoque en web (`shadows.dura` y `shadows.duraSm`) y suaves en celular (`shadows.suave`), como en los diseños MOV.
- **Ancho máximo:** en pantallas anchas el contenido se limita a 720 px y se centra.

Para revisar todo junto: **Perfil → Ver componentes (temporal)**.
