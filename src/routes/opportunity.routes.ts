import { Router } from 'express';
import { OpportunityController } from '../controllers/opportunity.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';
import { upload } from '../middleware/upload.middleware.js';

const router = Router();

// All opportunity routes require authentication
router.use(authenticateToken);

router.get('/', OpportunityController.getAll);
router.patch('/status', OpportunityController.updateStatus);
router.get('/:id/summary', OpportunityController.getSummary);
router.post('/upload-pdf', upload.single('file'), OpportunityController.uploadPdf);
router.post('/save-summary', OpportunityController.saveSummary);

export default router;
