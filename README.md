# RunaGo

Plataforma web y Android para descubrir eventos, lugares y experiencias en Perú, con un botón "Cómo llegar" que te lleva en transporte público.

Proyecto de titulación (línea StartUp) de Tecsup.

## Esta rama: `feature/organizador-membresias`

**Objetivo:** que el organizador gestione sus eventos y que las membresías (el modelo de ingresos) funcionen de punta a punta, con pagos de prueba.

**Qué cambió:**

- **Organizador:**
  - Panel "Mis eventos" con su plan, la lista de sus eventos y las acciones Crear, Editar y Eliminar (con confirmación).
  - Formulario con validación en la app y en la API. El distrito llena la ubicación aproximada.
  - Solo el rol `ORGANIZADOR` entra (403 para los demás) y solo puede tocar sus propios eventos (403 con eventos ajenos).
  - Los eventos que crea aparecen en Explorar, Buscar y el mapa.
- **Membresías:**
  - Explorador: Gratuito S/ 0 y Premium S/ 9,90. Organizador: Gratuito S/ 0, Básico S/ 15,90 y Pro S/ 29,90.
  - Pantalla Membresía con el plan actual, los planes del rol y el pago de prueba ("Pago de prueba, no se realiza ningún cobro"). No se guarda la tarjeta.
  - Límites en la API: explorador Gratuito hasta 5 eventos en Mi plan; organizador Gratuito 2 por mes, Básico 5, Pro sin límite. Al pasarse, `403` con `codigo: "LIMITE_PLAN"` y la app muestra "Mejorar plan".
- **Base de datos:** migración `membresias_pagos_y_eventos_del_organizador`, con la tabla `pagos` y `creado_en` en `eventos`. El diagrama ER está actualizado.
- **Seed:** 5 usuarios de prueba por rol y plan, con contraseña `RunaGo2026` (ver `api/README.md`). Vuelven a su estado inicial cada vez que se corre.
- **Pruebas:** 20 nuevas en la API (98 en total) y 10 nuevas en la app (26 en total).

**Cómo verlo:**

1. En `api/` corre `npx prisma migrate deploy`, `npx prisma generate`, `npm run db:seed` y `npm run dev`.
2. En `app/` corre `npx expo start --clear` y presiona `w`.
3. Entra como `organizador.gratis@runago.test` / `RunaGo2026`: crea un evento, intenta crear otro, mejora a Básico y sigue.
4. Entra como `explorador.gratis@runago.test` / `RunaGo2026`: agrega eventos al plan hasta el límite y mejora a Premium.

## ¿Qué es RunaGo?

RunaGo ayuda a jóvenes de 18 a 35 años (y también a turistas) a encontrar qué hacer cerca de ellos. Hay tres tipos de usuario:

- **Explorador**: busca eventos y lugares, guarda favoritos y deja reseñas.
- **Organizador**: crea y gestiona sus eventos.
- **Administrador**: modera el contenido y los usuarios.

El modelo de negocio es solo por membresías (Explorador Premium y Organizador Básico/Pro). Los pagos son simulados con Stripe en modo test. No se venden entradas ni se cobran comisiones.

## Stack

| Parte                    | Tecnología                                              |
| ------------------------ | ------------------------------------------------------- |
| App (web y Android)      | Expo (React Native) + TypeScript, expo-router, MapLibre |
| API                      | Express + TypeScript + Prisma, JWT + bcrypt             |
| Base de datos y archivos | Supabase (PostgreSQL + Storage)                         |
| Hosting                  | Vercel (web) y Render (API)                             |
| Calidad                  | ESLint + Prettier                                       |

Todo funciona con planes gratuitos.

## Estructura de carpetas

```
runago/
├── app/      → app Expo (web + Android)
├── api/      → API con Express + Prisma
├── infra/    → configuración de despliegue y variables de ejemplo
├── docs/     → capítulos, diagramas, vistas de diseño y notas por sprint
└── .github/  → plantilla de Pull Request
```

## Ramas

- `main`: versión estable. Nunca se hace commit directo aquí.
- `develop`: rama de integración.
- `feature/*`: una rama por tarea, creada desde `develop` (por ejemplo `feature/login`).

Cada `feature/*` se integra a `develop` con un Pull Request.

## Commits

Usamos [Conventional Commits](https://www.conventionalcommits.org/es/v1.0.0/):

- `feat:` nueva funcionalidad
- `fix:` corrección de un error
- `chore:` configuración o tareas de mantenimiento
- `docs:` documentación
- `test:` pruebas

Ejemplo: `feat: agrega pantalla de inicio de sesión`

## Calidad de código

Desde la raíz:

```bash
npm install
npm run lint      # revisa el código con ESLint
npm run format    # da formato con Prettier
```

## Variables de entorno

Los secretos van en archivos `.env`, que git ignora. Solo se sube `.env.example`, sin valores reales.

## Cómo levantar el proyecto desde cero

Pasos para un PC nuevo. Los comandos funcionan en PowerShell y en Git Bash, salvo donde se indica.

### 0. Lo que necesitas

- [Node.js](https://nodejs.org/) 22 LTS o superior y [Git](https://git-scm.com/)
- Un proyecto en [Supabase](https://supabase.com/) (plan gratuito) para la base de datos
- Para probar en el celular: un Android con **Expo Go** (Play Store)

### 1. Clonar el repo

```bash
git clone https://github.com/anngiepp/RunaGo.git
cd RunaGo
git checkout develop
```

### 2. Instalar dependencias (raíz, api y app)

```bash
npm install
cd api
npm install
cd ../app
npm install
cd ..
```

La raíz instala ESLint y Prettier. En `api/`, al instalar se genera el cliente de Prisma.

### 3. Crear los archivos `.env`

Cada carpeta tiene un `.env.example` sin valores reales. Cópialo como `.env`:

```powershell
# PowerShell
Copy-Item api/.env.example api/.env
Copy-Item app/.env.example app/.env
```

```bash
# Git Bash
cp api/.env.example api/.env
cp app/.env.example app/.env
```

Luego completa `api/.env`:

- `DATABASE_URL` y `DIRECT_URL`: en Supabase, botón **Connect** → copia la cadena del _Transaction pooler_ (puerto 6543) en `DATABASE_URL` y la del _Session pooler_ (puerto 5432) en `DIRECT_URL`, con tu contraseña de la base.
- `JWT_SECRET`: genera uno con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.
- `ADMIN_EMAIL` y `ADMIN_PASSWORD`: el administrador que crea el seed.

`app/.env` ya viene con `EXPO_PUBLIC_API_URL=http://localhost:3000`, que sirve para el navegador. Los `.env` nunca se suben a git. La tabla completa de variables está en `api/README.md` y `app/README.md`.

### 4. Migraciones y datos de ejemplo

```bash
cd api
npx prisma migrate deploy   # crea las tablas en Supabase
npm run db:seed             # categorías, lugares, eventos de ejemplo, admin y organizadores de prueba
```

El seed se puede correr varias veces: actualiza lo que ya existe en vez de duplicarlo. Si no pusiste `ORGANIZADOR_PASSWORD`, la contraseña de los organizadores de prueba aparece una sola vez en la consola.

### 5. Levantar la API

En una terminal, dentro de `api/`:

```bash
npm run dev
```

Revisa que responda en http://localhost:3000/health y que http://localhost:3000/health/db diga que conecta.

### 6. Levantar la app

En otra terminal, dentro de `app/`:

```bash
npx expo start --clear
```

- **En el navegador:** presiona `w`. Se abre en http://localhost:8081.
- **En el celular (Android con Expo Go):**
  1. Conecta el celular a la **misma red Wi-Fi** que el PC.
  2. Busca la IP del PC: en Windows corre `ipconfig` y copia la "Dirección IPv4" del adaptador Wi-Fi.
  3. En `app/.env` cambia `localhost` por esa IP, por ejemplo `EXPO_PUBLIC_API_URL=http://192.168.1.10:3000`. En el celular `localhost` apunta al propio celular, por eso no funciona.
  4. Reinicia con `npx expo start --clear` y escanea el QR desde Expo Go.
  5. Si Windows pregunta por el firewall para Node.js, permite el acceso en **redes privadas**. Si la red (por ejemplo, la de la universidad) no deja conectar, prueba `npx expo start --tunnel`.

Después de probar en el celular, vuelve a poner `localhost` si usas el navegador.

### 7. Probar que todo funciona

- Flujo: **Crear cuenta → elegir intereses → Explorar → filtrar por categoría → Detalle → "Cómo llegar" → Perfil → Cerrar sesión → Iniciar sesión**.
- Pruebas y revisiones:

```bash
# en la raíz
npm run lint
npm run format:check

# en api/
npm test

# en app/
npm test
npx tsc --noEmit
npx expo export -p web
```

Las pruebas de `api/` no usan la base real.
