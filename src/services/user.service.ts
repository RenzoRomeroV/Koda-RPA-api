import { supabase } from '../infrastructure/supabase.js';
import bcrypt from 'bcrypt';

export class UserService {
  static async getById(id: string) {
    const { data, error } = await supabase
      .from('users')
      .select('id, name, phone_number, email, ruc, company, created_at')
      .eq('id', id)
      .single();

    if (error) throw error;
    return data;
  }

  static async update(id: string, updateData: any) {
    const { name, email, ruc, company } = updateData;
    const { data, error } = await supabase
      .from('users')
      .update({ name, email, ruc, company })
      .eq('id', id)
      .select('id, name, phone_number, email, ruc, company')
      .single();

    if (error) throw error;
    return data;
  }

  static async changePassword(id: string, currentPassword: string, newPassword: string) {
    // 1. Get user with password
    const { data: user, error } = await supabase
      .from('users')
      .select('password')
      .eq('id', id)
      .single();

    if (error || !user) throw new Error('User not found');

    // 2. Verify current password
    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) throw new Error('Current password is incorrect');

    // 3. Hash new password and update
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(newPassword, saltRounds);
    
    const { error: updateError } = await supabase
      .from('users')
      .update({ password: hashedPassword })
      .eq('id', id);

    if (updateError) throw updateError;
  }
}
