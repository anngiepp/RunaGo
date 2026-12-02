import { Router } from 'express';
import { codigo, google, login, loginAdmin, registro } from '../controllers/auth.controller';
import { limiteCodigo, limiteLoginAdmin } from '../middlewares/limite.middleware';
import { validate } from '../middlewares/validate.middleware';
import {
  codigoSchema,
  googleSchema,
  loginAdminSchema,
  loginSchema,
  registroSchema,
} from '../validators/auth.validator';

const router = Router();

router.post('/registro', validate(registroSchema), registro);
router.post('/login', validate(loginSchema), login);
router.post('/admin/login', limiteLoginAdmin, validate(loginAdminSchema), loginAdmin);
router.post('/codigo', limiteCodigo, validate(codigoSchema), codigo);
router.post('/google', validate(googleSchema), google);

export default router;
