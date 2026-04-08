import type { Request, Response } from 'express';
import * as companyService from '../services/company.service.js';

export const getProfile = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const profile = await companyService.getFullProfile(userId);
    res.json(profile);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const upsertCertification = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const cert = await companyService.upsertCertification(userId, req.body);
    res.json(cert);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteCertification = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    await companyService.deleteCertification(Number(id), userId);
    res.json({ message: 'Certification deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const updateExperience = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const exp = await companyService.updateExperience(userId, req.body);
    res.json(exp);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const upsertPersonnel = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    const person = await companyService.upsertPersonnel(userId, req.body);
    res.json(person);
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};

export const deletePersonnel = async (req: Request, res: Response) => {
  try {
    const userId = (req as any).user?.id;
    const { id } = req.params;
    if (!userId) return res.status(401).json({ message: 'Unauthorized' });

    await companyService.deletePersonnel(Number(id), userId);
    res.json({ message: 'Personnel deleted' });
  } catch (error: any) {
    res.status(500).json({ message: error.message });
  }
};
