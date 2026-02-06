import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function checkSchema() {
  console.log('\n=== CHECKING PRODUCT_VARIANTS SCHEMA ===\n');

  try {
    // Try to get a variant to see its structure
    const { data, error } = await supabase
      .from('product_variants')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Error:', error.message);
    } else if (data && data.length > 0) {
      console.log('✅ Sample product_variant:');
      console.log(JSON.stringify(data[0], null, 2));
      console.log('\n📋 Available columns:');
      Object.keys(data[0]).forEach(key => {
        console.log(`   - ${key}: ${typeof data[0][key]}`);
      });
    } else {
      console.log('⚠️  No variants in table yet');
      console.log('Trying to insert a test variant to see required columns...');
      
      const testId = crypto.randomUUID();
      const { error: insertError } = await supabase
        .from('product_variants')
        .insert({
          id: testId,
          product_id: '2576c8a0-b5e1-4b22-9461-114a0ce5069b',
          sku: 'TEST-001'
        });

      if (insertError) {
        console.log('❌ Insert error (shows required columns):');
        console.log(insertError.message);
      } else {
        console.log('✅ Insert successful with minimal columns (id, product_id, sku)');
        // Clean up
        await supabase
          .from('product_variants')
          .delete()
          .eq('id', testId);
      }
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

checkSchema();
