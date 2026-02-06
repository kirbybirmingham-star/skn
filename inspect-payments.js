#!/usr/bin/env node

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('📋 Inspecting existing payment records...\n');
  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error:', error.message);
    return;
  }

  console.log(`Found ${payments.length} payments\n`);

  payments.forEach((p, i) => {
    console.log(`Payment ${i + 1}: ${p.id}`);
    console.log(`  Provider: ${p.provider}`);
    console.log(`  Provider ID: ${p.provider_payment_id}`);
    console.log(`  Amount: ${p.amount} ${p.currency}`);
    console.log(`  Status: ${p.status}`);
    console.log(`  Order ID: ${p.order_id}`);
    console.log(`  Raw Response:`, JSON.stringify(p.raw_response, null, 4));
    console.log('');
  });
})();
