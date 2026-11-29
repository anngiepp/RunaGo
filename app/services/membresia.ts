import { api } from '@/lib/api';
import type { CodigoPlan, Membresia, PagoSimulado, TarjetaPrueba } from '@/types';

export async function obtenerMembresia() {
  return api<Membresia>('/me/membership');
}

// El pago es de prueba: la API no guarda la tarjeta ni cobra nada
export async function cambiarPlan(plan: CodigoPlan, tarjeta?: TarjetaPrueba) {
  return api<Membresia & { pago: PagoSimulado | null }>('/me/membership', {
    method: 'POST',
    body: { plan, tarjeta },
  });
}
