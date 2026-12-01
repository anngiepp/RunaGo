import { Router } from 'express';
import {
  deleteEvento,
  getMiEvento,
  getMisEventos,
  postEvento,
  putEvento,
} from '../controllers/organizador.controller';
import { authenticate, requireRol } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { eventoOrganizadorSchema } from '../validators/organizador.validator';

const router = Router();

router.use(authenticate, requireRol('ORGANIZADOR'));
router.get('/events', getMisEventos);
router.get('/events/:id', getMiEvento);
router.post('/events', validate(eventoOrganizadorSchema), postEvento);
router.put('/events/:id', validate(eventoOrganizadorSchema), putEvento);
router.delete('/events/:id', deleteEvento);

export default router;
