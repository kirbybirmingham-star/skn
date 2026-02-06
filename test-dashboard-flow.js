#!/usr/bin/env node

/**
 * Test the dashboard data flow by simulating what happens in the browser
 * This will help identify if:
 * 1. Vendor is being loaded correctly
 * 2. Dashboard API is being called
 * 3. Data is being returned
 */

async function testDashboardFlow() {
  console.log('\n=== SIMULATING BROWSER DASHBOARD FLOW ===\n');

  // Simulate step by step what the Dashboard component does

  console.log('📍 STEP 1: User authentication');
  console.log('   In browser: User logs in → SupabaseAuthContext gets user session');
  console.log('   Context calls: fetchVendor(user.id)');
  console.log('   API endpoint: GET /api/vendor/by-owner/:userId');
  console.log('   Expected: Returns vendor object with id field');
  
  // Let's test with a mock vendor ID since we can't authenticate
  const testVendorId = '00000000-0000-0000-0000-000000000001'; // We'll use this for testing

  console.log('\n📍 STEP 2: Dashboard component mounts');
  console.log('   Context has vendor object');
  console.log(`   Vendor ID: ${testVendorId}`);
  console.log('   useEffect triggers fetchDashboardData()');

  console.log('\n📍 STEP 3: getVendorDashboardData called');
  console.log(`   Calls: fetch('/api/dashboard/vendor/${testVendorId}')`);
  console.log('   Method: GET (no auth needed based on current code)');

  try {
    console.log('\n📍 STEP 4: Making actual API call...');
    const response = await fetch(`http://localhost:3001/api/dashboard/vendor/${testVendorId}`);
    
    console.log(`   Response status: ${response.status}`);
    
    if (response.ok) {
      const data = await response.json();
      console.log('   ✅ API returned data:', data);
      
      if (!data || Object.keys(data).length === 0) {
        console.log('   ⚠️ WARNING: Empty object returned - check if vendor exists');
      } else if (data.totalOrders === 0 && data.totalRevenue === 0) {
        console.log('   ⚠️ All zeros - vendor may have no orders or query is wrong');
      }
    } else {
      const text = await response.text();
      console.log(`   ❌ API error response: ${text}`);
    }
  } catch (err) {
    console.error('\n❌ Cannot reach API - is the server running?');
    console.error('   Error:', err.message);
    console.log('\n   To test, run:');
    console.log('   1. npm run dev  (in terminal 1)');
    console.log('   2. node test-dashboard-flow.js  (in terminal 2)');
  }

  console.log('\n📍 STEP 5: What the Dashboard component expects');
  console.log('   Expected shape:');
  console.log('   {');
  console.log('     totalRevenue: number (cents),');
  console.log('     totalOrders: number,');
  console.log('     averageOrderValue: number (cents),');
  console.log('     recentOrders?: array');
  console.log('   }');

  console.log('\n=== DIAGNOSTICS ===\n');
  console.log('If dashboard shows 0 for all metrics:');
  console.log('  ✓ Check: Do orders exist? (SELECT COUNT(*) FROM orders)');
  console.log('  ✓ Check: Do order_items exist? (SELECT COUNT(*) FROM order_items)');
  console.log('  ✓ Check: Does vendor have vendor_id in order_items?');
  console.log('  ✓ Check: Are order statuses "paid" or "fulfilled"?');
  console.log('  ✓ Check: API endpoint returns 0 or undefined?');

  console.log('\nIf dashboard is blank:');
  console.log('  ✓ Check: Is vendor ID being passed correctly?');
  console.log('  ✓ Check: Does the API call complete without errors?');
  console.log('  ✓ Check: Is dashboardData state being set?');
  console.log('  ✓ Check: Browser console for errors?');

  process.exit(0);
}

testDashboardFlow();
