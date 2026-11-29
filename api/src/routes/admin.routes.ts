import { Router } from 'express';
import {
  deleteEvento,
  getEventos,
  getResumen,
  getUsuarios,
  patchEvento,
  patchUsuario,
} from '../controllers/admin.controller';
import { authenticate, requireRol } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { estadoEventoSchema, estadoUsuarioSchema } from '../validators/admin.validator';

const router = Router();

router.use(authenticate, requireRol('ADMIN'));
router.get('/summary', getResumen);
router.get('/users', getUsuarios);
router.patch('/users/:id', validate(estadoUsuarioSchema), patchUsuario);
router.get('/events', getEventos);
router.patch('/events/:id', validate(estadoEventoSchema), patchEvento);
router.delete('/events/:id', deleteEvento);

export default router;
