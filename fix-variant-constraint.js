import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function makeVariantNullable() {
  console.log('\n=== MAKING VARIANT_ID NULLABLE ===\n');

  try {
    console.log('📍 Attempting to modify column constraint...\n');
    
    // Try using service role to execute SQL directly
    const { error } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE order_items 
        DROP CONSTRAINT order_items_variant_id_fkey;
        
        ALTER TABLE order_items 
        ALTER COLUMN variant_id DROP NOT NULL;
      `
    }).catch(() => ({ error: { message: 'RPC not available' } }));

    if (error && error.message !== 'RPC not available') {
      console.error('❌ Error:', error.message);
    } else if (error && error.message === 'RPC not available') {
      console.log('⚠️  Cannot modify via API. You need to run SQL directly in Supabase.\n');
      console.log('📝 STEPS TO FIX:\n');
      console.log('1. Go to: https://app.supabase.com/project/_/sql');
      console.log('2. Create a new query and paste this SQL:\n');
      console.log('```sql');
      console.log('-- Drop the foreign key constraint');
      console.log('ALTER TABLE order_items');
      console.log('DROP CONSTRAINT IF EXISTS order_items_variant_id_fkey CASCADE;');
      console.log('');
      console.log('-- Make variant_id nullable');
      console.log('ALTER TABLE order_items');
      console.log('ALTER COLUMN variant_id DROP NOT NULL;');
      console.log('```\n');
      console.log('3. Click "Run"');
      console.log('4. Then run: node repopulate-order-items.js\n');
      return;
    }

    console.log('✅ Column modified successfully!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  process.exit(0);
}

makeVariantNullable();
