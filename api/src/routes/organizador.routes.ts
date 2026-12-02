import express, { Router } from 'express';
import {
  deleteEvento,
  deleteRuta,
  getMiEvento,
  getMiRuta,
  getMisEventos,
  getMisRutas,
  getSugerenciasRuta,
  postEvento,
  postFoto,
  postRuta,
  putEvento,
  putRuta,
} from '../controllers/organizador.controller';
import { authenticate, requireRol } from '../middlewares/auth.middleware';
import { limiteFotos } from '../middlewares/limite.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  eventoOrganizadorSchema,
  rutaOrganizadorSchema,
} from '../validators/organizador.validator';

const router = Router();

router.use(authenticate, requireRol('ORGANIZADOR'));
router.get('/events', getMisEventos);
router.get('/events/:id', getMiEvento);
router.post('/events', validate(eventoOrganizadorSchema), postEvento);
router.put('/events/:id', validate(eventoOrganizadorSchema), putEvento);
router.delete('/events/:id', deleteEvento);
router.get('/routes', getMisRutas);
// Antes de /routes/:id para que "suggestions" no se tome como un id
router.get('/routes/suggestions', getSugerenciasRuta);
router.get('/routes/:id', getMiRuta);
router.post('/routes', validate(rutaOrganizadorSchema), postRuta);
router.put('/routes/:id', validate(rutaOrganizadorSchema), putRuta);
router.delete('/routes/:id', deleteRuta);
// La foto llega tal cual en el cuerpo (Content-Type image/jpeg, image/png o image/webp)
router.post(
  '/photos',
  limiteFotos,
  express.raw({ type: ['image/jpeg', 'image/png', 'image/webp'], limit: '5mb' }),
  postFoto,
);

export default router;
