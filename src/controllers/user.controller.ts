import type { Request, Response } from 'express';
import { UserService } from '../services/user.service.js';

export class UserController {
  /**
   * @openapi
   * /api/users/me:
   *   get:
   *     tags: [User]
   *     summary: Get current user profile
   *     security:
   *       - bearerAuth: []
   *     responses:
   *       200:
   *         description: User profile data
   *       500:
   *         description: Server error
   */
  static async getProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const user = await UserService.getById(userId);
      res.json(user);
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  /**
   * @openapi
   * /api/users/me:
   *   patch:
   *     tags: [User]
   *     summary: Update current user profile
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               name:
   *                 type: string
   *               email:
   *                 type: string
   *               company:
   *                 type: string
   *               ruc:
   *                 type: string
   *     responses:
   *       200:
   *         description: Profile updated
   *       500:
   *         description: Server error
   */
  static async updateProfile(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const updatedUser = await UserService.update(userId, req.body);
      res.json({ message: 'Profile updated successfully', user: updatedUser });
    } catch (error: any) {
      res.status(500).json({ message: error.message });
    }
  }

  /**
   * @openapi
   * /api/users/change-password:
   *   post:
   *     tags: [User]
   *     summary: Change user password
   *     security:
   *       - bearerAuth: []
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - currentPassword
   *               - newPassword
   *             properties:
   *               currentPassword:
   *                 type: string
   *               newPassword:
   *                 type: string
   *     responses:
   *       200:
   *         description: Password changed
   *       400:
   *         description: Invalid current password
   *       500:
   *         description: Server error
   */
  static async changePassword(req: Request, res: Response) {
    try {
      const userId = (req as any).user.id;
      const { currentPassword, newPassword } = req.body;
      await UserService.changePassword(userId, currentPassword, newPassword);
      res.json({ message: 'Password changed successfully' });
    } catch (error: any) {
      res.status(400).json({ message: error.message });
    }
  }
}
