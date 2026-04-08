import { supabase } from '../infrastructure/supabase.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret';



export const registerUser = async (userData: any) => {
  const { firstName, lastName, ruc, company, phoneNumber, email, password } = userData;

  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  const { data, error } = await supabase
    .from('users')
    .insert([{
      name: `${firstName} ${lastName}`,
      phone_number: phoneNumber,
      email,
      ruc,
      company,
      password: hashedPassword,
      estado: true,
      subscription_ends_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      needs_profile_completion: false

    }])
    .select();

  if (error || !data || data.length === 0) {
    throw new Error(error?.message || 'Registration failed: No data returned');
  }

  const user = {

    id: data[0].id,
    phone_number: data[0].phone_number,
    name: data[0].name,
    company: data[0].company,
    ruc: data[0].ruc
  };

  const token = jwt.sign({ id: user.id, phoneNumber: user.phone_number }, JWT_SECRET, { expiresIn: '24h' });
  
  return { message: 'User registered successfully', user, token };
};




export const loginUser = async (phoneNumber: string, password: string) => {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('phone_number', phoneNumber)
    .single();

  if (error || !data) {
    throw new Error('Invalid phone number or password');
  }

  // Check if password matches
  let isMatch = false;

  if (!data.password) {
    // Case C: New column is NULL, allow login if password matches phone (WhatsApp legacy)
    isMatch = password === phoneNumber;
  } else {
    try {
      // Case A: Standard login (hashed password)
      isMatch = await bcrypt.compare(password, data.password);
    } catch (e) {
      // Case B: Plain text match (just in case)
      isMatch = data.password === password;
    }
  }

  if (!isMatch) {
    throw new Error('Invalid phone number or password');
  }


  // Check Subscription/Status
  const now = new Date();
  const endsAt = data.subscription_ends_at ? new Date(data.subscription_ends_at) : null;
  const isExpired = (endsAt && now > endsAt) || data.estado === false;

  if (isExpired && !data.needs_profile_completion) {
    // If profile is NOT incomplete but they are expired, we let them login but mark as expired
    // The frontend will handle the "Subscription Expired" view
  }

  const user = {
    id: data.id,
    phone_number: data.phone_number,
    name: data.name,
    company: data.company,
    ruc: data.ruc
  };

  const token = jwt.sign({ id: user.id, phoneNumber: user.phone_number }, JWT_SECRET, { expiresIn: '24h' });

  return { 
    message: 'Login successful', 
    user,
    token,
    requiresUpdate: data.needs_profile_completion,
    isExpired: isExpired
  };
};

export const recoverPassword = async (email: string) => {
  // Logic for password recovery (e.g., sending email via Supabase or custom service)
  const { data, error } = await supabase.auth.resetPasswordForEmail(email);
  if (error) throw error;
  return { message: 'Recovery email sent' };
};

export const completeProfile = async (phoneNumber: string, email: string, password: string) => {
  const saltRounds = 10;
  const hashedPassword = await bcrypt.hash(password, saltRounds);

  const { data, error } = await supabase
    .from('users')
    .update({ 
      email, 
      password: hashedPassword, 
      needs_profile_completion: false 
    })
    .eq('phone_number', phoneNumber)
    .select();

  if (error || !data || data.length === 0) {
    throw new Error(error?.message || 'Profile completion failed: No data returned');
  }

  const user = {

    id: data[0].id,
    phone_number: data[0].phone_number,
    name: data[0].name,
    company: data[0].company,
    ruc: data[0].ruc
  };

  const token = jwt.sign({ id: user.id, phoneNumber: user.phone_number }, JWT_SECRET, { expiresIn: '24h' });
  
  return { message: 'Profile completed successfully', user, token };
};



