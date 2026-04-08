import type { Request, Response } from 'express';
import * as configService from '../services/config.service.js';

/**
 * @openapi
 * /api/config:
 *   get:
 *     tags: [Config]
 *     summary: Get user search configuration
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Search configuration data
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
export const getConfig = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const config = await configService.getSearchConfig(userId);
    res.json(config || {});
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

/**
 * @openapi
 * /api/config:
 *   post:
 *     tags: [Config]
 *     summary: Update user search configuration
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *     responses:
 *       200:
 *         description: Configuration updated
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
export const updateConfig = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const config = await configService.upsertSearchConfig(userId, req.body);
    res.json(config);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
