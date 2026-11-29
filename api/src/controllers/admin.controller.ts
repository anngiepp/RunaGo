import { Request, Response } from 'express';
import * as adminService from '../services/admin.service';
import {
  filtrosEventosSchema,
  filtrosUsuariosSchema,
  usuarioIdSchema,
} from '../validators/admin.validator';
import { eventoIdSchema } from '../validators/eventos.validator';

export async function getResumen(_req: Request, res: Response) {
  res.json({ ok: true, ...(await adminService.resumen()) });
}

export async function getUsuarios(req: Request, res: Response) {
  const usuarios = await adminService.listarUsuarios(filtrosUsuariosSchema.parse(req.query));
  res.json({ ok: true, usuarios });
}

export async function patchUsuario(req: Request, res: Response) {
  const { id } = usuarioIdSchema.parse(req.params);
  const usuario = await adminService.cambiarEstadoUsuario(req.usuario!.id, id, req.body.activo);
  res.json({ ok: true, usuario });
}

export async function getEventos(req: Request, res: Response) {
  const eventos = await adminService.listarEventos(filtrosEventosSchema.parse(req.query));
  res.json({ ok: true, eventos });
}

export async function patchEvento(req: Request, res: Response) {
  const { id } = eventoIdSchema.parse(req.params);
  const evento = await adminService.cambiarEstadoEvento(id, req.body.estado);
  res.json({ ok: true, evento });
}

export async function deleteEvento(req: Request, res: Response) {
  const { id } = eventoIdSchema.parse(req.params);
  await adminService.eliminarEvento(id);
  res.json({ ok: true });
}
