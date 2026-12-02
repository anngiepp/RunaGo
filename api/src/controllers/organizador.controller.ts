import { Request, Response } from 'express';
import * as fotoService from '../services/foto.service';
import * as organizadorService from '../services/organizador.service';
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
