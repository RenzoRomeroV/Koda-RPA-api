import { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/history', authenticateToken, paymentController.getHistory);

export default router;
