import type { PlanMembresia, Rol } from '../generated/prisma/client';

// "Gratuito" no se guarda: es no tener una membresía activa
export type CodigoPlan = 'GRATUITO' | PlanMembresia;

export type Plan = {
  codigo: CodigoPlan;
  nombre: string;
  precio: number;
  limite: number | null; // null = sin límite
  beneficios: string[];
};

// Explorador: eventos en "Mi plan". Organizador: eventos publicados por mes
const planesPorRol: Record<'EXPLORADOR' | 'ORGANIZADOR', Plan[]> = {
  EXPLORADOR: [
    {
      codigo: 'GRATUITO',
      nombre: 'Gratuito',
      precio: 0,
      limite: 5,
      beneficios: ['Hasta 5 eventos en Mi plan', 'Favoritos, rutas y Cómo llegar'],
    },
    {
      codigo: 'EXPLORADOR_PREMIUM',
      nombre: 'Premium',
      precio: 9.9,
      limite: null,
      beneficios: ['Eventos sin límite en Mi plan', 'Favoritos, rutas y Cómo llegar'],
    },
  ],
  ORGANIZADOR: [
    {
      codigo: 'GRATUITO',
      nombre: 'Gratuito',
      precio: 0,
      limite: 2,
      beneficios: ['2 eventos publicados por mes', 'Tus eventos en Explorar, Buscar y el mapa'],
    },
    {
      codigo: 'ORGANIZADOR_BASICO',
      nombre: 'Básico',
      precio: 15.9,
      limite: 5,
      beneficios: [
        '5 eventos publicados por mes',
        'Tus eventos en Explorar, Buscar y el mapa',
        'Sugerencias automáticas para armar tus rutas',
      ],
    },
    {
      codigo: 'ORGANIZADOR_PRO',
      nombre: 'Pro',
      precio: 29.9,
      limite: null,
      beneficios: [
        'Eventos sin límite cada mes',
        'Tus eventos en Explorar, Buscar y el mapa',
        'Sugerencias automáticas para armar tus rutas',
      ],
    },
  ],
};

export function planesDe(rol: Rol) {
  return rol === 'ADMIN' ? [] : planesPorRol[rol];
}

export function buscarPlan(rol: Rol, codigo: CodigoPlan) {
  return planesDe(rol).find((plan) => plan.codigo === codigo);
}

// Lima está en UTC-5 todo el año: el mes empieza el día 1 a las 00:00 de Lima
export function inicioDeMesLima(ahora = new Date()) {
  const lima = new Date(ahora.getTime() - 5 * 60 * 60 * 1000);
  return new Date(Date.UTC(lima.getUTCFullYear(), lima.getUTCMonth(), 1, 5));
}
