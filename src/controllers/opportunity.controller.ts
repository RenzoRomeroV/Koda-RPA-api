import type { Request, Response } from 'express';
import { OpportunityService } from '../services/opportunity.service.js';

export class OpportunityController {
  /**
   * @openapi
   * /api/opportunities:
   *   get:
   *     tags: [Opportunities]
   *     summary: Get all opportunities for the logged user
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: query
   *         name: sourcePage
   *         schema:
   *           type: string
   *         description: Filter by source (e.g. "1" or "11")
   *       - in: query
   *         name: status
   *         schema:
   *           type: string
   *         description: Filter by tracking status
   *     responses:
   *       200:
   *         description: List of opportunities
   *       500:
   *         description: Server error
   */
  static async getAll(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { sourcePage, status, date, search } = req.query;

      const opportunities = await OpportunityService.getOpportunities(userId, {
        sourcePage: sourcePage as string,
        status: status as string,
        date: date as string,
        search: search as string
      });

      res.json(opportunities);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  /**
   * @openapi
   * /api/opportunities/status:
   *   patch:
   *     tags: [Opportunities]
   *     summary: Update opportunity tracking status
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               id:
   *                 type: integer
   *               status:
   *                 type: string
   *     responses:
   *       200:
   *         description: Status updated
   *       500:
   *         description: Server error
   */
  static async updateStatus(req: Request, res: Response) {
    try {
      const { id, status } = req.body;

      if (!id || !status) {
        return res.status(400).json({ message: 'Missing id or status' });
      }

      const result = await OpportunityService.updateStatus(
        id,
        '', // Codigo ya no es necesario con el ID único
        status
      );
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  /**
   * @openapi
   * /api/opportunities/{id}/summary:
   *   get:
   *     tags: [Opportunities]
   *     summary: Get AI summary for an opportunity
   *     security:
   *       - bearerAuth: []
   *     parameters:
   *       - in: path
   *         name: id
   *         required: true
   *         schema:
   *           type: string
   *     responses:
   *       200:
   *         description: Opportunity summary
   *       500:
   *         description: Server error
   */
  static async getSummary(req: Request, res: Response) {
    try {
      const { id } = req.params;
      // Este endpoint podría luego llamar a un servicio que genere el resumen si no existe
      // Pero por ahora lo manejamos desde saveSummary que es como funciona tu sistema actual
      res.json({ 
        message: "Endpoint listo para integración con IA"
      });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  /**
   * @openapi
   * /api/opportunities/upload-pdf:
   *   post:
   *     tags: [Opportunities]
   *     summary: Upload local PDF to replace non-PDF file.
   */
  static async uploadPdf(req: Request, res: Response) {
    try {
      const { id } = req.body;
      const file = req.file;

      if (!file) return res.status(400).json({ message: 'No file uploaded' });
      if (!id) return res.status(400).json({ message: 'Missing id' });

      const result = await OpportunityService.uploadPdf(
         parseInt(id, 10), 
         '', 
         file.buffer, 
         file.originalname
      );

      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  static async saveSummary(req: Request, res: Response) {
    try {
      const { id, summary, requirements } = req.body;
      const userId = (req as any).user?.id || 44; // Fallback to 44 if needed for testing, but should come from token

      if (!id || !summary) {
        return res.status(400).json({ message: 'Missing id or summary' });
      }

      console.log(`[OpportunityController] Saving summary for ID: ${id}, User: ${userId}, HasRequirements: ${!!requirements}`);

      const result = await OpportunityService.saveSummary(
        parseInt(id, 10),
        '',
        summary,
        userId,
        requirements
      );
      res.json(result);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }
}
