import express, { Router } from 'express';
import {
  deleteEvento,
  getMiEvento,
  getMisEventos,
  postFoto,
  postEvento,
  putEvento,
} from '../controllers/organizador.controller';
import { authenticate, requireRol } from '../middlewares/auth.middleware';
import { limiteFotos } from '../middlewares/limite.middleware';
import { validate } from '../middlewares/validate.middleware';
import { eventoOrganizadorSchema } from '../validators/organizador.validator';

const router = Router();

router.use(authenticate, requireRol('ORGANIZADOR'));
router.get('/events', getMisEventos);
router.get('/events/:id', getMiEvento);
router.post('/events', validate(eventoOrganizadorSchema), postEvento);
router.put('/events/:id', validate(eventoOrganizadorSchema), putEvento);
router.delete('/events/:id', deleteEvento);
// La foto llega tal cual en el cuerpo (Content-Type image/jpeg, image/png o image/webp)
router.post(
  '/photos',
  limiteFotos,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  postFoto,
);

export default router;
