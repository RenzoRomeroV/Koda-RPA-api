import type { Request, Response } from 'express';
import * as AuthService from '../services/auth.service.js';

export const register = async (req: Request, res: Response) => {
  const { password, confirmPassword } = req.body;

  if (password !== confirmPassword) {
    return res.status(400).json({ message: 'Passwords do not match' });
  }

  try {
    const result = await AuthService.registerUser(req.body);
    res.status(201).json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  let { phoneNumber, password, login_data } = req.body;

  // Si los datos vienen codificados desde el dashboard
  if (login_data) {
    try {
      const decoded = decodeURIComponent(Buffer.from(login_data, 'base64').toString());
      const parsed = JSON.parse(decoded);
      phoneNumber = parsed.phoneNumber;
      password = parsed.password;
    } catch (e) {
      return res.status(400).json({ message: 'Formato de datos de acceso inválido' });
    }
  }

  try {
    const result = await AuthService.loginUser(phoneNumber, password);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(401).json({ message: error.message });
  }
};

export const forgotPassword = async (req: Request, res: Response) => {
  const { email } = req.body;

  try {
    const result = await AuthService.recoverPassword(email);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};

export const completeProfile = async (req: Request, res: Response) => {
  const { phoneNumber, email, password } = req.body;

  try {
    const result = await AuthService.completeProfile(phoneNumber, email, password);
    res.status(200).json(result);
  } catch (error: any) {
    res.status(400).json({ message: error.message });
  }
};
