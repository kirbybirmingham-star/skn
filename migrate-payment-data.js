#!/usr/bin/env node

/**
 * Migration: Update legacy payments to include customer_profiles_id and vendor_id
 * These are test/legacy PayPal payments that need to be updated to match the new schema
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('🔄 Migrating legacy payment records...\n');

  // Get all payments
  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error retrieving payments:', error.message);
    return;
  }

  console.log(`Found ${payments.length} payments to check\n`);

  let updated = 0;
  let skipped = 0;

  for (const payment of payments) {
    // Check if missing required fields in raw_response
    if (!payment.raw_response?.customer_profiles_id || !payment.raw_response?.vendor_id) {
      console.log(`Updating payment ${payment.id}...`);

      // Update with placeholder values for legacy payments
      const updatedRawResponse = {
        ...payment.raw_response,
        customer_profiles_id: 'legacy-customer',  // Placeholder for legacy payments
        vendor_id: 'legacy-vendor',  // Placeholder for legacy payments
        migration_date: new Date().toISOString(),
        note: 'Auto-migrated legacy payment record'
      };

      const { error: updateError } = await supabase
        .from('payments')
        .update({ raw_response: updatedRawResponse })
        .eq('id', payment.id);

      if (updateError) {
        console.error(`  ❌ Failed to update: ${updateError.message}`);
      } else {
        console.log(`  ✅ Updated successfully`);
        updated++;
      }
    } else {
      console.log(`✓ Payment ${payment.id} already has required fields`);
      skipped++;
    }
  }

  console.log(`\n📊 Migration Summary:`);
  console.log(`  Updated: ${updated}`);
  console.log(`  Skipped (already valid): ${skipped}`);
  console.log(`  Total: ${payments.length}`);

  console.log('\n✅ Migration complete\n');
})();
