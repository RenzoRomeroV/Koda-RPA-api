import { supabase } from '../infrastructure/supabase.js';

export const getSearchConfig = async (userId: number) => {
  const { data, error } = await supabase
    .from('search_configs')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error && error.code !== 'PGRST116') throw error;
  return data;
};

export const upsertSearchConfig = async (userId: number, configData: any) => {
  const { data: existing } = await supabase
    .from('search_configs')
    .select('id')
    .eq('user_id', userId)
    .single();

  if (existing) {
    const { data, error } = await supabase
      .from('search_configs')
      .update({ ...configData, updated_at: new Date() })
      .eq('user_id', userId)
      .select();
    if (error) throw error;
    return data[0];
  } else {
    const { data, error } = await supabase
      .from('search_configs')
      .insert([{ ...configData, user_id: userId }])
      .select();
    if (error) throw error;
    return data[0];
  }
};
