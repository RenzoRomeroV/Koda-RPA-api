import type { Request, Response } from 'express';
import * as paymentService from '../services/payment.service.js';

/**
 * @openapi
 * /api/payments/history:
 *   get:
 *     tags: [Payments]
 *     summary: Get user payment history and subscription status
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Payment history and status
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Server error
 */
export const getHistory = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const history = await paymentService.getUserPayments(userId);
    const status = await paymentService.getSubscriptionStatus(userId);

    res.json({ history, status });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
