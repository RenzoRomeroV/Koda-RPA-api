import { supabase } from '../infrastructure/supabase.js';

export const getUserPayments = async (userId: number) => {
  const { data, error } = await supabase
    .from('payments')
    .select('*')
    .eq('user_id', userId)
    .order('payment_date', { ascending: false });

  if (error) throw error;
  return data;
};

export const getSubscriptionStatus = async (userId: number) => {
  const { data, error } = await supabase
    .from('users')
    .select('subscription_ends_at, estado')
    .eq('id', userId)
    .single();

  if (error) throw error;
  
  const now = new Date();
  const endsAt = data.subscription_ends_at ? new Date(data.subscription_ends_at) : null;
  const daysLeft = endsAt ? Math.max(0, Math.ceil((endsAt.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))) : 0;

  return {
    endsAt: data.subscription_ends_at,
    daysLeft,
    isActive: data.estado && (endsAt ? now < endsAt : false)
  };
};
