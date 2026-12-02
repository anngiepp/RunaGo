import { Request, Response } from 'express';
import * as authService from '../services/auth.service';

export async function registro(req: Request, res: Response) {
  const usuario = await authService.registrar(req.body);
  res.status(201).json({ ok: true, usuario });
}

export async function login(req: Request, res: Response) {
  const { token, usuario } = await authService.login(req.body);
  res.json({ ok: true, token, usuario });
}

export async function loginAdmin(req: Request, res: Response) {
  const { token, usuario } = await authService.loginAdmin(req.body);
  res.json({ ok: true, token, usuario });
}

export async function codigo(req: Request, res: Response) {
  const datos = await authService.enviarCodigo(req.body.telefono);
  res.status(201).json({
    ok: true,
    mensaje: 'Te enviamos un código por SMS (modo prueba: no se envía un SMS real)',
    ...datos,
  });
}

export async function google(req: Request, res: Response) {
  const { token, usuario, nuevo } = await authService.loginGoogle(req.body);
  res.status(nuevo ? 201 : 200).json({ ok: true, token, usuario, nuevo });
}
