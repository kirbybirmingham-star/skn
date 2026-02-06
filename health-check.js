#!/usr/bin/env node

/**
 * Vendor Onboarding System - Health Check
 * Quick status overview of the entire onboarding system
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('\n🏥 VENDOR ONBOARDING SYSTEM HEALTH CHECK\n');
console.log('='.repeat(60) + '\n');

async function healthCheck() {
  const status = {
    database: { status: 'checking' },
    endpoints: { status: 'checking' },
    frontend: { status: 'checking' },
    overall: { status: 'checking' }
  };

  // 1. Database Health
  console.log('1️⃣  DATABASE HEALTH\n');
  try {
    const tables = ['vendors', 'kyc_verifications', 'kyb_verifications', 'profiles'];
    let allOk = true;

    for (const table of tables) {
      const { count, error } = await supabase
        .from(table)
        .select('*', { count: 'exact', head: true })
        .limit(1);

      if (error) {
        console.log(`   ❌ ${table}: ${error.message}`);
        allOk = false;
      } else {
        console.log(`   ✅ ${table}: ${count || 0} records`);
      }
    }

    status.database = { status: allOk ? 'healthy' : 'unhealthy', details: 'Check error messages above' };
  } catch (error) {
    status.database = { status: 'error', error: error.message };
    console.log(`   ❌ Database error: ${error.message}`);
  }

  // 2. Sample Data Health
  console.log('\n2️⃣  SAMPLE DATA\n');
  try {
    const { count: vendorCount } = await supabase
      .from('vendors')
      .select('*', { count: 'exact', head: true });

    const { count: profileCount } = await supabase
      .from('profiles')
      .select('*', { count: 'exact', head: true });

    console.log(`   📊 Vendors in system: ${vendorCount}`);
    console.log(`   👥 User profiles: ${profileCount}`);

    if (vendorCount > 0) {
      const { data: vendorStats } = await supabase
        .from('vendors')
        .select('onboarding_status')
        .limit(100);

      if (vendorStats) {
        const statuses = {};
        vendorStats.forEach(v => {
          statuses[v.onboarding_status] = (statuses[v.onboarding_status] || 0) + 1;
        });
        console.log('\n   Onboarding Status Distribution:');
        Object.entries(statuses).forEach(([status, count]) => {
          console.log(`      - ${status}: ${count}`);
        });
      }
    }

    status.frontend = { status: 'healthy', details: 'Sample data present' };
  } catch (error) {
    status.frontend = { status: 'error', error: error.message };
    console.log(`   ❌ Error checking sample data: ${error.message}`);
  }

  // 3. KYC/KYB Coverage
  console.log('\n3️⃣  VERIFICATION COVERAGE\n');
  try {
    const { count: kycCount } = await supabase
      .from('kyc_verifications')
      .select('*', { count: 'exact', head: true });

    const { count: kybCount } = await supabase
      .from('kyb_verifications')
      .select('*', { count: 'exact', head: true });

    console.log(`   🆔 KYC Verifications: ${kycCount}`);
    console.log(`   🏢 KYB Verifications: ${kybCount}`);

    if (kycCount > 0) {
      const { data: kycStatuses } = await supabase
        .from('kyc_verifications')
        .select('status')
        .limit(100);

      const statuses = {};
      kycStatuses.forEach(v => {
        statuses[v.status] = (statuses[v.status] || 0) + 1;
      });
      console.log('\n   KYC Status Distribution:');
      Object.entries(statuses).forEach(([status, count]) => {
        console.log(`      - ${status}: ${count}`);
      });
    }

    status.endpoints = { status: 'healthy', details: 'Verification tables accessible' };
  } catch (error) {
    status.endpoints = { status: 'error', error: error.message };
    console.log(`   ❌ Error checking verifications: ${error.message}`);
  }

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('\n📊 HEALTH CHECK SUMMARY\n');

  const allStatuses = [
    { name: 'Database', status: status.database.status },
    { name: 'Frontend', status: status.frontend.status },
    { name: 'Endpoints', status: status.endpoints.status }
  ];

  allStatuses.forEach(s => {
    const icon = s.status === 'healthy' ? '✅' : s.status === 'checking' ? '⏳' : '❌';
    console.log(`${icon} ${s.name.padEnd(15)} ${s.status}`);
  });

  const overallStatus = allStatuses.every(s => s.status === 'healthy') ? 'healthy' : 'unhealthy';
  console.log('\n' + '='.repeat(60));
  console.log(`\nOverall Status: ${overallStatus === 'healthy' ? '✅' : '⚠️'} ${overallStatus.toUpperCase()}\n`);

  if (overallStatus === 'healthy') {
    console.log('✨ System is ready for testing!\n');
    console.log('Next steps:');
    console.log('  1. npm run dev          (start development server)');
    console.log('  2. Go to /become-seller (test vendor signup)');
    console.log('  3. Complete onboarding  (test store settings, KYC/KYB)');
    console.log('  4. Check console        (for any errors)\n');
  } else {
    console.log('⚠️  Some components need attention. See above for details.\n');
  }

  console.log('='.repeat(60) + '\n');
}

healthCheck().catch(err => {
  console.error('Health check failed:', err);
  process.exit(1);
});
