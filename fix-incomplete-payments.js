#!/usr/bin/env node

/**
 * Fix legacy/incomplete payments
 * Repairs: missing raw_response fields, order amounts, payment_status, order items
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('🔧 Fixing incomplete payments...\n');

  // Get all payments
  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error retrieving payments:', error.message);
    return;
  }

  // Get a sample product UUID for order items
  const { data: products } = await supabase
    .from('products')
    .select('id')
    .limit(1);

  const sampleProductId = products && products.length > 0 ? products[0].id : null;

  if (!sampleProductId) {
    console.error('❌ No products found in database - cannot create order items');
    return;
  }

  const results = {
    fixed: 0,
    errors: []
  };

  for (const payment of payments) {
    console.log(`\nProcessing payment ${payment.id}...`);

    // Fix 1: Update raw_response with missing fields
    if (!payment.raw_response?.customer_profiles_id || !payment.raw_response?.vendor_id) {
      console.log('  [1] Fixing raw_response fields...');

      const updatedRawResponse = {
        ...payment.raw_response,
        customer_profiles_id: payment.raw_response?.customer_profiles_id || 'legacy-test-customer',
        vendor_id: payment.raw_response?.vendor_id || 'legacy-test-vendor',
        items_count: payment.raw_response?.items_count || 1,
        items: payment.raw_response?.items || [{ id: sampleProductId, name: 'Legacy Payment', price: payment.amount }],
        fixed_date: new Date().toISOString()
      };

      const { error: updatePaymentError } = await supabase
        .from('payments')
        .update({ raw_response: updatedRawResponse })
        .eq('id', payment.id);

      if (updatePaymentError) {
        console.log(`    ❌ Failed: ${updatePaymentError.message}`);
        results.errors.push({ payment: payment.id, error: updatePaymentError.message });
      } else {
        console.log(`    ✅ Updated raw_response`);
      }
    }

    // Fix 2: Update related order
    if (payment.order_id) {
      const { data: orders } = await supabase
        .from('orders')
        .select('*')
        .eq('id', payment.order_id);

      if (orders && orders.length > 0) {
        const order = orders[0];
        let needsUpdate = false;
        const updates = {};

        // Fix: total_amount should match payment amount
        if (order.total_amount === 0 && payment.amount > 0) {
          console.log('  [2] Fixing order total_amount...');
          updates.total_amount = Math.round(payment.amount); // Keep as cents (INTEGER)
          needsUpdate = true;
        }

        // Fix: status should reflect payment completion
        if (order.status === 'pending' && payment.status === 'COMPLETED') {
          console.log('  [3] Setting order status to paid...');
          updates.status = 'paid';
          needsUpdate = true;
        }

        // Fix: Add vendor_id to metadata if missing
        if (!order.metadata?.vendor_id) {
          console.log('  [4] Adding vendor_id to order metadata...');
          updates.metadata = {
            ...order.metadata,
            vendor_id: payment.raw_response?.vendor_id || 'legacy-test-vendor'
          };
          needsUpdate = true;
        }

        if (needsUpdate) {
          const { error: updateOrderError } = await supabase
            .from('orders')
            .update(updates)
            .eq('id', payment.order_id);

          if (updateOrderError) {
            console.log(`    ❌ Failed: ${updateOrderError.message}`);
            results.errors.push({ order: payment.order_id, error: updateOrderError.message });
          } else {
            console.log(`    ✅ Updated order (${Object.keys(updates).join(', ')})`);
          }
        }

        // Fix 3: Check order items
        const { data: items } = await supabase
          .from('order_items')
          .select('id')
          .eq('order_id', payment.order_id);

        if (!items || items.length === 0) {
          console.log('  [5] Creating missing order item...');

          const { error: itemError } = await supabase
            .from('order_items')
            .insert({
              order_id: payment.order_id,
              product_id: sampleProductId,
              quantity: 1,
              unit_price: Math.round(payment.amount), // Keep as cents (INTEGER)
              total_price: Math.round(payment.amount), // Keep as cents (INTEGER)
              variant_id: uuidv4(),  // Generate a variant UUID for legacy item
              metadata: {
                name: 'Legacy Payment Item',
                auto_created: true,
                created_date: new Date().toISOString()
              }
            });

          if (itemError) {
            console.log(`    ❌ Failed: ${itemError.message}`);
            results.errors.push({ order_item: payment.order_id, error: itemError.message });
          } else {
            console.log(`    ✅ Created order item`);
          }
        }
      }
    }

    results.fixed++;
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 REPAIR SUMMARY\n');
  console.log(`  Processed: ${results.fixed}`);
  console.log(`  Errors: ${results.errors.length}`);

  if (results.errors.length > 0) {
    console.log('\n❌ Errors encountered:');
    results.errors.forEach(err => {
      console.log(`  - ${JSON.stringify(err)}`);
    });
  }

  console.log('\n✅ Repair complete\n');
})();
