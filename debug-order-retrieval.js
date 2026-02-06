import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268';

async function debugOrders() {
  console.log('\n=== DEBUGGING ORDER RETRIEVAL ===\n');
  console.log('Vendor ID:', vendorId);

  try {
    // Step 1: Check all order_items
    console.log('\n📍 Step 1: All order_items in database...');
    const { data: allItems, error: allError } = await supabase
      .from('order_items')
      .select('*');

    if (allError) {
      console.error('❌ Error:', allError.message);
    } else {
      console.log(`✅ Total order_items in database: ${allItems?.length || 0}`);
      if (allItems && allItems.length > 0) {
        console.log('\nSample order_items (first 5):');
        allItems.slice(0, 5).forEach((item, i) => {
          console.log(`  ${i + 1}. order_id=${item.order_id}, vendor_id=${item.vendor_id}, product_id=${item.product_id}, total_price=${item.total_price}`);
        });
      }
    }

    // Step 2: Try direct query for vendor
    console.log(`\n📍 Step 2: Query order_items for vendor ${vendorId}...`);
    const { data: vendorItems, error: vendorError } = await supabase
      .from('order_items')
      .select('*')
      .eq('vendor_id', vendorId);

    if (vendorError) {
      console.error('❌ Error:', vendorError.message);
    } else {
      console.log(`✅ Found ${vendorItems?.length || 0} order_items for vendor`);
      if (vendorItems && vendorItems.length > 0) {
        vendorItems.forEach((item, i) => {
          console.log(`  ${i + 1}. order_id=${item.order_id}, price=${item.total_price}`);
        });
      }
    }

    // Step 3: Check all vendors and their orders
    console.log('\n📍 Step 3: All vendors with order_items...');
    const { data: vendors, error: vendorListError } = await supabase
      .from('vendors')
      .select('id, name');

    if (!vendorListError && vendors) {
      for (const vendor of vendors.slice(0, 3)) {
        const { data: items } = await supabase
          .from('order_items')
          .select('id')
          .eq('vendor_id', vendor.id);
        console.log(`  ${vendor.name}: ${items?.length || 0} orders`);
      }
    }

    // Step 4: Check orders table
    console.log('\n📍 Step 4: All orders in database...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, user_id, total_amount');

    if (ordersError) {
      console.error('❌ Error:', ordersError.message);
    } else {
      console.log(`✅ Total orders: ${orders?.length || 0}`);
      if (orders && orders.length > 0) {
        console.log('\nOrders:');
        orders.forEach((o, i) => {
          console.log(`  ${i + 1}. id=${o.id}, status=${o.status}, amount=${o.total_amount}`);
        });
      }
    }

    // Step 5: Check if vendor_id values are NULL or wrong format
    console.log('\n📍 Step 5: Checking vendor_id values in order_items...');
    const { data: vendorIdCheck, error: checkError } = await supabase
      .from('order_items')
      .select('vendor_id')
      .limit(10);

    if (!checkError && vendorIdCheck) {
      const unique = [...new Set(vendorIdCheck.map(x => x.vendor_id))];
      console.log(`✅ Unique vendor_id values in order_items: ${unique.length}`);
      unique.forEach(vid => {
        console.log(`  - ${vid}`);
      });
    }

    // Step 6: Try different query formats
    console.log(`\n📍 Step 6: Trying different query methods for vendor ${vendorId.substring(0, 8)}...`);
    
    // Method 1: Direct match
    const { data: m1, error: e1 } = await supabase
      .from('order_items')
      .select('id, vendor_id, order_id')
      .eq('vendor_id', vendorId);
    console.log(`  Method 1 (direct eq): ${m1?.length || 0} results`);

    // Method 2: Filter function
    const { data: m2, error: e2 } = await supabase
      .from('order_items')
      .select('id, vendor_id, order_id')
      .filter('vendor_id', 'eq', vendorId);
    console.log(`  Method 2 (filter): ${m2?.length || 0} results`);

    // Method 3: Get all and check locally
    const { data: m3, error: e3 } = await supabase
      .from('order_items')
      .select('id, vendor_id, order_id');
    const m3match = m3?.filter(x => x.vendor_id === vendorId) || [];
    console.log(`  Method 3 (get all, filter locally): ${m3match.length} results`);

    // Step 7: Look for orders by user
    console.log(`\n📍 Step 7: Check orders for the vendor owner (user 81972ecf...)...`);
    const { data: userOrders, error: uoError } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', '81972ecf-707d-4d30-a3c1-cff5a27b9b61');

    if (!uoError && userOrders) {
      console.log(`✅ Found ${userOrders.length} orders for vendor owner`);
      userOrders.forEach((o, i) => {
        console.log(`  ${i + 1}. ${o.id}: ${o.status}`);
      });
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

debugOrders();
