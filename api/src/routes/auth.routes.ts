import { Router } from 'express';
import { login, loginAdmin, registro } from '../controllers/auth.controller';
import { limiteLoginAdmin } from '../middlewares/limite.middleware';
import { validate } from '../middlewares/validate.middleware';
import { loginSchema, registroSchema } from '../validators/auth.validator';

const router = Router();

router.post('/registro', validate(registroSchema), registro);
router.post('/login', validate(loginSchema), login);
router.post('/admin/login', limiteLoginAdmin, validate(loginSchema), loginAdmin);

export default router;
