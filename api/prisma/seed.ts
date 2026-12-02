import 'dotenv/config';
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcryptjs';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client';

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ORGANIZADOR_PASSWORD } = process.env;

if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD) {
  console.error(
    'Faltan variables en api/.env: DATABASE_URL, ADMIN_EMAIL y ADMIN_PASSWORD son obligatorias.',
  );
  process.exit(1);
}

const admin = { correo: ADMIN_EMAIL, contrasena: ADMIN_PASSWORD };
const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: DATABASE_URL }) });

const categorias = [
  'Rock',
  'Indie',
  'Jazz',
  'Electrónica',
  'Hip hop',
  'Arte urbano',
  'Gastronomía',
  'Teatro',
  'Cine',
  'Ferias',
  'Cultura andina',
  'Deporte',
  'Bienestar',
  'Festivales',
  'Cultura general',
];

// Coordenadas y ficha de transporte aproximadas: verificar antes de usarlas en producción
const lugares = [
  {
    nombre: 'Teatro Municipal de Lima',
    direccion: 'Jr. Ica 377',
    distrito: 'Cercado de Lima',
    latitud: -12.0471,
    longitud: -77.036,
    paraderoCercano: 'Estación Jirón de la Unión',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 6,
  },
  {
    nombre: 'Museo de Arte de Lima (MALI)',
    direccion: 'Paseo Colón 125',
    distrito: 'Cercado de Lima',
    latitud: -12.0605,
    longitud: -77.0372,
    paraderoCercano: 'Estación Central',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 5,
  },
  {
    nombre: 'Parque de la Reserva',
    direccion: 'Av. Petit Thouars s/n',
    distrito: 'Cercado de Lima',
    latitud: -12.0703,
    longitud: -77.0339,
    paraderoCercano: 'Estación Estadio Nacional',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 5,
  },
  {
    nombre: 'Gran Teatro Nacional',
    direccion: 'Av. Javier Prado Este 2225',
    distrito: 'San Borja',
    latitud: -12.0865,
    longitud: -77.001,
    paraderoCercano: 'Estación La Cultura',
    servicioTransporte: 'Metro de Lima · Línea 1',
    minutosAPie: 6,
  },
  {
    nombre: 'Parque Kennedy',
    direccion: 'Av. José Larco s/n',
    distrito: 'Miraflores',
    latitud: -12.1211,
    longitud: -77.0296,
    paraderoCercano: 'Estación Ricardo Palma',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 9,
  },
  {
    nombre: 'Centro Cultural Británico',
    direccion: 'Jr. Bellavista 531',
    distrito: 'Miraflores',
    latitud: -12.1219,
    longitud: -77.0285,
    paraderoCercano: 'Estación Benavides',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 10,
  },
  {
    nombre: 'Bajada de Baños',
    direccion: 'Bajada de Baños s/n',
    distrito: 'Barranco',
    latitud: -12.1495,
    longitud: -77.0228,
    paraderoCercano: 'Estación Bulevar',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 7,
  },
  {
    nombre: 'Mercado N.º 1 de Surquillo',
    direccion: 'Av. Paseo de la República con Av. Ricardo Palma',
    distrito: 'Surquillo',
    latitud: -12.1129,
    longitud: -77.0257,
    paraderoCercano: 'Estación Ricardo Palma',
    servicioTransporte: 'Metropolitano',
    minutosAPie: 3,
  },
];

// Para que "Este fin de semana" en Buscar siempre tenga eventos.
// Si hoy ya es domingo, los dos van hoy
function diaDelFinDeSemana(cual: 'sabado' | 'domingo') {
  const hoy = new Date(Date.now() - 5 * 60 * 60 * 1000).getUTCDay();
  if (hoy === 0) return 0;
  const sabado = hoy === 6 ? 0 : 6 - hoy;
  return cual === 'sabado' ? sabado : sabado + 1;
}

type EventoEjemplo = {
  titulo: string;
  categoria: string;
  lugar: number;
  dias: number;
  hora: number;
  horas: number;
  precio: number | null;
  etiquetas: string[];
  descripcion: string;
};

const eventos: EventoEjemplo[] = [
  {
    titulo: 'Noche de Guitarras Eléctricas Vol. 3',
    categoria: 'Rock',
    lugar: 6,
    dias: 3,
    hora: 20,
    horas: 3,
    precio: 35,
    etiquetas: ['rock', 'envivo'],
    descripcion: 'Tres bandas inventadas tocan sus mejores riffs frente al mar.',
  },
  {
    titulo: 'Rock en la Reserva: Bandas Emergentes',
    categoria: 'Rock',
    lugar: 2,
    dias: 5,
    hora: 17,
    horas: 5,
    precio: 25,
    etiquetas: ['rock', 'bandasnuevas'],
    descripcion: 'Una tarde para descubrir bandas emergentes que todavía no existen.',
  },
  {
    titulo: 'Sesiones Indie al Atardecer',
    categoria: 'Indie',
    lugar: 6,
    dias: 6,
    hora: 18,
    horas: 3,
    precio: 20,
    etiquetas: ['indie', 'acústico'],
    descripcion: 'Guitarras suaves y canciones propias mientras se oculta el sol.',
  },
  {
    titulo: 'Indie Pop Miraflores: Edición Ficticia',
    categoria: 'Indie',
    lugar: 5,
    dias: 18,
    hora: 19,
    horas: 3,
    precio: 30,
    etiquetas: ['indie', 'pop'],
    descripcion: 'Un cartel inventado de indie pop limeño en una sola noche.',
  },
  {
    titulo: 'Jazz de Medianoche en el Centro',
    categoria: 'Jazz',
    lugar: 0,
    dias: 8,
    hora: 22,
    horas: 2,
    precio: 45,
    etiquetas: ['jazz', 'noche'],
    descripcion: 'Un trío imaginario recorre estándares de jazz en el centro de Lima.',
  },
  {
    titulo: 'Cuarteto Imaginario: Jazz y Bossa',
    categoria: 'Jazz',
    lugar: 5,
    dias: diaDelFinDeSemana('sabado'),
    hora: 20,
    horas: 2,
    precio: 40,
    etiquetas: ['jazz', 'bossanova'],
    descripcion: 'Jazz y bossa nova a cargo de un cuarteto que solo existe en este seed.',
  },
  {
    titulo: 'Pulso Electrónico: Sunset Set',
    categoria: 'Electrónica',
    lugar: 2,
    dias: 9,
    hora: 16,
    horas: 6,
    precio: 50,
    etiquetas: ['electrónica', 'dj'],
    descripcion: 'Sets de DJs ficticios desde la tarde hasta la noche.',
  },
  {
    titulo: 'Sintetizadores del Pacífico',
    categoria: 'Electrónica',
    lugar: 6,
    dias: diaDelFinDeSemana('domingo'),
    hora: 22,
    horas: 4,
    precio: 40,
    etiquetas: ['electrónica', 'synth'],
    descripcion: 'Música hecha en vivo con sintetizadores y cajas de ritmo.',
  },
  {
    titulo: 'Batalla de Rimas Lima Norte-Sur',
    categoria: 'Hip hop',
    lugar: 4,
    dias: 6,
    hora: 14,
    horas: 3,
    precio: null,
    etiquetas: ['hiphop', 'freestyle', 'gratis'],
    descripcion: 'Competencia de freestyle entre MCs inventados. Entrada libre.',
  },
  {
    titulo: 'Beats y Barras: Taller Abierto',
    categoria: 'Hip hop',
    lugar: 5,
    dias: 15,
    hora: 16,
    horas: 2,
    precio: 15,
    etiquetas: ['hiphop', 'taller'],
    descripcion: 'Aprende a armar un beat y escribir tus primeras barras.',
  },
  {
    titulo: 'Muros que Hablan: Recorrido de Grafiti',
    categoria: 'Arte urbano',
    lugar: 6,
    dias: 4,
    hora: 14,
    horas: 2,
    precio: null,
    etiquetas: ['grafiti', 'recorrido', 'gratis'],
    descripcion: 'Caminata guiada por murales de Barranco con historias inventadas.',
  },
  {
    titulo: 'Stencil Lab para Principiantes',
    categoria: 'Arte urbano',
    lugar: 1,
    dias: 4,
    hora: 10,
    horas: 3,
    precio: 20,
    etiquetas: ['stencil', 'taller'],
    descripcion: 'Taller práctico de stencil. Los materiales están incluidos.',
  },
  {
    titulo: 'Ruta del Cebiche Imaginario',
    categoria: 'Gastronomía',
    lugar: 7,
    dias: 2,
    hora: 11,
    horas: 3,
    precio: 30,
    etiquetas: ['comida', 'mercado'],
    descripcion: 'Recorrido de puestos ficticios para probar distintas versiones de cebiche.',
  },
  {
    titulo: 'Feria de Sabores de Mercado',
    categoria: 'Gastronomía',
    lugar: 7,
    dias: 2,
    hora: 9,
    horas: 6,
    precio: null,
    etiquetas: ['comida', 'feria', 'gratis'],
    descripcion: 'Productores inventados ofrecen degustaciones toda la mañana.',
  },
  {
    titulo: 'La Comedia del Puente Roto',
    categoria: 'Teatro',
    lugar: 0,
    dias: 10,
    hora: 20,
    horas: 2,
    precio: 35,
    etiquetas: ['teatro', 'comedia'],
    descripcion: 'Obra ficticia sobre tres vecinos que intentan arreglar un puente.',
  },
  {
    titulo: 'Monólogos de Medianoche',
    categoria: 'Teatro',
    lugar: 3,
    dias: 13,
    hora: 21,
    horas: 2,
    precio: 40,
    etiquetas: ['teatro', 'standup'],
    descripcion: 'Cinco monologuistas inventados y un micrófono abierto al final.',
  },
  {
    titulo: 'Ciclo de Cine Peruano Inventado',
    categoria: 'Cine',
    lugar: 1,
    dias: 6,
    hora: 11,
    horas: 3,
    precio: null,
    etiquetas: ['cine', 'gratis'],
    descripcion: 'Proyección de cortos ficticios con conversatorio al final.',
  },
  {
    titulo: 'Cine bajo las Estrellas en la Reserva',
    categoria: 'Cine',
    lugar: 2,
    dias: 14,
    hora: 19,
    horas: 3,
    precio: 10,
    etiquetas: ['cine', 'airelibre'],
    descripcion: 'Película al aire libre. Trae tu manta.',
  },
  {
    titulo: 'Feria del Libro Independiente de Miraflores',
    categoria: 'Ferias',
    lugar: 4,
    dias: 7,
    hora: 10,
    horas: 9,
    precio: null,
    etiquetas: ['libros', 'feria', 'gratis'],
    descripcion: 'Editoriales independientes inventadas y fanzines en el parque.',
  },
  {
    titulo: 'Mercadito de Diseño Joven',
    categoria: 'Ferias',
    lugar: 6,
    dias: 8,
    hora: 11,
    horas: 8,
    precio: null,
    etiquetas: ['diseño', 'emprendimiento', 'gratis'],
    descripcion: 'Ropa, ilustración y accesorios de marcas que no existen.',
  },
  {
    titulo: 'Sonidos de los Andes: Concierto de Zampoñas',
    categoria: 'Cultura andina',
    lugar: 3,
    dias: 13,
    hora: 19,
    horas: 2,
    precio: 50,
    etiquetas: ['músicaandina', 'concierto'],
    descripcion: 'Un ensamble imaginario de zampoñas, charango y quena.',
  },
  {
    titulo: 'Taller de Tejido Andino',
    categoria: 'Cultura andina',
    lugar: 1,
    dias: 13,
    hora: 10,
    horas: 3,
    precio: 25,
    etiquetas: ['tejido', 'taller'],
    descripcion: 'Aprende técnicas básicas de tejido con hilos de colores.',
  },
  {
    titulo: 'Corrida Nocturna 5K de la Reserva',
    categoria: 'Deporte',
    lugar: 2,
    dias: 17,
    hora: 19,
    horas: 2,
    precio: 30,
    etiquetas: ['running', '5k'],
    descripcion: 'Carrera de 5 km entre las fuentes iluminadas.',
  },
  {
    titulo: 'Skate Jam en el Parque',
    categoria: 'Deporte',
    lugar: 4,
    dias: 4,
    hora: 16,
    horas: 4,
    precio: null,
    etiquetas: ['skate', 'gratis'],
    descripcion: 'Encuentro abierto de skate con retos para todos los niveles.',
  },
  {
    titulo: 'Yoga al Aire Libre en Barranco',
    categoria: 'Bienestar',
    lugar: 6,
    dias: 1,
    hora: 8,
    horas: 1,
    precio: 15,
    etiquetas: ['yoga', 'mañana'],
    descripcion: 'Clase de yoga frente al mar para empezar el día.',
  },
  {
    titulo: 'Meditación Guiada en el Museo',
    categoria: 'Bienestar',
    lugar: 1,
    dias: 13,
    hora: 9,
    horas: 1,
    precio: 10,
    etiquetas: ['meditación', 'calma'],
    descripcion: 'Una hora de meditación guiada entre salas de arte.',
  },
  {
    titulo: 'Festival Ficticio de Bandas Universitarias',
    categoria: 'Festivales',
    lugar: 2,
    dias: 8,
    hora: 14,
    horas: 8,
    precio: 40,
    etiquetas: ['festival', 'bandas'],
    descripcion: 'Bandas de universidades inventadas compiten por un premio simbólico.',
  },
  {
    titulo: 'Festival de Luces y Música del Centro',
    categoria: 'Festivales',
    lugar: 0,
    dias: 8,
    hora: 17,
    horas: 5,
    precio: null,
    etiquetas: ['festival', 'luces', 'gratis'],
    descripcion: 'Proyecciones de luz y música en vivo en el centro histórico.',
  },
  {
    titulo: 'Charla: Historia Secreta de Lima (Ficticia)',
    categoria: 'Cultura general',
    lugar: 5,
    dias: 2,
    hora: 19,
    horas: 2,
    precio: null,
    etiquetas: ['charla', 'historia', 'gratis'],
    descripcion: 'Una charla entretenida con leyendas limeñas inventadas.',
  },
  {
    titulo: 'Noche de Trivia Cultural',
    categoria: 'Cultura general',
    lugar: 5,
    dias: 0,
    hora: 20,
    horas: 3,
    precio: 10,
    etiquetas: ['trivia', 'amigos'],
    descripcion: 'Arma tu equipo y responde preguntas de cultura general.',
  },
];

// Rutas populares: solo con eventos que existen arriba (por título), en orden de fecha y hora.
// Las de un día tienen todos sus eventos el mismo día; las de semana, en 7 días o menos.
// "antes" es el nombre anterior de una ruta renombrada, para actualizarla en vez de duplicarla
const rutas = [
  {
    nombre: 'Noche de jazz y luces en el Centro',
    descripcion: 'Un festival de luces al caer la tarde y jazz de medianoche en el Centro de Lima.',
    eventos: ['Festival de Luces y Música del Centro', 'Jazz de Medianoche en el Centro'],
  },
  {
    nombre: 'Ruta de ferias y mercados',
    descripcion: 'Una semana de ferias: sabores de mercado, libros independientes y diseño joven.',
    eventos: [
      'Feria de Sabores de Mercado',
      'Feria del Libro Independiente de Miraflores',
      'Mercadito de Diseño Joven',
    ],
  },
  {
    nombre: 'Sabores e historia de Lima',
    descripcion:
      'Feria de mercado, cebiche al mediodía y una charla sobre la historia de la ciudad.',
    eventos: [
      'Feria de Sabores de Mercado',
      'Ruta del Cebiche Imaginario',
      'Charla: Historia Secreta de Lima (Ficticia)',
    ],
  },
  {
    nombre: 'Rock y buena vibra',
    descripcion:
      'Una semana de guitarras eléctricas, bandas emergentes y un festival universitario.',
    eventos: [
      'Noche de Guitarras Eléctricas Vol. 3',
      'Rock en la Reserva: Bandas Emergentes',
      'Festival Ficticio de Bandas Universitarias',
    ],
  },
  {
    nombre: 'Arte urbano sin prisa',
    descripcion: 'Stencil en el MALI, grafiti en Barranco y skate en Miraflores, en un solo día.',
    eventos: [
      'Stencil Lab para Principiantes',
      'Muros que Hablan: Recorrido de Grafiti',
      'Skate Jam en el Parque',
    ],
  },
  {
    nombre: 'Una semana de planes gratis',
    antes: 'Plan gratis, noche memorable',
    descripcion: 'Historia, rimas y luces en una semana sin pagar entrada.',
    eventos: [
      'Charla: Historia Secreta de Lima (Ficticia)',
      'Batalla de Rimas Lima Norte-Sur',
      'Festival de Luces y Música del Centro',
    ],
  },
  {
    nombre: 'Del Centro al mar en transporte',
    descripcion: 'Del Cercado a Barranco pasando por Miraflores, en un solo día.',
    eventos: [
      'Ciclo de Cine Peruano Inventado',
      'Batalla de Rimas Lima Norte-Sur',
      'Sesiones Indie al Atardecer',
    ],
  },
  {
    nombre: 'Cultura de la mañana a la noche',
    descripcion: 'Meditación, tejido andino, zampoñas y monólogos en un día completo.',
    eventos: [
      'Meditación Guiada en el Museo',
      'Taller de Tejido Andino',
      'Sonidos de los Andes: Concierto de Zampoñas',
      'Monólogos de Medianoche',
    ],
  },
];

const MAXIMO_DIAS_RUTA = 7;

// Antes de guardar, revisa que cada ruta tenga de 1 a 4 eventos, en orden de fecha y en 7 días o menos
function revisarRutas() {
  for (const ruta of rutas) {
    const datos = ruta.eventos.map((titulo) => {
      const evento = eventos.find((e) => e.titulo === titulo);
      if (!evento)
        throw new Error(`La ruta "${ruta.nombre}" usa un evento que no existe: ${titulo}`);
      return evento;
    });
    if (datos.length < 1 || datos.length > 4) {
      throw new Error(`La ruta "${ruta.nombre}" debe tener de 1 a 4 eventos`);
    }
    const momentos = datos.map((evento) => evento.dias * 24 + evento.hora);
    if (momentos.some((momento, i) => i > 0 && momento < momentos[i - 1])) {
      throw new Error(`Los eventos de la ruta "${ruta.nombre}" no están en orden de fecha`);
    }
    const dias = datos.map((evento) => evento.dias);
    if (Math.max(...dias) - Math.min(...dias) + 1 > MAXIMO_DIAS_RUTA) {
      throw new Error(`La ruta "${ruta.nombre}" pasa de ${MAXIMO_DIAS_RUTA} días`);
    }
  }
}

// Lima está en UTC-5 todo el año
function fechaLima(dias: number, hora: number) {
  const hoyLima = new Date(Date.now() - 5 * 60 * 60 * 1000);
  return new Date(
    Date.UTC(
      hoyLima.getUTCFullYear(),
      hoyLima.getUTCMonth(),
      hoyLima.getUTCDate() + dias,
      hora + 5,
    ),
  );
}

// Usuario a partir del correo: "explorador.gratis@runago.test" → "explorador_gratis"
function usuarioDe(correo: string) {
  return correo
    .split('@')[0]
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '_')
    .slice(0, 20);
}

async function crearAdmin() {
  const contrasenaHash = await bcrypt.hash(admin.contrasena, 10);
  await prisma.usuario.upsert({
    where: { correo: admin.correo },
    update: { contrasenaHash, rol: 'ADMIN' },
    create: {
      nombre: 'Administrador',
      usuario: usuarioDe(admin.correo),
      correo: admin.correo,
      contrasenaHash,
      rol: 'ADMIN',
    },
  });
}

async function crearOrganizador(nombre: string, correo: string) {
  const existente = await prisma.usuario.findUnique({ where: { correo } });
  // Si ya existía, solo se actualiza el nombre (así se corrigen los nombres viejos)
  if (existente) return prisma.usuario.update({ where: { id: existente.id }, data: { nombre } });

  const contrasena = ORGANIZADOR_PASSWORD || randomBytes(9).toString('base64url');
  const organizador = await prisma.usuario.create({
    data: {
      nombre,
      usuario: usuarioDe(correo),
      correo,
      contrasenaHash: await bcrypt.hash(contrasena, 10),
      rol: 'ORGANIZADOR',
    },
  });

  if (ORGANIZADOR_PASSWORD) {
    console.info(`Organizador creado: ${correo} (contraseña de ORGANIZADOR_PASSWORD)`);
  } else {
    console.info(
      `Organizador creado: ${correo} / contraseña: ${contrasena} (guárdala, no se vuelve a mostrar)`,
    );
  }
  return organizador;
}

// ---------- Usuarios de prueba por rol y plan (para la demo) ----------
// La contraseña es pública a propósito: está en el README. No usarlos con datos reales
const CONTRASENA_DEMO = 'RunaGo2026';
const DIA_MS = 24 * 60 * 60 * 1000;

const usuariosDemo = [
  {
    nombre: 'Lucía Explora (gratuito)',
    correo: 'explorador.gratis@runago.test',
    rol: 'EXPLORADOR',
    plan: null,
  },
  {
    nombre: 'Diego Premium (premium)',
    correo: 'explorador.premium@runago.test',
    rol: 'EXPLORADOR',
    plan: 'EXPLORADOR_PREMIUM',
  },
  {
    nombre: 'Colectivo Gratis (gratuito)',
    correo: 'organizador.gratis@runago.test',
    rol: 'ORGANIZADOR',
    plan: null,
  },
  {
    nombre: 'Productora Básica (básico)',
    correo: 'organizador.basico@runago.test',
    rol: 'ORGANIZADOR',
    plan: 'ORGANIZADOR_BASICO',
  },
  {
    nombre: 'Festivales Pro (pro)',
    correo: 'organizador.pro@runago.test',
    rol: 'ORGANIZADOR',
    plan: 'ORGANIZADOR_PRO',
  },
  {
    nombre: 'Admin RunaGo',
    correo: 'admin.demo@runago.test',
    rol: 'ADMIN',
    plan: null,
  },
] as const;

// El explorador gratuito empieza con 4 eventos en su plan: con 1 más llega al límite de 5
const planDelExploradorGratis = [
  'Feria de Sabores de Mercado',
  'Sesiones Indie al Atardecer',
  'Festival de Luces y Música del Centro',
  'Jazz de Medianoche en el Centro',
];
const interesesDemo = ['Jazz', 'Rock', 'Indie', 'Ferias'];
const EVENTO_DEL_ORGANIZADOR_GRATIS = 'Caminata Fotográfica por Barranco (demo)';

// Deja una sola membresía activa con ese plan (o ninguna si es gratuito)
async function dejarPlan(usuarioId: number, plan: (typeof usuariosDemo)[number]['plan']) {
  await prisma.membresia.updateMany({
    where: { usuarioId, estado: 'ACTIVA', ...(plan && { plan: { not: plan } }) },
    data: { estado: 'CANCELADA' },
  });
  if (!plan) return;
  const activa = await prisma.membresia.findFirst({ where: { usuarioId, estado: 'ACTIVA', plan } });
  const hoy = new Date();
  const datos = { fechaInicio: hoy, fechaFin: new Date(hoy.getTime() + 30 * DIA_MS) };
  if (activa) {
    await prisma.membresia.update({ where: { id: activa.id }, data: datos });
  } else {
    await prisma.membresia.create({ data: { usuarioId, plan, ...datos } });
  }
}

// Cada vez que se corre el seed, los usuarios de prueba vuelven a su estado inicial
async function crearUsuariosDemo(organizadoresDelCatalogo: { id: number }[]) {
  const contrasenaHash = await bcrypt.hash(CONTRASENA_DEMO, 10);
  const categoriasInteres = await prisma.categoria.findMany({
    where: { nombre: { in: interesesDemo } },
  });

  for (const demo of usuariosDemo) {
    const usuario = await prisma.usuario.upsert({
      where: { correo: demo.correo },
      update: {
        nombre: demo.nombre,
        usuario: usuarioDe(demo.correo),
        rol: demo.rol,
        contrasenaHash,
        activo: true,
      },
      create: {
        nombre: demo.nombre,
        usuario: usuarioDe(demo.correo),
        correo: demo.correo,
        rol: demo.rol,
        contrasenaHash,
      },
    });
    await dejarPlan(usuario.id, demo.plan);

    if (demo.rol === 'EXPLORADOR') {
      await prisma.interesUsuario.deleteMany({ where: { usuarioId: usuario.id } });
      await prisma.interesUsuario.createMany({
        data: categoriasInteres.map((categoria) => ({
          usuarioId: usuario.id,
          categoriaId: categoria.id,
        })),
      });
    }

    if (demo.correo === 'explorador.gratis@runago.test') {
      const eventosPlan = await prisma.evento.findMany({
        where: { titulo: { in: planDelExploradorGratis } },
      });
      await prisma.favorito.deleteMany({ where: { usuarioId: usuario.id } });
      await prisma.favorito.createMany({
        data: eventosPlan.map((evento) => ({
          usuarioId: usuario.id,
          eventoId: evento.id,
          enPlan: true,
        })),
      });
    }

    if (demo.correo === 'organizador.gratis@runago.test') {
      // Un evento ya publicado este mes: puede crear 1 más y el siguiente choca con el límite
      await prisma.evento.deleteMany({
        where: { organizadorId: usuario.id, titulo: { not: EVENTO_DEL_ORGANIZADOR_GRATIS } },
      });
      const lugar = await prisma.lugar.findFirstOrThrow({ where: { nombre: 'Bajada de Baños' } });
      const categoria = await prisma.categoria.findUniqueOrThrow({
        where: { nombre: 'Arte urbano' },
      });
      const fechaInicio = fechaLima(10, 9);
      const data = {
        titulo: EVENTO_DEL_ORGANIZADOR_GRATIS,
        descripcion:
          'Recorrido a pie para fotografiar murales y calles de Barranco. (Evento ficticio de ejemplo)',
        etiquetas: ['fotografía', 'caminata'],
        fechaInicio,
        fechaFin: new Date(fechaInicio.getTime() + 3 * 60 * 60 * 1000),
        latitud: lugar.latitud,
        longitud: lugar.longitud,
        precioReferencia: null,
        organizadorId: usuario.id,
        categoriaId: categoria.id,
        lugarId: lugar.id,
        estado: 'PUBLICADO' as const,
        creadoEn: new Date(),
      };
      const existente = await prisma.evento.findFirst({
        where: { organizadorId: usuario.id, titulo: EVENTO_DEL_ORGANIZADOR_GRATIS },
      });
      if (existente) {
        await prisma.evento.update({ where: { id: existente.id }, data });
      } else {
        await prisma.evento.create({ data });
      }
    }
  }

  // Los dueños del catálogo de ejemplo son Pro, para que sus 30 eventos no choquen con el límite
  for (const organizador of organizadoresDelCatalogo) {
    await dejarPlan(organizador.id, 'ORGANIZADOR_PRO');
  }
}

async function main() {
  revisarRutas();
  await crearAdmin();
  const organizadores = [
    await crearOrganizador('Colectivo Sonido Lima', 'organizador1@runago.test'),
    await crearOrganizador('Cultura Viva Producciones', 'organizador2@runago.test'),
  ];

  for (const nombre of categorias) {
    await prisma.categoria.upsert({ where: { nombre }, update: {}, create: { nombre } });
  }

  const lugaresGuardados = [];
  for (const lugar of lugares) {
    const existente = await prisma.lugar.findFirst({ where: { nombre: lugar.nombre } });
    lugaresGuardados.push(
      existente
        ? await prisma.lugar.update({ where: { id: existente.id }, data: lugar })
        : await prisma.lugar.create({ data: lugar }),
    );
  }

  for (const [i, evento] of eventos.entries()) {
    const lugar = lugaresGuardados[evento.lugar];
    const categoria = await prisma.categoria.findUniqueOrThrow({
      where: { nombre: evento.categoria },
    });
    const fechaInicio = fechaLima(evento.dias, evento.hora);

    const data = {
      titulo: evento.titulo,
      descripcion: `${evento.descripcion} (Evento ficticio de ejemplo)`,
      etiquetas: evento.etiquetas,
      fechaInicio,
      fechaFin: new Date(fechaInicio.getTime() + evento.horas * 60 * 60 * 1000),
      latitud: lugar.latitud,
      longitud: lugar.longitud,
      imagenUrl: null,
      precioReferencia: evento.precio,
      organizadorId: organizadores[i % 2].id,
      categoriaId: categoria.id,
      lugarId: lugar.id,
      // Si en un ensayo el admin lo ocultó, el seed lo vuelve a publicar
      estado: 'PUBLICADO' as const,
    };

    const existente = await prisma.evento.findFirst({ where: { titulo: evento.titulo } });
    if (existente) {
      await prisma.evento.update({ where: { id: existente.id }, data });
    } else {
      await prisma.evento.create({ data });
    }
  }

  // Rutas: se actualizan por nombre (o por su nombre anterior) y se vuelven a armar sus eventos.
  // Cada una queda a nombre de un organizador, como las que ellos crean desde su panel
  for (const [i, ruta] of rutas.entries()) {
    const organizadorId = organizadores[i % 2].id;
    const anterior = ruta.antes
      ? await prisma.ruta.findUnique({ where: { nombre: ruta.antes } })
      : null;
    const guardada = anterior
      ? await prisma.ruta.update({
          where: { id: anterior.id },
          data: { nombre: ruta.nombre, descripcion: ruta.descripcion, organizadorId },
        })
      : await prisma.ruta.upsert({
          where: { nombre: ruta.nombre },
          update: { descripcion: ruta.descripcion, organizadorId },
          create: { nombre: ruta.nombre, descripcion: ruta.descripcion, organizadorId },
        });
    const eventosRuta = await Promise.all(
      ruta.eventos.map((titulo) => prisma.evento.findFirstOrThrow({ where: { titulo } })),
    );
    await prisma.rutaEvento.deleteMany({ where: { rutaId: guardada.id } });
    await prisma.rutaEvento.createMany({
      data: eventosRuta.map((evento, i) => ({
        rutaId: guardada.id,
        eventoId: evento.id,
        orden: i + 1,
      })),
    });
  }

  await crearUsuariosDemo(organizadores);

  const conteo = {
    usuarios: await prisma.usuario.count(),
    categorias: await prisma.categoria.count(),
    lugares: await prisma.lugar.count(),
    eventos: await prisma.evento.count(),
    favoritos: await prisma.favorito.count(),
    intereses_usuario: await prisma.interesUsuario.count(),
    membresias: await prisma.membresia.count(),
    pagos: await prisma.pago.count(),
    resenas: await prisma.resena.count(),
    fotos: await prisma.foto.count(),
    rutas: await prisma.ruta.count(),
    rutas_eventos: await prisma.rutaEvento.count(),
  };

  console.info('Seed terminado. Registros por tabla:');
  for (const [tabla, total] of Object.entries(conteo)) {
    console.info(`- ${tabla}: ${total}`);
  }
}

main()
  .catch((error) => {
    console.error('Error al ejecutar el seed:', error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
