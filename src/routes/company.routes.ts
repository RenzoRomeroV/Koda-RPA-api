import { Router } from 'express';
import * as companyController from '../controllers/company.controller.js';
import { authenticateToken } from '../middleware/auth.middleware.js';

const router = Router();

router.get('/profile', authenticateToken, companyController.getProfile);
router.post('/certification', authenticateToken, companyController.upsertCertification);
router.delete('/certification/:id', authenticateToken, companyController.deleteCertification);
router.post('/experience', authenticateToken, companyController.updateExperience);
router.post('/personnel', authenticateToken, companyController.upsertPersonnel);
router.delete('/personnel/:id', authenticateToken, companyController.deletePersonnel);

export default router;
