import { prisma } from '../lib/prisma';
import { HttpError } from '../lib/http-error';
import { buscarPlan, inicioDeMesLima, planesDe, type CodigoPlan } from '../lib/planes';
import type { Rol } from '../generated/prisma/client';
import { eventosProximos } from './evento.service';

const DIAS_DE_MEMBRESIA = 30;
const DIA_MS = 24 * 60 * 60 * 1000;

async function membresiaActiva(usuarioId: number) {
  return prisma.membresia.findFirst({
    where: { usuarioId, estado: 'ACTIVA', fechaFin: { gte: new Date() } },
    orderBy: { id: 'desc' },
  });
}

// Básico y Pro de organizador: tienen sugerencias automáticas para armar rutas
export async function tienePlanPagado(usuarioId: number) {
  const activa = await membresiaActiva(usuarioId);
  return activa?.plan === 'ORGANIZADOR_BASICO' || activa?.plan === 'ORGANIZADOR_PRO';
}

// Explorador: eventos próximos en su plan. Organizador: eventos que creó este mes
async function contarUso(usuarioId: number, rol: Rol) {
  if (rol === 'ORGANIZADOR') {
    return prisma.evento.count({
      where: { organizadorId: usuarioId, creadoEn: { gte: inicioDeMesLima() } },
    });
  }
  return prisma.favorito.count({
    where: { usuarioId, enPlan: true, evento: eventosProximos() },
  });
}

export async function obtenerMembresia(usuarioId: number, rol: Rol) {
  const [activa, usados] = await Promise.all([
    membresiaActiva(usuarioId),
    contarUso(usuarioId, rol),
  ]);
  const plan = buscarPlan(rol, activa?.plan ?? 'GRATUITO');
  if (!plan) {
    throw new HttpError(403, 'Tu tipo de cuenta no tiene membresías');
  }
  return {
    plan,
    vence: activa?.fechaFin ?? null,
    uso: { usados, limite: plan.limite },
    planes: planesDe(rol),
  };
}

function mensajeDeLimite(rol: Rol, plan: { nombre: string; limite: number | null }) {
  if (rol === 'ORGANIZADOR') {
    return `Con el plan ${plan.nombre} puedes publicar ${plan.limite} eventos por mes. Mejora tu plan para publicar más.`;
  }
  return `Con el plan ${plan.nombre} puedes tener hasta ${plan.limite} eventos en Mi plan. Mejora a Premium para agregar sin límite.`;
}

// Lanza 403 LIMITE_PLAN si al sumar "nuevos" se pasa del límite de su plan
export async function verificarLimite(usuarioId: number, rol: Rol, nuevos = 1) {
  if (rol === 'ADMIN' || nuevos <= 0) return;
  const { plan, uso } = await obtenerMembresia(usuarioId, rol);
  if (plan.limite !== null && uso.usados + nuevos > plan.limite) {
    throw new HttpError(403, mensajeDeLimite(rol, plan), 'LIMITE_PLAN');
  }
}

// El pago es de prueba: solo se registra el plan, el monto y la fecha. La tarjeta no se guarda
export async function cambiarPlan(
  usuarioId: number,
  rol: Rol,
  codigo: CodigoPlan,
  conTarjeta: boolean,
) {
  const plan = buscarPlan(rol, codigo);
  if (!plan) {
    throw new HttpError(400, 'Ese plan no es para tu tipo de cuenta');
  }
  const activa = await membresiaActiva(usuarioId);
  if ((activa?.plan ?? 'GRATUITO') === codigo) {
    throw new HttpError(409, 'Ya tienes ese plan');
  }
  if (plan.precio > 0 && !conTarjeta) {
    throw new HttpError(400, 'Completa los datos de la tarjeta de prueba');
  }

  const cancelarActivas = prisma.membresia.updateMany({
    where: { usuarioId, estado: 'ACTIVA' },
    data: { estado: 'CANCELADA' },
  });

  let pago = null;
  if (plan.codigo === 'GRATUITO') {
    await cancelarActivas;
  } else {
    const hoy = new Date();
    const [, , nuevoPago] = await prisma.$transaction([
      cancelarActivas,
      prisma.membresia.create({
        data: {
          usuarioId,
          plan: plan.codigo,
          fechaInicio: hoy,
          fechaFin: new Date(hoy.getTime() + DIAS_DE_MEMBRESIA * DIA_MS),
        },
      }),
      prisma.pago.create({
        data: { usuarioId, plan: plan.codigo, monto: plan.precio },
        select: { id: true, plan: true, monto: true, estado: true, creadoEn: true },
      }),
    ]);
    pago = { ...nuevoPago, monto: Number(nuevoPago.monto) };
  }

  return { ...(await obtenerMembresia(usuarioId, rol)), pago };
}
