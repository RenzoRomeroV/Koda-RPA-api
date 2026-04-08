import { Router } from 'express';
import { AIController } from '../controllers/ai.controller.js';

const router = Router();

// Endpoint para resumir un PDF mediante IA
router.post('/summarize', AIController.summarize);

export default router;
