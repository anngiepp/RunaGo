import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { buscarPlan, inicioDeMesLima } from '../lib/planes';
import type { EstadoEvento, Prisma, Rol } from '../generated/prisma/client';
import { eventosProximos, formatearEvento, incluirEvento } from './evento.service';

const membresiaActiva = () => ({ estado: 'ACTIVA' as const, fechaFin: { gte: new Date() } });

// Para las tarjetas del panel. Los ingresos son la suma de los pagos de prueba del mes (hora de Lima)
export async function resumen() {
  const [porRol, desactivados, publicados, ocultos, porPlan, pagosDelMes] = await Promise.all([
    prisma.usuario.groupBy({ by: ['rol'], _count: { _all: true } }),
    prisma.usuario.count({ where: { activo: false } }),
    prisma.evento.count({ where: eventosProximos() }),
    prisma.evento.count({ where: { estado: 'OCULTO' } }),
    prisma.membresia.groupBy({ by: ['plan'], where: membresiaActiva(), _count: { _all: true } }),
    prisma.pago.aggregate({
      where: { estado: 'SIMULADO', creadoEn: { gte: inicioDeMesLima() } },
      _sum: { monto: true },
      _count: { _all: true },
    }),
  ]);

  const usuarios = { EXPLORADOR: 0, ORGANIZADOR: 0, ADMIN: 0 };
  porRol.forEach((grupo) => (usuarios[grupo.rol] = grupo._count._all));
  const membresias = { EXPLORADOR_PREMIUM: 0, ORGANIZADOR_BASICO: 0, ORGANIZADOR_PRO: 0 };
  porPlan.forEach((grupo) => (membresias[grupo.plan] = grupo._count._all));

  return {
    usuarios: {
      ...usuarios,
      total: usuarios.EXPLORADOR + usuarios.ORGANIZADOR + usuarios.ADMIN,
      desactivados,
    },
    eventos: { publicados, ocultos },
    membresias: {
      ...membresias,
      total:
        membresias.EXPLORADOR_PREMIUM + membresias.ORGANIZADOR_BASICO + membresias.ORGANIZADOR_PRO,
    },
    ingresosDelMes: {
      total: Number(pagosDelMes._sum.monto ?? 0),
      pagos: pagosDelMes._count._all,
      desde: inicioDeMesLima(),
    },
  };
}

export async function listarUsuarios(filtros: { rol?: Rol; q?: string }) {
  const where: Prisma.UsuarioWhereInput = {};
  if (filtros.rol) where.rol = filtros.rol;
  if (filtros.q) {
    where.OR = [
      { nombre: { contains: filtros.q, mode: 'insensitive' } },
      { correo: { contains: filtros.q, mode: 'insensitive' } },
    ];
  }

  const usuarios = await prisma.usuario.findMany({
    where,
    select: {
      id: true,
      nombre: true,
      correo: true,
      rol: true,
      activo: true,
      creadoEn: true,
      membresias: {
        where: membresiaActiva(),
        orderBy: { id: 'desc' },
        take: 1,
        select: { plan: true },
      },
    },
    orderBy: [{ creadoEn: 'desc' }, { id: 'desc' }],
    take: 100,
  });

  return usuarios.map(({ membresias, ...usuario }) => ({
    ...usuario,
    // El administrador no tiene plan
    plan: buscarPlan(usuario.rol, membresias[0]?.plan ?? 'GRATUITO')?.nombre ?? null,
  }));
}

export async function cambiarEstadoUsuario(adminId: number, id: number, activo: boolean) {
  if (id === adminId && !activo) {
    throw new HttpError(400, 'No puedes desactivar tu propia cuenta');
  }
  const usuario = await prisma.usuario.findUnique({ where: { id }, select: { id: true } });
  if (!usuario) {
    throw new HttpError(404, 'No encontramos ese usuario');
  }
  return prisma.usuario.update({
    where: { id },
    data: { activo },
    select: { id: true, nombre: true, correo: true, rol: true, activo: true },
  });
}

export async function listarEventos(filtros: { q?: string }) {
  const eventos = await prisma.evento.findMany({
    where: filtros.q
      ? {
          OR: [
            { titulo: { contains: filtros.q, mode: 'insensitive' } },
            { organizador: { nombre: { contains: filtros.q, mode: 'insensitive' } } },
          ],
        }
      : {},
    include: incluirEvento,
    orderBy: [{ fechaInicio: 'desc' }, { id: 'desc' }],
    take: 200,
  });
  return eventos.map((evento) => ({ ...formatearEvento(evento), estado: evento.estado }));
}

async function buscarEvento(id: number) {
  const evento = await prisma.evento.findUnique({ where: { id }, select: { id: true } });
  if (!evento) {
    throw new HttpError(404, 'No encontramos ese evento');
  }
}

export async function cambiarEstadoEvento(id: number, estado: EstadoEvento) {
  await buscarEvento(id);
  return prisma.evento.update({
    where: { id },
    data: { estado },
    select: { id: true, titulo: true, estado: true },
  });
}

export async function eliminarEvento(id: number) {
  await buscarEvento(id);
  await prisma.evento.delete({ where: { id } });
}
