import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function repopulateOrderItems() {
  console.log('\n=== REPOPULATE ORDER_ITEMS TABLE ===\n');

  try {
    const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268';

    // Step 1: Clear existing order_items for this vendor
    console.log('📍 Step 1: Clearing existing order_items for vendor...');
    const { error: deleteError } = await supabase
      .from('order_items')
      .delete()
      .eq('vendor_id', vendorId);

    if (deleteError) {
      console.error('❌ Error deleting:', deleteError.message);
      return;
    }
    console.log('✅ Cleared existing order_items');

    // Step 2: Get vendor's products
    console.log('\n📍 Step 2: Getting vendor products...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, title, base_price')
      .eq('vendor_id', vendorId);

    if (productsError || !products || products.length === 0) {
      console.error('❌ Error:', productsError?.message || 'No products');
      return;
    }

    console.log(`✅ Found ${products.length} product(s):`);
    products.forEach(p => {
      console.log(`   - ${p.title}: $${(p.base_price / 100).toFixed(2)}`);
    });

    // Step 3: Get all orders
    console.log('\n📍 Step 3: Getting all orders...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, total_amount');

    if (ordersError || !orders || orders.length === 0) {
      console.error('❌ Error:', ordersError?.message || 'No orders');
      return;
    }

    console.log(`✅ Found ${orders.length} order(s):`);
    orders.forEach(o => {
      console.log(`   - ${o.id.substring(0, 8)}: $${(o.total_amount / 100).toFixed(2)} (${o.status})`);
    });

    // Step 4: Create new order_items (variant_id = NULL)
    console.log('\n📍 Step 4: Creating new order_items records...');
    console.log('   variant_id = NULL (no variants required)\n');

    const orderItems = orders.map((order, index) => {
      const product = products[index % products.length];
      return {
        order_id: order.id,
        product_id: product.id,
        vendor_id: vendorId,
        variant_id: null,  // NULL - variants optional
        quantity: 1,
        unit_price: product.base_price,
        total_price: product.base_price
      };
    });

    const { data: inserted, error: insertError } = await supabase
      .from('order_items')
      .insert(orderItems)
      .select('order_id, product_id, total_price');

    if (insertError) {
      console.error('❌ Error inserting:', insertError.message);
      return;
    }

    console.log(`✅ Successfully created ${inserted.length} order_items:`);
    inserted.forEach((item, i) => {
      console.log(`   ${i + 1}. Order ${item.order_id.substring(0, 8)}: $${(item.total_price / 100).toFixed(2)}`);
    });

    // Step 5: Verify dashboard metrics
    console.log('\n📍 Step 5: Verifying dashboard metrics...');

    const { data: vendorItems } = await supabase
      .from('order_items')
      .select('order_id, total_price')
      .eq('vendor_id', vendorId);

    const { data: itemOrders } = await supabase
      .from('orders')
      .select('id, status')
      .in('id', vendorItems.map(item => item.order_id));

    const paidOrderIds = new Set(
      (itemOrders || [])
        .filter(o => o.status === 'paid' || o.status === 'fulfilled')
        .map(o => o.id)
    );

    const totalRevenue = vendorItems
      .filter(item => paidOrderIds.has(item.order_id))
      .reduce((acc, item) => acc + (item.total_price || 0), 0);

    const totalOrders = paidOrderIds.size;
    const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

    console.log('\n📊 DASHBOARD METRICS:');
    console.log(`   Total Items: ${vendorItems.length}`);
    console.log(`   Paid Orders: ${totalOrders}`);
    console.log(`   Total Revenue: $${(totalRevenue / 100).toFixed(2)}`);
    console.log(`   Average Order Value: $${(averageOrderValue / 100).toFixed(2)}`);

    console.log('\n✨ Order_items table repopulated! Refresh dashboard to see metrics.');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  process.exit(0);
}

repopulateOrderItems();
