import { Router } from 'express';
import { UserController } from '../controllers/user.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticateToken);

router.get('/me', UserController.getProfile);
router.patch('/me', UserController.updateProfile);
router.post('/change-password', UserController.changePassword);

export default router;
