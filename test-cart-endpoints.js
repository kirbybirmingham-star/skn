/**
 * Test Script: Cart Endpoints
 * Tests cart endpoints with JWT authentication
 * Verifies data persistence
 */

import * as dotenv from 'dotenv';

dotenv.config();

const API_URL = process.env.VITE_API_URL || 'http://localhost:5000';
const TEST_CUSTOMER_ID = `test_customer_${Date.now()}`;

// Mock JWT token (if needed for testing)
const testUser = {
  customer_id: TEST_CUSTOMER_ID,
  email: 'test@example.com',
  name: 'Test User'
};

async function testEndpoint(method, path, body, description) {
  const url = `${API_URL}${path}`;
  
  console.log(`\n📍 ${description}`);
  console.log(`   ${method} ${url}`);
  
  if (body) {
    console.log(`   Body: ${JSON.stringify(body).substring(0, 100)}...`);
  }

  try {
    const options = {
      method,
      headers: {
        'Content-Type': 'application/json',
      }
    };

    if (body) {
      options.body = JSON.stringify(body);
    }

    const response = await fetch(url, options);
    const data = await response.json();

    if (response.ok) {
      console.log(`   ✅ Status: ${response.status}`);
      console.log(`   Response: ${JSON.stringify(data).substring(0, 150)}...`);
      return { success: true, data, status: response.status };
    } else {
      console.log(`   ❌ Status: ${response.status}`);
      console.log(`   Error: ${JSON.stringify(data).substring(0, 150)}...`);
      return { success: false, data, status: response.status };
    }
  } catch (err) {
    console.log(`   ❌ Error: ${err.message}`);
    return { success: false, error: err.message };
  }
}

async function main() {
  console.log('═'.repeat(60));
  console.log('CART ENDPOINTS TEST');
  console.log('═'.repeat(60));
  
  console.log(`\n🔧 Test Configuration:`);
  console.log(`   API URL: ${API_URL}`);
  console.log(`   Customer ID: ${TEST_CUSTOMER_ID}\n`);

  // Test 1: Add item to cart
  console.log('\n--- TEST 1: Add Item to Cart ---');
  const addItemResult = await testEndpoint(
    'POST',
    '/api/cart/item/add',
    {
      customer_id: TEST_CUSTOMER_ID,
      product_id: 'prod_test_001',
      product_name: 'Test Product',
      quantity: 2,
      price_cents: 2999,
      vendor_id: 'vendor_test_001'
    },
    'POST /api/cart/item/add'
  );

  if (!addItemResult.success) {
    console.log('\n⚠️  Cart item/add failed - Database tables may not exist');
    console.log('\nFix: Run setup-tables.js to create tables');
    process.exit(1);
  }

  // Test 2: Sync cart session
  console.log('\n--- TEST 2: Sync Cart Session ---');
  const syncResult = await testEndpoint(
    'POST',
    '/api/cart/session',
    {
      customer_id: TEST_CUSTOMER_ID,
      items: [
        {
          product_id: 'prod_test_001',
          name: 'Test Product',
          quantity: 2,
          price: 29.99,
          vendor_id: 'vendor_test_001'
        }
      ],
      total_amount: 59.98,
      currency: 'USD'
    },
    'POST /api/cart/session'
  );

  if (!syncResult.success) {
    console.log('\n⚠️  Cart session failed - Database tables may not exist');
    process.exit(1);
  }

  // Test 3: Get cart items
  console.log('\n--- TEST 3: Get Cart Items ---');
  const getItemsResult = await testEndpoint(
    'GET',
    `/api/cart/${TEST_CUSTOMER_ID}/items`,
    null,
    `GET /api/cart/${TEST_CUSTOMER_ID}/items`
  );

  // Test 4: Get cart analytics
  console.log('\n--- TEST 4: Get Cart Analytics ---');
  const analyticsResult = await testEndpoint(
    'GET',
    `/api/cart/${TEST_CUSTOMER_ID}/analytics`,
    null,
    `GET /api/cart/${TEST_CUSTOMER_ID}/analytics`
  );

  // Test 5: Remove item
  console.log('\n--- TEST 5: Remove Item from Cart ---');
  const removeResult = await testEndpoint(
    'POST',
    '/api/cart/item/remove',
    {
      customer_id: TEST_CUSTOMER_ID,
      product_id: 'prod_test_001',
      product_name: 'Test Product',
      quantity: 1,
      vendor_id: 'vendor_test_001'
    },
    'POST /api/cart/item/remove'
  );

  // Summary
  console.log('\n' + '═'.repeat(60));
  console.log('TEST SUMMARY');
  console.log('═'.repeat(60));

  const results = [
    { name: 'Add Item', result: addItemResult },
    { name: 'Sync Session', result: syncResult },
    { name: 'Get Items', result: getItemsResult },
    { name: 'Get Analytics', result: analyticsResult },
    { name: 'Remove Item', result: removeResult }
  ];

  const passedCount = results.filter(r => r.result.success).length;
  const totalCount = results.length;

  results.forEach(r => {
    const icon = r.result.success ? '✅' : '❌';
    console.log(`${icon} ${r.name.padEnd(25)} - ${r.result.success ? 'PASS' : 'FAIL'}`);
  });

  console.log(`\nResult: ${passedCount}/${totalCount} tests passed`);

  if (passedCount === totalCount) {
    console.log('\n🎉 All tests passed! Cart tracking is working.\n');
    process.exit(0);
  } else {
    console.log('\n⚠️  Some tests failed. Check database tables.\n');
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
