import { supabase } from '../infrastructure/supabase.js';
import * as companyService from './company.service.js';

export interface ComparisonResult {
  overall_compliance: boolean;
  score: number;
  details: {
    certifications: { name: string, status: 'pass' | 'fail', user_has: boolean, message?: string }[];
    experience: { keyword: string, required: number, user_has: number, status: 'pass' | 'fail', message?: string }[];
    personnel: { position: string, required_cert: string, status: 'pass' | 'fail' | 'warning', message?: string }[];
  };
}

const EXCHANGE_RATE = 3.78; // PEN per USD

const convertToPEN = (amount: number, currency: string = 'PEN'): number => {
  const curr = currency?.toUpperCase() || 'PEN';
  if (curr === 'PEN') return amount;
  if (curr === 'USD') return amount * EXCHANGE_RATE;
  if (curr === 'EUR') return amount * 4.10; // Approx
  return amount;
};

export const compareCompliance = async (userId: number, extractedRequirements: any): Promise<ComparisonResult> => {
  const profile = await companyService.getFullProfile(userId);
  
  const result: ComparisonResult = {
    overall_compliance: true,
    score: 0,
    details: {
      certifications: [],
      experience: [],
      personnel: []
    }
  };

  // 1. Compare Certifications
  if (extractedRequirements.certificacions_empresa) {
    for (const reqCert of extractedRequirements.certificacions_empresa) {
      const hasIt = profile.certifications.some(c => 
        c.name.toLowerCase().includes(reqCert.toLowerCase()) || 
        reqCert.toLowerCase().includes(c.name.toLowerCase())
      );
      
      result.details.certifications.push({
        name: reqCert,
        status: hasIt ? 'pass' : 'fail',
        user_has: hasIt,
        message: hasIt 
          ? `✅ Cumples con la certificación solicitada.`
          : `⚠️ No se encontró la certificación '${reqCert}' en el perfil de la empresa.`
      });
      if (!hasIt) result.overall_compliance = false;
    }
  }

  // 2. Compare Experience
  if (extractedRequirements.experiencia_necesaria) {
    for (const reqExp of extractedRequirements.experiencia_necesaria) {
      const userExp = profile.experience.find((e: any) => 
        e.keyword.toLowerCase().includes(reqExp.rubro.toLowerCase()) || 
        reqExp.rubro.toLowerCase().includes(e.keyword.toLowerCase())
      );
      
      const userAmount = userExp ? userExp.amount : 0;
      const normUserAmount = convertToPEN(userAmount, userExp?.currency);
      const pass = normUserAmount >= reqExp.monto_minimo;

      result.details.experience.push({
        keyword: reqExp.rubro,
        required: reqExp.monto_minimo,
        user_has: normUserAmount,
        status: pass ? 'pass' : 'fail',
        message: pass
          ? `✅ Tienes S/ ${normUserAmount.toLocaleString()} de experiencia. Superas el mínimo de S/ ${reqExp.monto_minimo.toLocaleString()}.`
          : `❌ No cuentas con la experiencia suficiente en '${reqExp.rubro}'. Requerido: S/ ${reqExp.monto_minimo.toLocaleString()} | Tienes: S/ ${normUserAmount.toLocaleString()}.`
      });
      if (!pass) result.overall_compliance = false;
    }
  }

  // 3. Compare Personnel (Seniority + Certs)
  if (extractedRequirements.personal_clave) {
    for (const reqPers of extractedRequirements.personal_clave) {
      const bestMatch = profile.personnel.find(p => 
        p.position.toLowerCase().includes(reqPers.cargo.toLowerCase()) ||
        reqPers.cargo.toLowerCase().includes(p.position.toLowerCase())
      );

      const hasCert = bestMatch?.personnel_certifications?.some((c: any) => 
        c.name.toLowerCase().includes(reqPers.certificacion.toLowerCase())
      );

      const hasSeniority = (bestMatch?.years_experience || 0) >= (reqPers.anos_experiencia || 0);
      
      let status: 'pass' | 'fail' | 'warning' = 'fail';
      if (bestMatch && (hasCert || !reqPers.certificacion) && hasSeniority) {
        status = 'pass';
      } else if (bestMatch) {
        status = 'warning';
      }

      let message = "";
      if (status === 'pass') {
        message = `✅ Especialista '${reqPers.cargo}' apto para el proceso.`;
      } else if (status === 'warning') {
        message = `⚠️ El personal cuenta con la posición pero no cumple con ${reqPers.certificacion ? 'la certificación o ' : ''}los años mínimos (${reqPers.anos_experiencia}).`;
      } else {
        message = `❌ No se encontró personal calificado para el cargo de '${reqPers.cargo}'.`;
      }

      result.details.personnel.push({
        position: reqPers.cargo,
        required_cert: reqPers.certificacion,
        required_years: reqPers.anos_experiencia || 0,
        user_has_years: bestMatch?.years_experience || 0,
        status: status,
        message: message
      } as any);

      if (status === 'fail') result.overall_compliance = false;
    }
  }

  // Calculate score (0-100)
  const totalChecks = result.details.certifications.length + result.details.experience.length;
  const passedChecks = [...result.details.certifications, ...result.details.experience].filter(d => d.status === 'pass').length;
  result.score = totalChecks > 0 ? Math.round((passedChecks / totalChecks) * 100) : 100;

  return result;
};
