import { supabase } from '../infrastructure/supabase.js';

export const getFullProfile = async (userId: number) => {
  // 1. Obtener certificaciones de la empresa
  const { data: certifications } = await supabase
    .from('company_certifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  // 2. Obtener personal y sus certificaciones
  const { data: personnelData, error: pError } = await supabase
    .from('company_personnel')
    .select('*, personnel_certifications(*)')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (pError) throw pError;

  // 3. Sincronizar Experiencia por Keyword
  // A. Obtener keywords configuradas en el bot
  const { data: config } = await supabase
    .from('search_configs')
    .select('keywords')
    .eq('user_id', userId)
    .single();
  
  const botKeywords = config?.keywords || [];

  // B. Obtener experiencia ya registrada
  const { data: experienceRecords } = await supabase
    .from('company_experience')
    .select('*')
    .eq('user_id', userId);

  // C. Mezclar: Solo mostrar los que tengan registro real en la base de datos
  const experience = (experienceRecords || []).map(record => ({
    ...record,
    is_from_bot: botKeywords.includes(record.keyword)
  }));

  return {
    certifications: certifications || [],
    experience: experience || [],
    personnel: personnelData || []
  };
};

// --- CERTIFICACIONES ---
export const upsertCertification = async (userId: number, certData: any) => {
  const { id, ...cleanData } = certData;
  const payload = { ...cleanData, user_id: userId, updated_at: new Date() };
  
  if (id) {
    const { data, error } = await supabase
      .from('company_certifications')
      .update(payload)
      .eq('id', id)
      .eq('user_id', userId)
      .select();
    if (error) {
      console.error('SUPABASE ERROR (upsertCertification):', error);
      throw error;
    }
    return data[0];
  } else {
    const { data, error } = await supabase
      .from('company_certifications')
      .insert([payload])
      .select();
    if (error) {
      console.error('SUPABASE ERROR (insertCertification):', error);
      throw error;
    }
    return data[0];
  }
};

export const deleteCertification = async (id: number, userId: number) => {
  const { error } = await supabase
    .from('company_certifications')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) {
    console.error('SUPABASE ERROR (deleteCertification):', error);
    throw error;
  }
  return { success: true };
};

// --- EXPERIENCIA ---
export const updateExperience = async (userId: number, exData: { keyword: string, amount: number, currency: string, oldKeyword?: string }) => {
  console.log(`[API] Upserting experience for User ${userId}:`, exData.keyword);
  
  const { oldKeyword, ...newData } = exData;

  if (oldKeyword && oldKeyword !== newData.keyword) {
    // Renombrado: Eliminar el registro antiguo antes de insertar el nuevo
    console.log(`[API] Renaming experience: ${oldKeyword} -> ${newData.keyword}`);
    await supabase
      .from('company_experience')
      .delete()
      .eq('user_id', userId)
      .eq('keyword', oldKeyword);
  }

  const { data, error } = await supabase
    .from('company_experience')
    .upsert([{ ...newData, user_id: userId, updated_at: new Date() }], { 
      onConflict: 'user_id,keyword' 
    })
    .select();
    
  if (error) {
    console.error('SUPABASE ERROR (updateExperience):', error);
    throw error;
  }
  return data[0];
};

// --- PERSONAL ---
export const upsertPersonnel = async (userId: number, personData: { 
  id?: number, 
  dni?: string, 
  name: string, 
  position?: string, 
  years_experience?: number, 
  certs?: { name: string, type: string, start_date?: string, end_date?: string, hours?: number }[] 
}) => {
  const { id, certs, ...cleanPerson } = personData;
  
  let personId = id;

  if (id) {
    // 1. Actualizar persona existente
    const { data: person, error: pError } = await supabase
      .from('company_personnel')
      .update({ 
        dni: cleanPerson.dni, 
        name: cleanPerson.name, 
        position: cleanPerson.position,
        years_experience: cleanPerson.years_experience || 0,
        updated_at: new Date()
      })
      .eq('id', id)
      .eq('user_id', userId)
      .select()
      .single();

    if (pError) {
      console.error('SUPABASE ERROR (upsertPersonnel - update):', pError);
      throw pError;
    }
    
    // 2. Limpiar certificaciones antiguas para insertar las nuevas (refresco total)
    await supabase.from('personnel_certifications').delete().eq('personnel_id', id);
  } else {
    // 1. Insertar nueva persona
    const { data: person, error: pError } = await supabase
      .from('company_personnel')
      .insert([{ 
        user_id: userId, 
        dni: cleanPerson.dni, 
        name: cleanPerson.name, 
        position: cleanPerson.position,
        years_experience: cleanPerson.years_experience || 0
      }])
      .select()
      .single();

    if (pError) {
      console.error('SUPABASE ERROR (upsertPersonnel - insert):', pError);
      throw pError;
    }
    personId = person.id;
  }

  // 2. Insertar las certificaciones (nuevas o actualizadas)
  if (certs && certs.length > 0) {
    const certRows = certs.map(c => {
      let name = c.name;
      let type = c.type || 'certificado';
      let sd = c.start_date || null;
      let ed = c.end_date || null;
      let h = c.hours || null;

      // Limpieza defensiva: Si el nombre es un objeto JSON, extraer sus campos
      if (typeof name === 'string' && name.startsWith('{')) {
        try {
          const p = JSON.parse(name);
          name = p.name || name;
          type = p.type || type;
          sd = p.start_date || sd;
          ed = p.end_date || ed;
          h = p.hours || h;
        } catch (e) {
          console.error('Error parseando JSON heredado en backend:', e);
        }
      }

      return { 
        personnel_id: personId, 
        name: String(name),
        type: type,
        start_date: sd,
        end_date: ed,
        hours: h
      };
    });
    const { error: cError } = await supabase.from('personnel_certifications').insert(certRows);
    if (cError) throw cError;
  }


  return { id: personId, ...cleanPerson, personnel_certifications: certs || [] };
};


export const deletePersonnel = async (id: number, userId: number) => {
  const { error } = await supabase
    .from('company_personnel')
    .delete()
    .eq('id', id)
    .eq('user_id', userId);
  if (error) throw error;
  return { success: true };
};
