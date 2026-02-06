#!/usr/bin/env node

/**
 * Check for captured payments that might be incomplete
 * Verifies: payments have orders, orders have items, payment data is complete
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('🔍 Checking for captured but incomplete payments...\n');

  // Get all payments with any status
  const { data: payments, error } = await supabase
    .from('payments')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error retrieving payments:', error.message);
    return;
  }

  console.log(`Total payments: ${payments.length}\n`);

  const analysis = {
    total: payments.length,
    byStatus: {},
    incomplete: [],
    orphaned: [],
    withoutItems: [],
    withoutCustomer: [],
    withoutVendor: [],
    valid: []
  };

  for (const payment of payments) {
    const status = payment.status || 'unknown';
    analysis.byStatus[status] = (analysis.byStatus[status] || 0) + 1;

    console.log(`\n📦 Payment: ${payment.id}`);
    console.log(`   Status: ${payment.status}`);
    console.log(`   Provider: ${payment.provider}`);
    console.log(`   Amount: ${payment.amount} ${payment.currency}`);
    console.log(`   Order ID: ${payment.order_id}`);

    // Check if order exists
    if (!payment.order_id) {
      console.log(`   ⚠️  MISSING: No order_id reference`);
      analysis.orphaned.push({ id: payment.id, reason: 'No order_id' });
      continue;
    }

    const { data: orders, error: orderError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', payment.order_id);

    if (orderError) {
      console.log(`   ❌ ERROR: Could not query orders: ${orderError.message}`);
      analysis.incomplete.push({ id: payment.id, reason: 'Order query error' });
      continue;
    }

    if (!orders || orders.length === 0) {
      console.log(`   ❌ ORPHANED: Order ${payment.order_id} not found`);
      analysis.orphaned.push({ id: payment.id, reason: 'Order does not exist' });
      continue;
    }

    const order = orders[0];
    console.log(`   ✓ Order found: ${order.id}`);
    console.log(`     - Status: ${order.status}`);
    console.log(`     - User ID: ${order.user_id}`);
    console.log(`     - Total Amount: ${order.total_amount} ${order.currency}`);
    console.log(`     - Payment Status: ${order.payment_status}`);

    // Check for customer info
    if (!order.user_id) {
      console.log(`   ⚠️  INCOMPLETE: Order missing user_id`);
      analysis.withoutCustomer.push(payment.id);
    }

    // Check metadata for vendor
    if (!order.metadata?.vendor_id && !payment.raw_response?.vendor_id) {
      console.log(`   ⚠️  INCOMPLETE: Missing vendor_id in order or payment`);
      analysis.withoutVendor.push(payment.id);
    }

    // Check order items
    const { data: items, error: itemError } = await supabase
      .from('order_items')
      .select('id')
      .eq('order_id', payment.order_id);

    if (itemError) {
      console.log(`   ❌ ERROR: Could not query order items: ${itemError.message}`);
      analysis.incomplete.push({ id: payment.id, reason: 'Order items query error' });
      continue;
    }

    if (!items || items.length === 0) {
      console.log(`   ⚠️  INCOMPLETE: No order items found`);
      analysis.withoutItems.push(payment.id);
    } else {
      console.log(`   ✓ Order items: ${items.length} items`);
    }

    // Check raw_response completeness
    const rawRespCheck = {
      hasCustomerId: !!payment.raw_response?.customer_profiles_id,
      hasVendorId: !!payment.raw_response?.vendor_id,
      hasItemsCount: !!payment.raw_response?.items_count,
      hasItems: !!payment.raw_response?.items
    };

    console.log(`   Raw Response:`);
    console.log(`     - Customer Profiles ID: ${rawRespCheck.hasCustomerId ? '✓' : '✗'}`);
    console.log(`     - Vendor ID: ${rawRespCheck.hasVendorId ? '✓' : '✗'}`);
    console.log(`     - Items Count: ${rawRespCheck.hasItemsCount ? '✓' : '✗'}`);
    console.log(`     - Items Data: ${rawRespCheck.hasItems ? '✓' : '✗'}`);

    // Mark as valid or incomplete
    const allRespFieldsPresent = Object.values(rawRespCheck).every(v => v);
    if (order.user_id && allRespFieldsPresent && items && items.length > 0) {
      console.log(`   ✅ COMPLETE: All fields present`);
      analysis.valid.push(payment.id);
    } else {
      console.log(`   ⚠️  INCOMPLETE: Some fields missing`);
      analysis.incomplete.push({ 
        id: payment.id, 
        missingFields: {
          userId: !order.user_id,
          ...Object.fromEntries(Object.entries(rawRespCheck).map(([k, v]) => [k, !v])),
          orderItems: !items || items.length === 0
        }
      });
    }
  }

  console.log('\n' + '='.repeat(60));
  console.log('📊 SUMMARY\n');
  
  console.log('By Status:');
  Object.entries(analysis.byStatus).forEach(([status, count]) => {
    console.log(`  ${status}: ${count}`);
  });

  console.log(`\nCompleteness Analysis:`);
  console.log(`  ✅ Complete payments: ${analysis.valid.length}`);
  console.log(`  ⚠️  Incomplete: ${analysis.incomplete.length}`);
  console.log(`  ❌ Orphaned (no order): ${analysis.orphaned.length}`);
  
  if (analysis.incomplete.length > 0) {
    console.log(`\n⚠️  Incomplete Payments (${analysis.incomplete.length}):`);
    analysis.incomplete.slice(0, 5).forEach(item => {
      if (typeof item === 'object' && item.reason) {
        console.log(`  - ${item.id}: ${item.reason}`);
      } else if (typeof item === 'object' && item.missingFields) {
        const missing = Object.entries(item.missingFields)
          .filter(([_, v]) => v)
          .map(([k]) => k)
          .join(', ');
        console.log(`  - ${item.id}: Missing ${missing}`);
      }
    });
    if (analysis.incomplete.length > 5) {
      console.log(`  ... and ${analysis.incomplete.length - 5} more`);
    }
  }

  if (analysis.orphaned.length > 0) {
    console.log(`\n❌ Orphaned Payments (${analysis.orphaned.length}):`);
    analysis.orphaned.slice(0, 5).forEach(item => {
      console.log(`  - ${item.id}: ${item.reason}`);
    });
    if (analysis.orphaned.length > 5) {
      console.log(`  ... and ${analysis.orphaned.length - 5} more`);
    }
  }

  console.log('\n✅ Analysis complete\n');
})();
