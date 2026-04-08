import { supabase } from '../infrastructure/supabase.js';
import { compareCompliance } from './comparison.service.js';

export class OpportunityService {
  static async getOpportunities(userId: string, filters: { sourcePage?: string, status?: string, date?: string, search?: string }) {
    // 1. Iniciar query a la tabla 'opportunities'
    let query = supabase
      .from('opportunities')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    // 2. Aplicar filtros SQL nativos (Mucho más rápido que en memoria)
    if (filters.sourcePage) {
      query = query.eq('fuente', filters.sourcePage);
    }
    
    if (filters.status) {
      query = query.eq('estado_tracking', filters.status);
    }

    if (filters.date) {
      // Filtrar por fecha de creación considerando el offset de zona horaria (-05:00 para Perú)
      // Esto asegura que búsquedas hechas en la noche (que ya son el día siguiente en UTC)
      // sigan apareciendo en el día local correcto.
      query = query.gte('created_at', `${filters.date}T00:00:00-05:00`)
                   .lte('created_at', `${filters.date}T23:59:59-05:00`);
    }

    if (filters.search) {
      const searchTerm = `%${filters.search}%`;
      query = query.or(`entidad.ilike.${searchTerm},descripcion.ilike.${searchTerm},codigo.ilike.${searchTerm}`);
    }

    const { data, error } = await query;

    if (error) throw error;
    if (!data) return [];

    // 3. Normalizar para el Frontend (Mapear nombres de campos y combinar metadata)
    return data.map(item => {
      return {
        ...item.metadata,     // Incluimos todos los campos originales del bot
        id: item.id,          // Usamos el ID real de la base de datos
        codigo: item.codigo,
        entidad: item.entidad,
        descripcion: item.descripcion,
        fecha_publicacion: item.fecha_publicacion,
        link_detalle: item.link_detalle,
        link_descarga: item.link_descarga,
        sourcePage: item.fuente,
        status: this.mapStatusIdToName(item.estado_tracking),
        aiSummary: item.resumen_ia, 
        complianceReport: item.requisitos_ia,
        db_created_at: item.created_at
      };
    });
  }

  // Helper para convertir el ID de estado en el nombre que espera el Frontend
  private static mapStatusIdToName(id: number): string {
    const map: Record<number, string> = {
      1: 'Identificada',
      2: 'Revisar',
      3: 'Postular',
      4: 'Ganado',
      5: 'Perdido'
    };
    return map[id] || 'Identificada';
  }

  // Helper inverso para guardar el ID cuando el Frontend manda el nombre
  private static mapStatusNameToId(name: string): number {
    const map: Record<string, number> = {
      'Identificada': 1,
      'Revisar': 2,
      'Postular': 3,
      'Ganado': 4,
      'Perdido': 5
    };
    return map[name] || 1;
  }

  static async updateStatus(id: number, codigo: string, status: string) {
    const statusId = this.mapStatusNameToId(status);

    const { error } = await supabase
      .from('opportunities')
      .update({ 
        estado_tracking: statusId,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) throw new Error(`Error actualizando estado: ${error.message}`);

    return { success: true, status };
  }

  static async uploadPdf(id: number, codigo: string, fileBuffer: Buffer, fileName: string) {
    // 1. Subir a Supabase Storage
    const uniqueFileName = `${Date.now()}-${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from('manual-uploads')
      .upload(`pdfs/${uniqueFileName}`, fileBuffer, {
        contentType: 'application/pdf',
      });

    if (uploadError) throw new Error(`Error subiendo archivo al storage: ${uploadError.message}`);

    const { data: publicUrlData } = supabase.storage
      .from('manual-uploads')
      .getPublicUrl(`pdfs/${uniqueFileName}`);

    const pdfUrl = publicUrlData.publicUrl;

    // 2. Actualizar la columna 'link_descarga' en la tabla 'opportunities'
    const { error: updateError } = await supabase
      .from('opportunities')
      .update({ 
        link_descarga: pdfUrl,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);
      
    if (updateError) throw new Error(`Error actualizando el link en BD: ${updateError.message}`);

    return { success: true, url: pdfUrl };
  }

  static async saveSummary(id: number, codigo: string, summary: string, userId: number, requirements: any = null) {
    // 1. Obtener estado actual
    const { data: current } = await supabase
        .from('opportunities')
        .select('estado_tracking')
        .eq('id', id)
        .single();

    const newStatus = (current?.estado_tracking === 1) ? 2 : current?.estado_tracking;

    // 2. Realizar comparación de cumplimiento si hay requisitos
    console.log(`[OpportunityService] Preparando guardado. UserID: ${userId}, HasRequirements: ${!!requirements}`);
    
    let complianceReport = null;
    if (requirements) {
      try {
        console.log('[OpportunityService] Ejecutando comparación de perfil...');
        complianceReport = await compareCompliance(userId, requirements);
        console.log('[OpportunityService] ✅ Comparación finalizada. Score:', complianceReport.score);
      } catch (e) {
        console.error('Error in compliance comparison:', e);
      }
    }

    // 3. Guardar todo
    const { error } = await supabase
      .from('opportunities')
      .update({ 
        resumen_ia: summary,
        requisitos_ia: complianceReport, // Aquí guardamos el reporte final
        estado_tracking: newStatus,
        updated_at: new Date().toISOString()
      })
      .eq('id', id);

    if (error) throw new Error(`Error guardando resumen y reporte: ${error.message}`);

    return { 
      success: true, 
      newStatus: this.mapStatusIdToName(newStatus),
      complianceReport
    };
  }
}
