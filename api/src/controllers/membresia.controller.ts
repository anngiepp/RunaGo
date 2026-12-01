import { Request, Response } from 'express';
import * as membresiaService from '../services/membresia.service';

export async function getMembresia(req: Request, res: Response) {
  const membresia = await membresiaService.obtenerMembresia(req.usuario!.id, req.usuario!.rol);
  res.json({ ok: true, ...membresia });
}

export async function postMembresia(req: Request, res: Response) {
  const resultado = await membresiaService.cambiarPlan(
    req.usuario!.id,
    req.usuario!.rol,
    req.body.plan,
    Boolean(req.body.tarjeta),
  );
  res.json({ ok: true, ...resultado });
}
