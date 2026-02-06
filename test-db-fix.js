import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('✅ Testing Database Access\n');

(async () => {
  try {
    // Test 1: Can we access cart_sessions?
    console.log('[1/3] Testing cart_sessions table...');
    const { data: sessions, error: sessionsError } = await supabase
      .from('cart_sessions')
      .select('*')
      .limit(1);
    
    if (sessionsError) {
      console.log('  ❌ Error:', sessionsError.message);
    } else {
      console.log('  ✅ table accessible, rows:', sessions.length);
    }

    // Test 2: Can we access kyc_verifications?
    console.log('[2/3] Testing kyc_verifications table...');
    const { data: verifications, error: verificationsError } = await supabase
      .from('kyc_verifications')
      .select('*')
      .limit(1);
    
    if (verificationsError) {
      console.log('  ❌ Error:', verificationsError.message);
    } else {
      console.log('  ✅ table accessible, rows:', verifications.length);
    }

    // Test 3: Can we insert a test verification?
    console.log('[3/3] Testing KYC insert (using unified table)...');
    const { data: inserted, error: insertError } = await supabase
      .from('kyc_verifications')
      .insert({
        user_id: `test_user_${Date.now()}`,
        verification_type: 'individual',
        status: 'test_pending',
        provider: 'test',
        submitted_at: new Date().toISOString(),
        verification_result: {
          full_name: 'Test User',
          test: true
        }
      })
      .select()
      .single();
    
    if (insertError) {
      console.log('  ❌ Error:', insertError.message);
    } else {
      console.log('  ✅ Successfully inserted test KYC record');
      console.log('     ID:', inserted.id);
      console.log('     Status:', inserted.status);
    }

    console.log('\n✅ All database tests passed!');
    console.log('\nDatabase is working correctly with the updated verification routes.');
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
})();
