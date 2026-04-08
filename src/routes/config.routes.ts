import { Router } from 'express';
import * as configController from '../controllers/config.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/', authenticateToken, configController.getConfig);
router.post('/', authenticateToken, configController.updateConfig);

export default router;
