import { Request, Response } from 'express';
import * as rutaService from '../services/ruta.service';
import {
  rutaIdSchema,
  rutasPopularesQuerySchema,
  rutasSugeridasQuerySchema,
} from '../validators/rutas.validator';

export async function getPopulares(req: Request, res: Response) {
  const paginacion = rutasPopularesQuerySchema.parse(req.query);
  const resultado = await rutaService.listarPopulares(paginacion, req.usuario?.id);
  res.json({ ok: true, ...resultado });
}

export async function getSugeridas(req: Request, res: Response) {
  const { lat, lng } = rutasSugeridasQuerySchema.parse(req.query);
  const rutas = await rutaService.sugerirRutas({ latitud: lat, longitud: lng }, req.usuario?.id);
  res.json({ ok: true, rutas, radioKm: rutaService.RADIO_SUGERIDAS_KM });
}

export async function getRuta(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const ruta = await rutaService.obtenerRuta(id, req.usuario?.id);
  res.json({ ok: true, ruta });
}

export async function postGuardar(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const resultado = await rutaService.guardarRuta(req.usuario!.id, id);
  res.status(201).json({ ok: true, ...resultado });
}

export async function deleteGuardar(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const resultado = await rutaService.quitarRuta(req.usuario!.id, id);
  res.json({ ok: true, ...resultado });
}

export async function postPlan(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const resultado = await rutaService.agregarRutaAlPlan(req.usuario!.id, id, req.usuario!.rol);
  res.json({ ok: true, ...resultado });
}

export async function deletePlan(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const resultado = await rutaService.quitarRutaDelPlan(req.usuario!.id, id);
  res.json({ ok: true, ...resultado });
}

export async function getMisRutas(req: Request, res: Response) {
  const rutas = await rutaService.listarGuardadas(req.usuario!.id);
  res.json({ ok: true, rutas, total: rutas.length });
}
