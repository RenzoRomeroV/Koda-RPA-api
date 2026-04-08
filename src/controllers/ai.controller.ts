import type { Request, Response } from 'express';
import { AIService } from '../services/ai.service.js';

export class AIController {
  /**
   * Responds to the summarize request by calling the AI service.
   */
  static async summarize(req: Request, res: Response) {
    try {
      const { url } = req.body;
      
      if (!url) {
        return res.status(400).json({ message: 'URL del documento es obligatoria.' });
      }

      const { summary, requirements } = await AIService.summarizePdf(url);
      
      return res.json({ 
        success: true,
        summary,
        requirements
      });
      
    } catch (error: any) {
      console.error('[AI-Controller] Error:', error.message);
      return res.status(500).json({ 
        success: false,
        message: error.message || 'Error interno del servidor al procesar el resumen.' 
      });
    }
  }
}
