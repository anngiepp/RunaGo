import { Router } from 'express';
import {
  deleteGuardar,
  deletePlan,
  getPopulares,
  getRuta,
  getSugeridas,
  postGuardar,
  postPlan,
} from '../controllers/ruta.controller';
import { authenticate, authOptional } from '../middlewares/auth.middleware';

const router = Router();

// popular y suggested van antes de /:id para que no se tomen como un id
router.get('/popular', authOptional, getPopulares);
router.get('/suggested', authOptional, getSugeridas);
router.get('/:id', authOptional, getRuta);
router.post('/:id/save', authenticate, postGuardar);
router.delete('/:id/save', authenticate, deleteGuardar);
router.post('/:id/plan', authenticate, postPlan);
router.delete('/:id/plan', authenticate, deletePlan);

export default router;
