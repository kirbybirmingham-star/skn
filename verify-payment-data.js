#!/usr/bin/env node

/**
 * Payment Data Verification Script
 * Tests payment retrieval endpoints and validates data integrity
 */

import fetch from 'node-fetch';
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const API_URL = process.env.API_URL || 'http://localhost:3001';

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

console.log('\n📊 PAYMENT DATA VERIFICATION');
console.log('='.repeat(60));
console.log(`API URL: ${API_URL}`);
console.log(`Supabase URL: ${SUPABASE_URL}`);

/**
 * Test 1: Retrieve recent payments from database
 */
async function testRetrievePayments() {
  console.log('\n[TEST 1] Retrieving recent payments from database...');
  
  try {
    const { data, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(10);

    if (error) {
      console.error('❌ Failed to retrieve payments:', error.message);
      return null;
    }

    console.log(`✅ Retrieved ${data.length} payments`);
    return data;
  } catch (err) {
    console.error('❌ Error:', err.message);
    return null;
  }
}

/**
 * Test 2: Verify payment data structure
 */
function verifyPaymentStructure(payment) {
  const required = ['id', 'provider_payment_id', 'provider', 'amount', 'currency', 'status', 'order_id'];
  const issues = [];

  required.forEach(field => {
    if (!payment[field]) {
      issues.push(`Missing ${field}`);
    }
  });

  // Check types
  if (typeof payment.amount !== 'number') {
    issues.push(`amount should be number, got ${typeof payment.amount}`);
  }
  if (typeof payment.provider_payment_id !== 'string') {
    issues.push(`provider_payment_id should be string, got ${typeof payment.provider_payment_id}`);
  }

  // Check raw_response
  if (!payment.raw_response) {
    issues.push('Missing raw_response');
  } else {
    if (!payment.raw_response.customer_profiles_id) {
      issues.push('raw_response missing customer_profiles_id');
    }
    if (!payment.raw_response.vendor_id) {
      issues.push('raw_response missing vendor_id');
    }
  }

  return {
    valid: issues.length === 0,
    issues
  };
}

/**
 * Test 3: Analyze payment distribution
 */
function analyzePayments(payments) {
  console.log('\n[TEST 2] Analyzing payment data structure...');

  const results = {
    total: payments.length,
    valid: 0,
    invalid: 0,
    byProvider: {},
    byStatus: {},
    issues: []
  };

  payments.forEach((payment, index) => {
    const verification = verifyPaymentStructure(payment);
    
    if (verification.valid) {
      results.valid++;
      console.log(`  ✅ Payment ${index + 1}: ${payment.id} - VALID`);
    } else {
      results.invalid++;
      console.log(`  ❌ Payment ${index + 1}: ${payment.id}`);
      verification.issues.forEach(issue => console.log(`     - ${issue}`));
      results.issues.push({
        payment_id: payment.id,
        issues: verification.issues
      });
    }

    // Track by provider
    const provider = payment.provider || 'unknown';
    results.byProvider[provider] = (results.byProvider[provider] || 0) + 1;

    // Track by status
    const status = payment.status || 'unknown';
    results.byStatus[status] = (results.byStatus[status] || 0) + 1;
  });

  return results;
}

/**
 * Test 4: Test API endpoints
 */
async function testAPIEndpoints() {
  console.log('\n[TEST 3] Testing API endpoints...');

  // Get first order ID from database
  const { data: orders } = await supabase
    .from('orders')
    .select('id')
    .limit(1);

  if (!orders || orders.length === 0) {
    console.log('  ⏭️  Skipping - No orders in database');
    return null;
  }

  const orderId = orders[0].id;
  console.log(`  Testing with order: ${orderId}`);

  try {
    // Test /payments/order/:orderId endpoint
    const response = await fetch(`${API_URL}/api/gatekeeper/payments/order/${orderId}`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      console.error(`  ❌ API returned ${response.status}`);
      return null;
    }

    const result = await response.json();
    console.log(`  ✅ API endpoint working`);
    console.log(`     - Payments found: ${result.count}`);
    console.log(`     - Valid payments: ${result.valid_count}`);

    if (result.verification_details && result.verification_details.length > 0) {
      const invalid = result.verification_details.filter(p => !p.valid);
      if (invalid.length > 0) {
        console.log(`     - Issues found in ${invalid.length} payments`);
        invalid.forEach(p => {
          console.log(`       Payment ${p.id}: ${p.issues.join(', ')}`);
        });
      }
    }

    return result;
  } catch (err) {
    console.error(`  ❌ Error: ${err.message}`);
    return null;
  }
}

/**
 * Test 5: Test verify-payments endpoint
 */
async function testVerifyEndpoint() {
  console.log('\n[TEST 4] Testing /verify-payments endpoint...');

  try {
    const response = await fetch(`${API_URL}/api/gatekeeper/verify-payments`, {
      method: 'GET',
      headers: { 'Content-Type': 'application/json' }
    });

    if (!response.ok) {
      console.error(`  ❌ API returned ${response.status}`);
      return null;
    }

    const result = await response.json();
    console.log(`  ✅ Verification endpoint working`);
    console.log(`     Summary: ${result.summary.valid}/${result.summary.total} valid (${result.summary.success_rate})`);

    if (result.issues && result.issues.length > 0) {
      console.log(`  ⚠️  Found ${result.issues.length} payments with issues:`);
      result.issues.slice(0, 3).forEach(issue => {
        console.log(`     - ${issue.id}: ${issue.issues.join(', ')}`);
      });
      if (result.issues.length > 3) {
        console.log(`     ... and ${result.issues.length - 3} more`);
      }
    }

    return result;
  } catch (err) {
    console.error(`  ❌ Error: ${err.message}`);
    return null;
  }
}

/**
 * Main execution
 */
async function main() {
  try {
    // Test 1: Direct database retrieval
    const payments = await testRetrievePayments();
    
    if (!payments || payments.length === 0) {
      console.log('\n⚠️  No payments found in database');
    } else {
      // Test 2: Analyze structure
      const analysis = analyzePayments(payments);
      
      console.log('\n📈 Summary:');
      console.log(`  Total payments: ${analysis.total}`);
      console.log(`  Valid: ${analysis.valid} ✅`);
      console.log(`  Invalid: ${analysis.invalid} ❌`);
      console.log(`  Success rate: ${((analysis.valid / analysis.total) * 100).toFixed(1)}%`);
      
      console.log('\n  By Provider:');
      Object.entries(analysis.byProvider).forEach(([provider, count]) => {
        console.log(`    - ${provider}: ${count}`);
      });
      
      console.log('\n  By Status:');
      Object.entries(analysis.byStatus).forEach(([status, count]) => {
        console.log(`    - ${status}: ${count}`);
      });
    }

    // Test 3: API endpoints
    await testAPIEndpoints();

    // Test 4: Verify endpoint
    await testVerifyEndpoint();

    console.log('\n' + '='.repeat(60));
    console.log('✅ Verification complete\n');

  } catch (error) {
    console.error('Fatal error:', error.message);
    process.exit(1);
  }
}

main();
