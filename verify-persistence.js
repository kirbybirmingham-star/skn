/**
 * Verification Script: Check Cart Data Persistence
 * Queries database directly to verify cart data was saved
 * Uses service role for direct access
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing environment variables');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function verifyData() {
  console.log('═'.repeat(60));
  console.log('DATA PERSISTENCE VERIFICATION');
  console.log('═'.repeat(60) + '\n');

  try {
    // Check cart_sessions table
    console.log('📊 Cart Sessions:');
    const { data: sessions, error: sessionsError } = await supabase
      .from('cart_sessions')
      .select('*', { count: 'exact' })
      .limit(5);

    if (sessionsError) {
      console.log(`   ❌ Error: ${sessionsError.message}`);
    } else {
      console.log(`   ✅ Found ${sessions?.length || 0} sessions`);
      if (sessions && sessions.length > 0) {
        console.log(`   Sample:`, JSON.stringify(sessions[0], null, 2).substring(0, 200));
      }
    }

    // Check cart_items table
    console.log('\n📊 Cart Items:');
    const { data: items, error: itemsError } = await supabase
      .from('cart_items')
      .select('*', { count: 'exact' })
      .limit(5);

    if (itemsError) {
      console.log(`   ❌ Error: ${itemsError.message}`);
    } else {
      console.log(`   ✅ Found ${items?.length || 0} items`);
      if (items && items.length > 0) {
        console.log(`   Sample:`, JSON.stringify(items[0], null, 2).substring(0, 200));
      }
    }

    // Check customer KYC
    console.log('\n📊 Customer KYC Verifications:');
    const { data: kyc, error: kycError } = await supabase
      .from('customer_kyc_verifications')
      .select('*', { count: 'exact' })
      .limit(5);

    if (kycError) {
      console.log(`   ❌ Error: ${kycError.message}`);
    } else {
      console.log(`   ✅ Found ${kyc?.length || 0} records`);
      if (kyc && kyc.length > 0) {
        console.log(`   Sample:`, JSON.stringify(kyc[0], null, 2).substring(0, 200));
      }
    }

    // Check vendor KYB
    console.log('\n📊 Vendor KYB Verifications:');
    const { data: kyb, error: kybError } = await supabase
      .from('vendor_kyb_verifications')
      .select('*', { count: 'exact' })
      .limit(5);

    if (kybError) {
      console.log(`   ❌ Error: ${kybError.message}`);
    } else {
      console.log(`   ✅ Found ${kyb?.length || 0} records`);
      if (kyb && kyb.length > 0) {
        console.log(`   Sample:`, JSON.stringify(kyb[0], null, 2).substring(0, 200));
      }
    }

    console.log('\n✅ Verification complete\n');
  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

async function main() {
  await verifyData();
  process.exit(0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
