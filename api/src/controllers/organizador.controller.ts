import { Request, Response } from 'express';
import * as fotoService from '../services/foto.service';
import * as organizadorService from '../services/organizador.service';
import * as rutaService from '../services/ruta.service';
import * as sugerenciaService from '../services/sugerencia-ruta.service';
import { rutaIdSchema } from '../validators/rutas.validator';
import { eventoIdSchema } from '../validators/eventos.validator';

export async function getMisEventos(req: Request, res: Response) {
  const eventos = await organizadorService.listarMisEventos(req.usuario!.id);
  res.json({ ok: true, eventos });
}

export async function getMiEvento(req: Request, res: Response) {
  const { id } = eventoIdSchema.parse(req.params);
  const evento = await organizadorService.obtenerMiEvento(req.usuario!.id, id);
  res.json({ ok: true, evento });
}

export async function postEvento(req: Request, res: Response) {
  const evento = await organizadorService.crearEvento(req.usuario!.id, req.body);
  res.status(201).json({ ok: true, evento });
}

export async function putEvento(req: Request, res: Response) {
  const { id } = eventoIdSchema.parse(req.params);
  const evento = await organizadorService.actualizarEvento(req.usuario!.id, id, req.body);
  res.json({ ok: true, evento });
}

export async function deleteEvento(req: Request, res: Response) {
  const { id } = eventoIdSchema.parse(req.params);
  await organizadorService.eliminarEvento(req.usuario!.id, id);
  res.json({ ok: true });
}

export async function postFoto(req: Request, res: Response) {
  const foto = await fotoService.subirFotoEvento(
    req.usuario!.id,
    req.body,
    req.headers['content-type'],
  );
  res.status(201).json({ ok: true, ...foto });
}

export async function getMisRutas(req: Request, res: Response) {
  const rutas = await rutaService.listarMisRutas(req.usuario!.id);
  res.json({ ok: true, rutas });
}

export async function getMiRuta(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const ruta = await rutaService.obtenerMiRuta(req.usuario!.id, id);
  res.json({ ok: true, ruta });
}

export async function postRuta(req: Request, res: Response) {
  const ruta = await rutaService.crearMiRuta(req.usuario!.id, req.body);
  res.status(201).json({ ok: true, ruta });
}

export async function putRuta(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  const ruta = await rutaService.actualizarMiRuta(req.usuario!.id, id, req.body);
  res.json({ ok: true, ruta });
}

export async function deleteRuta(req: Request, res: Response) {
  const { id } = rutaIdSchema.parse(req.params);
  await rutaService.eliminarMiRuta(req.usuario!.id, id);
  res.json({ ok: true });
}

export async function getSugerenciasRuta(req: Request, res: Response) {
  const sugerencias = await sugerenciaService.sugerirRutasOrganizador(req.usuario!.id);
  res.json({ ok: true, sugerencias });
}
