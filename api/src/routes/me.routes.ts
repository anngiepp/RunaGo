import { Router } from 'express';
import { getMe, patchMe, putIntereses } from '../controllers/me.controller';
import { getMembresia, postMembresia } from '../controllers/membresia.controller';
import { getMisRutas } from '../controllers/ruta.controller';
import { authenticate, requireRol } from '../middlewares/auth.middleware';
import { validate } from '../middlewares/validate.middleware';
import { interesesSchema } from '../validators/intereses.validator';
import { cambiarPlanSchema } from '../validators/membresia.validator';
import { perfilSchema } from '../validators/perfil.validator';

const router = Router();

router.use(authenticate);
router.get('/', getMe);
router.patch('/', validate(perfilSchema), patchMe);
router.get('/routes', getMisRutas);
router.get('/membership', requireRol('EXPLORADOR', 'ORGANIZADOR'), getMembresia);
router.post(
  '/membership',
  requireRol('EXPLORADOR', 'ORGANIZADOR'),
  validate(cambiarPlanSchema),
  postMembresia,
);
router.put('/interests', validate(interesesSchema), putIntereses);
// Nombre anterior, lo usa la app desde el Sprint 1
router.put('/intereses', validate(interesesSchema), putIntereses);

export default router;
