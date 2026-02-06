/**
 * Debug Script: Check Database Schema
 * Verifies which tables exist and their structure
 * Uses service role for direct database access
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SERVICE_ROLE_KEY) {
  console.error('❌ Missing environment variables:');
  console.error('   VITE_SUPABASE_URL:', SUPABASE_URL ? '✓' : '✗');
  console.error('   SUPABASE_SERVICE_ROLE_KEY:', SERVICE_ROLE_KEY ? '✓' : '✗');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);

async function checkSchema() {
  console.log('🔍 Checking Supabase schema...\n');

  const tablesToCheck = [
    'cart_sessions',
    'cart_items',
    'customer_kyc_verifications',
    'vendor_kyb_verifications'
  ];

  for (const table of tablesToCheck) {
    try {
      const { data, error } = await supabase
        .from(table)
        .select('*', { count: 'exact' })
        .limit(1);

      if (error) {
        if (error.code === '42P01') {
          console.log(`❌ ${table.padEnd(35)} - NOT FOUND`);
        } else {
          console.log(`⚠️  ${table.padEnd(35)} - ERROR: ${error.message}`);
        }
      } else {
        console.log(`✅ ${table.padEnd(35)} - EXISTS`);
        
        // Try to get column info
        const { data: columns } = await supabase
          .rpc('get_table_columns', { table_name: table })
          .catch(() => ({ data: null }));
        
        if (columns) {
          console.log(`   Columns: ${columns.length}`);
        }
      }
    } catch (err) {
      console.log(`⚠️  ${table.padEnd(35)} - ERROR: ${err.message}`);
    }
  }

  console.log('\n📊 Schema Check Complete\n');
}

async function main() {
  console.log('═'.repeat(60));
  console.log('DATABASE SCHEMA DIAGNOSTIC');
  console.log('═'.repeat(60) + '\n');

  console.log('Environment:');
  console.log(`  Supabase URL: ${SUPABASE_URL}`);
  console.log(`  Service Role: ${SERVICE_ROLE_KEY ? '✓ Present' : '✗ Missing'}\n`);

  await checkSchema();

  process.exit(0);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
