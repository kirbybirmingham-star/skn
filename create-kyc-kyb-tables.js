import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('📝 Checking KYC/KYB tables...\n');
  
  try {
    console.log('[1/2] Checking customer_kyc_verifications...');
    const { data: check1, error: err1 } = await supabase
      .from('customer_kyc_verifications')
      .select('*', { count: 'exact' })
      .limit(1);
    
    if (err1 && err1.message.includes('not found')) {
      console.log('  ❌ Table does NOT exist');
    } else if (err1) {
      console.log('  ⚠️  Error checking:', err1.message);
    } else {
      console.log('  ✅ Table EXISTS');
    }

    console.log('[2/2] Checking vendor_kyb_verifications...');
    const { data: check2, error: err2 } = await supabase
      .from('vendor_kyb_verifications')
      .select('*', { count: 'exact' })
      .limit(1);
    
    if (err2 && err2.message.includes('not found')) {
      console.log('  ❌ Table does NOT exist');
    } else if (err2) {
      console.log('  ⚠️  Error checking:', err2.message);
    } else {
      console.log('  ✅ Table EXISTS');
    }

    console.log('\n📋 To create missing tables, use Supabase SQL Editor:');
    console.log('1. Open: https://app.supabase.com');
    console.log('2. Select your project');
    console.log('3. SQL Editor → New Query');
    console.log('4. Copy-paste CART_TRACKING_SETUP.sql');
    console.log('5. Click "Run"');

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
})();
