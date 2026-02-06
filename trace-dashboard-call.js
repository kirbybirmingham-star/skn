import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabaseUrl = process.env.VITE_SUPABASE_URL || process.env.SUPABASE_URL;
const supabaseKey = process.env.VITE_SUPABASE_ANON_KEY || process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function traceVendorDashboard() {
  console.log('\n=== TRACING VENDOR DASHBOARD DATA FLOW ===\n');

  try {
    // Step 1: Get a sample vendor
    console.log('📍 Step 1: Fetching vendors...');
    const { data: vendors, error: vendorError } = await supabase
      .from('vendors')
      .select('id, user_id, business_name, onboarding_status')
      .limit(1);

    if (vendorError) {
      console.error('❌ Error fetching vendors:', vendorError.message);
      return;
    }

    if (!vendors || vendors.length === 0) {
      console.log('⚠️ No vendors found');
      return;
    }

    const vendor = vendors[0];
    console.log(`✅ Found vendor: ${vendor.business_name} (ID: ${vendor.id})`);
    console.log(`   User ID: ${vendor.user_id}`);
    console.log(`   Status: ${vendor.onboarding_status}`);

    // Step 2: Get order_items for this vendor
    console.log('\n📍 Step 2: Fetching order_items for vendor...');
    const { data: orderItems, error: orderItemsError } = await supabase
      .from('order_items')
      .select('order_id, vendor_id, total_price')
      .eq('vendor_id', vendor.id);

    if (orderItemsError) {
      console.error('❌ Error fetching order_items:', orderItemsError.message);
      return;
    }

    console.log(`✅ Found ${orderItems?.length || 0} order items`);
    if (orderItems && orderItems.length > 0) {
      console.log('   Sample:', orderItems.slice(0, 2));
    }

    if (!orderItems || orderItems.length === 0) {
      console.log('⚠️ No orders for this vendor - dashboard will show 0 values');
      return;
    }

    // Step 3: Get unique order IDs
    const orderIds = [...new Set(orderItems.map(item => item.order_id))];
    console.log(`\n📍 Step 3: Unique order IDs: ${orderIds.length}`);
    console.log('   Sample IDs:', orderIds.slice(0, 3));

    // Step 4: Get order details
    console.log('\n📍 Step 4: Fetching order details...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, user_id, total_amount')
      .in('id', orderIds);

    if (ordersError) {
      console.error('❌ Error fetching orders:', ordersError.message);
      return;
    }

    console.log(`✅ Found ${orders?.length || 0} orders`);
    if (orders && orders.length > 0) {
      console.log('   Order statuses:', orders.map(o => `${o.status}`).join(', '));
    }

    // Step 5: Calculate metrics (same logic as dashboard.js)
    const paidOrderIds = new Set(
      (orders || [])
        .filter(order => order.status === 'paid' || order.status === 'fulfilled')
        .map(order => order.id)
    );

    console.log(`\n📍 Step 5: Paid/Fulfilled orders: ${paidOrderIds.size}`);

    const totalRevenue = orderItems
      .filter(item => paidOrderIds.has(item.order_id))
      .reduce((acc, item) => acc + (item.total_price || 0), 0);

    const totalOrders = paidOrderIds.size;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    console.log('\n📊 DASHBOARD METRICS:');
    console.log(`   Total Revenue: $${(totalRevenue / 100).toFixed(2)}`);
    console.log(`   Total Orders: ${totalOrders}`);
    console.log(`   Average Order Value: $${(averageOrderValue / 100).toFixed(2)}`);

    // Step 6: Simulate the API call
    console.log('\n📍 Step 6: Testing actual API endpoint...');
    try {
      const response = await fetch(`http://localhost:3001/api/dashboard/vendor/${vendor.id}`);
      if (response.ok) {
        const apiData = await response.json();
        console.log('✅ API Response:', apiData);
        
        // Compare with what we calculated
        console.log('\n📊 COMPARISON:');
        console.log(`   Calculated Revenue: $${(totalRevenue / 100).toFixed(2)}`);
        console.log(`   API Revenue: $${apiData.totalRevenue}`);
        console.log(`   Match: ${Math.abs(totalRevenue / 100 - apiData.totalRevenue) < 0.01 ? '✅' : '❌'}`);
      } else {
        console.error('❌ API returned status:', response.status);
        const text = await response.text();
        console.error('   Response:', text);
      }
    } catch (err) {
      console.error('❌ Could not call API (server may not be running):', err.message);
      console.log('   Make sure to run: npm run dev');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error);
  }
}

traceVendorDashboard();
