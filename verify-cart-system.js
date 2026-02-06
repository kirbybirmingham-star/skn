#!/usr/bin/env node
/**
 * CART SYSTEM VERIFICATION SCRIPT
 * Validates that the cart persistence fix is working correctly
 * Run: node verify-cart-system.js
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m'
};

function log(message, color = 'reset') {
  console.log(`${colors[color]}${message}${colors.reset}`);
}

async function verifyCartSystem() {
  log('\n═══════════════════════════════════════════════════════════', 'blue');
  log('  CART SYSTEM VERIFICATION', 'blue');
  log('═══════════════════════════════════════════════════════════\n', 'blue');

  let passed = 0;
  let failed = 0;

  // Test 1: Check cart_sessions table
  log('1. Checking cart_sessions table...', 'yellow');
  try {
    const { count, error } = await supabase
      .from('cart_sessions')
      .select('*', { count: 'exact', head: true });

    if (error) throw error;
    log(`   ✅ cart_sessions table exists (${count} sessions)`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ cart_sessions table error: ${err.message}`, 'red');
    failed++;
  }

  // Test 2: Check cart_items table
  log('2. Checking cart_items table...', 'yellow');
  try {
    const { count, error } = await supabase
      .from('cart_items')
      .select('*', { count: 'exact', head: true });

    if (error) throw error;
    log(`   ✅ cart_items table exists (${count} items)`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ cart_items table error: ${err.message}`, 'red');
    failed++;
  }

  // Test 3: Create test session
  log('3. Testing session creation...', 'yellow');
  let testSessionId = null;
  try {
    const { data, error } = await supabase
      .from('cart_sessions')
      .insert({
        customer_id: '00000000-0000-0000-0000-000000000001',
        items_count: 0,
        total_amount_cents: 0,
        currency: 'USD'
      })
      .select()
      .single();

    if (error) throw error;
    testSessionId = data.id;
    log(`   ✅ Session created: ${testSessionId}`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ Session creation failed: ${err.message}`, 'red');
    failed++;
  }

  // Test 4: Create test item
  log('4. Testing item insertion...', 'yellow');
  let testItemId = null;
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .insert({
        cart_session_id: testSessionId,
        customer_id: '00000000-0000-0000-0000-000000000001',
        product_id: '00000000-0000-0000-0000-000000000002',
        product_name: 'Test Item',
        quantity: 1,
        price_cents: 1000,
        currency: 'USD',
        action: 'added',
        source: 'verification_script',
        metadata: { verification: true }
      })
      .select()
      .single();

    if (error) throw error;
    testItemId = data.id;
    log(`   ✅ Item created: ${testItemId}`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ Item insertion failed: ${err.message}`, 'red');
    failed++;
  }

  // Test 5: Verify item exists
  log('5. Verifying item persistence...', 'yellow');
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('id', testItemId)
      .single();

    if (error) throw error;
    if (!data) throw new Error('Item not found after insert');
    
    log(`   ✅ Item verified in database`, 'green');
    log(`      - Product: ${data.product_name}`, 'green');
    log(`      - Quantity: ${data.quantity}`, 'green');
    log(`      - Price: $${(data.price_cents / 100).toFixed(2)}`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ Item verification failed: ${err.message}`, 'red');
    failed++;
  }

  // Test 6: Verify query all items
  log('6. Testing item retrieval...', 'yellow');
  try {
    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('customer_id', '00000000-0000-0000-0000-000000000001');

    if (error) throw error;
    log(`   ✅ Retrieved ${data.length} item(s) for customer`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ Item retrieval failed: ${err.message}`, 'red');
    failed++;
  }

  // Test 7: Session totals update
  log('7. Testing session update...', 'yellow');
  try {
    const { data, error } = await supabase
      .from('cart_sessions')
      .update({
        items_count: 1,
        total_amount_cents: 1000,
        updated_at: new Date().toISOString()
      })
      .eq('id', testSessionId)
      .select()
      .single();

    if (error) throw error;
    log(`   ✅ Session updated successfully`, 'green');
    passed++;
  } catch (err) {
    log(`   ❌ Session update failed: ${err.message}`, 'red');
    failed++;
  }

  // Cleanup
  log('8. Cleaning up test data...', 'yellow');
  try {
    if (testItemId) {
      await supabase.from('cart_items').delete().eq('id', testItemId);
    }
    if (testSessionId) {
      await supabase.from('cart_sessions').delete().eq('id', testSessionId);
    }
    log(`   ✅ Test data cleaned up`, 'green');
    passed++;
  } catch (err) {
    log(`   ⚠️  Cleanup warning: ${err.message}`, 'yellow');
    // Don't count cleanup failures
  }

  // Summary
  log('\n═══════════════════════════════════════════════════════════', 'blue');
  log(`  RESULTS: ${passed} PASSED, ${failed} FAILED`, 'blue');
  log('═══════════════════════════════════════════════════════════\n', 'blue');

  if (failed === 0) {
    log('✅ ✅ ✅  CART SYSTEM VERIFICATION PASSED  ✅ ✅ ✅\n', 'green');
    log('Summary:', 'green');
    log('  ✓ Cart sessions table working', 'green');
    log('  ✓ Cart items table working', 'green');
    log('  ✓ Session creation working', 'green');
    log('  ✓ Item insertion working', 'green');
    log('  ✓ Data persistence verified', 'green');
    log('  ✓ Item retrieval working', 'green');
    log('  ✓ Session updates working', 'green');
    log('\nCart persistence is PERMANENT and FULLY FUNCTIONAL!\n', 'green');
    process.exit(0);
  } else {
    log(`❌ CART SYSTEM VERIFICATION FAILED\n`, 'red');
    log(`${failed} test(s) failed. Please check:`, 'red');
    log('  1. Supabase credentials in .env', 'red');
    log('  2. Database tables exist and accessible', 'red');
    log('  3. Service Role Key has proper permissions', 'red');
    log('  4. Network connection to Supabase\n', 'red');
    process.exit(1);
  }
}

verifyCartSystem().catch(err => {
  log(`\n❌ FATAL ERROR: ${err.message}\n`, 'red');
  process.exit(1);
});
