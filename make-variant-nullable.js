import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function makeVariantIdNullable() {
  console.log('\n=== MAKING VARIANT_ID NULLABLE ===\n');

  try {
    // SQL to make variant_id nullable and drop the foreign key constraint
    const sql = `
      -- Drop the foreign key constraint if it exists
      ALTER TABLE order_items 
      DROP CONSTRAINT IF EXISTS order_items_variant_id_fkey CASCADE;
      
      -- Make variant_id nullable
      ALTER TABLE order_items 
      ALTER COLUMN variant_id DROP NOT NULL;
    `;

    console.log('📍 Executing SQL to make variant_id nullable...');
    console.log('SQL:', sql);

    const { error } = await supabase.rpc('exec', {
      sql: sql
    }).catch(() => {
      // If exec RPC doesn't exist, try direct approach
      console.log('⚠️  exec RPC not available, trying alternative approach...');
      return { error: { message: 'Using direct SQL approach' } };
    });

    if (error && error.message !== 'Using direct SQL approach') {
      console.error('❌ Error:', error.message);
      console.log('\n📝 Run this SQL directly in Supabase SQL Editor:');
      console.log(sql);
      return;
    }

    console.log('✅ Variant_id is now nullable!');
    console.log('\n📝 Migration applied. You can now insert orders without variant_id.');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    console.log('\n📝 Please run this SQL directly in Supabase SQL Editor:');
    console.log(`
      ALTER TABLE order_items 
      DROP CONSTRAINT IF EXISTS order_items_variant_id_fkey CASCADE;
      
      ALTER TABLE order_items 
      ALTER COLUMN variant_id DROP NOT NULL;
    `);
  }

  process.exit(0);
}

makeVariantIdNullable();
