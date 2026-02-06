// Debug script to run on the server and trace the dashboard data flow
// This will help identify why the dashboard isn't populating data

import { supabase } from './server/supabaseClient.js';

async function debugDashboard() {
  console.log('\n=== DEBUG: VENDOR DASHBOARD DATA FLOW ===\n');

  try {
    // Step 1: Check if we have vendors
    console.log('📍 Step 1: Checking vendors table...');
    const { data: vendors, error: vendorError } = await supabase
      .from('vendors')
      .select('id, user_id, business_name, onboarding_status')
      .limit(3);

    if (vendorError) {
      console.error('❌ Error fetching vendors:', vendorError);
      return;
    }

    console.log(`✅ Found ${vendors?.length || 0} vendors`);
    if (vendors && vendors.length > 0) {
      vendors.forEach(v => {
        console.log(`   - ${v.business_name} (${v.id}): ${v.onboarding_status}`);
      });
    } else {
      console.log('⚠️ No vendors in database!');
      return;
    }

    // Step 2: Use first vendor to test
    const testVendor = vendors[0];
    console.log(`\n📍 Step 2: Testing with vendor: ${testVendor.business_name}`);

    // Step 3: Check order_items for this vendor
    console.log('\n📍 Step 3: Checking order_items table...');
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('order_id, vendor_id, total_price, product_id')
      .eq('vendor_id', testVendor.id);

    if (itemsError) {
      console.error('❌ Error fetching order_items:', itemsError);
      return;
    }

    console.log(`✅ Found ${orderItems?.length || 0} order items for vendor`);
    if (orderItems && orderItems.length > 0) {
      console.log('   Sample order_items:');
      orderItems.slice(0, 3).forEach(item => {
        console.log(`     - Order ${item.order_id}: $${item.total_price / 100} (Product: ${item.product_id})`);
      });
    } else {
      console.log('⚠️ No orders found - this is why dashboard shows 0!');
    }

    // Step 4: Check if orders exist
    console.log('\n📍 Step 4: Checking orders table (total)...');
    const { data: totalOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, created_at', { count: 'exact' })
      .limit(1);

    if (ordersError) {
      console.error('❌ Error fetching orders:', ordersError);
    } else {
      console.log(`✅ Total orders in system: ${totalOrders ? 'unknown (check database directly)' : 'unknown'}`);
    }

    // Step 5: Show table structure for order_items
    console.log('\n📍 Step 5: Sample order_items structure:');
    const { data: sampleItems } = await supabase
      .from('order_items')
      .select('*')
      .limit(1);

    if (sampleItems && sampleItems.length > 0) {
      console.log('   Columns:', Object.keys(sampleItems[0]));
      console.log('   Sample record:', sampleItems[0]);
    }

    // Step 6: Check if vendor_id is the right field
    console.log('\n📍 Step 6: Verifying vendor_id field exists...');
    const { error: checkError } = await supabase
      .from('order_items')
      .select('vendor_id')
      .limit(1);

    if (checkError) {
      console.error('❌ vendor_id field issue:', checkError.message);
    } else {
      console.log('✅ vendor_id field exists and is accessible');
    }

    console.log('\n=== END DEBUG ===\n');

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }

  process.exit(0);
}

debugDashboard();
