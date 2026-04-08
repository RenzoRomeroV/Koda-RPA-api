import { supabase } from './src/infrastructure/supabase.js';

async function checkSchema() {
  const { data, error } = await supabase
    .from('company_experience')
    .select('*')
    .limit(1);
  
  if (error) {
    console.error('Error fetching:', error);
    return;
  }
  
  console.log('Sample record:', data[0]);
}

checkSchema();
