import { supabase } from './src/infrastructure/supabase.js'; 

async function f() { 
  const { data, error } = await supabase.from('opportunities').select('user_id').limit(1); 
  if (error) {
    console.error('Error:', error);
    return;
  }
  console.log('USER_ID_FOUND:', data && data[0] ? data[0].user_id : 'Not found'); 
} f();
