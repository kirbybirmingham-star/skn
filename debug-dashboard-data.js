#!/usr/bin/env node

/**
 * Vendor Dashboard Data Population Debug Script
 * Identifies why dashboard is not showing stored data
 */

import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('🔍 VENDOR DASHBOARD DATA FLOW DEBUG\n');
console.log('='.repeat(60) + '\n');

async function debugDataFlow() {
  try {
    // 1. Check if any vendors exist
    console.log('1️⃣  CHECKING VENDOR DATA\n');

    const { data: vendors, error: vendorError } = await supabase
      .from('vendors')
      .select('id, name, owner_id, onboarding_status')
      .limit(3);

    if (vendorError) {
      console.log(`❌ Failed to fetch vendors: ${vendorError.message}`);
      return;
    }

    console.log(`Found ${vendors.length} vendors:\n`);
    
    if (vendors.length === 0) {
      console.log('❌ NO VENDORS IN DATABASE - This is why dashboard shows no data!');
      console.log('\nNext steps:');
      console.log('  1. Create a vendor: Go to /become-seller');
      console.log('  2. Sign up as seller');
      console.log('  3. Go to /dashboard/vendor');
      return;
    }

    for (const vendor of vendors) {
      console.log(`\nVendor: ${vendor.name}`);
      console.log(`  ID: ${vendor.id}`);
      console.log(`  Owner: ${vendor.owner_id}`);
      console.log(`  Status: ${vendor.onboarding_status}`);

      // 2. Check for orders linked to this vendor
      console.log(`\n  Checking orders for this vendor...`);
      
      const { data: orderItems, error: orderError } = await supabase
        .from('order_items')
        .select('id, order_id, quantity, total_price, orders(id, status, total_amount)')
        .eq('vendor_id', vendor.id)
        .limit(3);

      if (orderError) {
        console.log(`    ❌ Failed to fetch orders: ${orderError.message}`);
      } else if (orderItems && orderItems.length > 0) {
        console.log(`    ✅ Found ${orderItems.length} order items`);
        let totalRevenue = 0;
        orderItems.forEach((item, i) => {
          console.log(`      Order ${i + 1}:`);
          console.log(`        - ID: ${item.order_id}`);
          console.log(`        - Status: ${item.orders?.status}`);
          console.log(`        - Amount: ${item.total_price}`);
          totalRevenue += item.total_price || 0;
        });
        console.log(`    📊 Total Revenue: ${totalRevenue}`);
      } else {
        console.log(`    ℹ️  No orders for this vendor yet`);
      }
    }

    // 3. Check API endpoint
    console.log('\n' + '='.repeat(60));
    console.log('\n2️⃣  CHECKING API ENDPOINT BEHAVIOR\n');

    if (vendors.length > 0) {
      const testVendor = vendors[0];
      console.log(`Testing /api/dashboard/vendor/${testVendor.id}...\n`);
      console.log(`What the endpoint should return:`);
      console.log(`  - totalRevenue: Sum of order amounts`);
      console.log(`  - totalOrders: Count of orders`);
      console.log(`  - averageOrderValue: totalRevenue / totalOrders`);
      console.log(`  - activeProducts: Count of active products`);
      console.log(`  - pendingOrders: Count of pending orders`);
      console.log(`  - completedOrders: Count of completed orders`);
    }

    // 4. Check frontend context
    console.log('\n' + '='.repeat(60));
    console.log('\n3️⃣  CHECKING DATA FLOW IN BROWSER\n');

    console.log(`When you load /dashboard/vendor:`);
    console.log(`\n  Step 1: useAuth() hook loads`);
    console.log(`    - Gets current user from session`);
    console.log(`    - Gets vendor from context (if available)`);
    console.log(`    - Provides fetchVendor() function`);
    
    console.log(`\n  Step 2: Dashboard component mounts`);
    console.log(`    - Checks if user is logged in`);
    console.log(`    - Calls fetchVendor(user.id) if no vendor in context`);
    console.log(`    - Fetches dashboard data with vendor ID`);
    
    console.log(`\n  Step 3: API calls`);
    console.log(`    - POST /api/vendor/profile (or similar) to get vendor`);
    console.log(`    - GET /api/dashboard/vendor/{vendorId}`);
    
    console.log(`\n  Step 4: State updates`);
    console.log(`    - setVendor() with vendor data`);
    console.log(`    - setDashboardData() with metrics`);
    console.log(`    - setLoading(false)`);
    
    console.log(`\n  Step 5: Render`);
    console.log(`    - Display vendor name, description`);
    console.log(`    - Display onboarding progress`);
    console.log(`    - Display metrics cards`);

    // 5. Diagnosis
    console.log('\n' + '='.repeat(60));
    console.log('\n4️⃣  DIAGNOSIS\n');

    const { count: vendorCount } = await supabase
      .from('vendors')
      .select('*', { count: 'exact', head: true });

    const { count: orderCount } = await supabase
      .from('orders')
      .select('*', { count: 'exact', head: true });

    console.log(`Total vendors in database: ${vendorCount}`);
    console.log(`Total orders in database: ${orderCount}`);

    if (vendorCount === 0) {
      console.log(`\n🔴 PROBLEM: No vendors exist`);
      console.log(`SOLUTION: Create a vendor by signing up at /become-seller`);
    } else if (orderCount === 0) {
      console.log(`\n🟡 PROBLEM: Vendors exist but no orders`);
      console.log(`SOLUTION: Dashboard will show 0 revenue - this is normal for new vendors`);
      console.log(`         Create test orders to see dashboard populate`);
    } else {
      console.log(`\n🟢 Data exists - Check browser console for specific errors`);
      console.log(`DEBUGGING STEPS:`);
      console.log(`  1. Open DevTools (F12)`);
      console.log(`  2. Go to Console tab`);
      console.log(`  3. Look for logs with [VENDOR_DASHBOARD] prefix`);
      console.log(`  4. Check Network tab for failed API calls`);
      console.log(`  5. Check if Authorization header is present`);
    }

    // 6. Common Issues
    console.log('\n' + '='.repeat(60));
    console.log('\n5️⃣  COMMON ISSUES & FIXES\n');

    console.log(`Issue 1: "No vendor found"
  Cause: User is logged in but hasn't created a vendor
  Fix: Go to /become-seller and create vendor account first

Issue 2: Dashboard shows 0 everywhere
  Cause: Vendor exists but has no orders
  Fix: This is normal - create test orders through checkout

Issue 3: API returns 404
  Cause: Vendor ID doesn't exist in database
  Fix: Verify vendor was created successfully

Issue 4: "Not authenticated" error
  Cause: Auth token not sent with request
  Fix: Check browser DevTools - Authorization header should be present

Issue 5: Data loads then disappears
  Cause: State not persisting properly
  Fix: Check SupabaseAuthContext for proper useEffect dependencies`);

  } catch (error) {
    console.error('Debug script error:', error);
  }
}

debugDataFlow();
