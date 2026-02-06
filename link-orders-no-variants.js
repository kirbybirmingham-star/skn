import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function linkOrdersWithoutVariants() {
  console.log('\n=== LINK ORDERS (VARIANT_ID NULLABLE) ===\n');

  try {
    const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268';

    // Step 1: Get products
    console.log('📍 Step 1: Getting vendor products...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, title, base_price')
      .eq('vendor_id', vendorId);

    if (productsError || !products || products.length === 0) {
      console.error('❌ Error:', productsError?.message || 'No products');
      return;
    }

    console.log(`✅ Found ${products.length} product(s)`);
    products.forEach(p => {
      console.log(`   - ${p.title}: $${(p.base_price / 100).toFixed(2)}`);
    });

    // Step 2: Get orders
    console.log('\n📍 Step 2: Getting orders...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, total_amount');

    if (ordersError || !orders || orders.length === 0) {
      console.error('❌ Error:', ordersError?.message || 'No orders');
      return;
    }

    console.log(`✅ Found ${orders.length} order(s)`);

    // Step 3: Link orders - variant_id can be NULL
    console.log('\n📍 Step 3: Linking orders to vendor (variant_id = NULL)...');

    const orderItems = orders.map((order, index) => {
      const product = products[index % products.length];
      return {
        order_id: order.id,
        product_id: product.id,
        vendor_id: vendorId,
        variant_id: null,  // NULL - variant may or may not exist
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
      console.error('❌ Insert error:', insertError.message);
      console.log('\n💡 If you get "violates foreign key constraint":');
      console.log('   Run this SQL in Supabase:');
      console.log(`   ALTER TABLE order_items DROP CONSTRAINT IF EXISTS order_items_variant_id_fkey;`);
      console.log(`   ALTER TABLE order_items ALTER COLUMN variant_id DROP NOT NULL;`);
      return;
    }

    console.log(`✅ Successfully linked ${inserted.length} orders!`);
    inserted.forEach((item, i) => {
      console.log(`   ${i + 1}. Order ${item.order_id.substring(0, 8)}: $${(item.total_price / 100).toFixed(2)}`);
    });

    // Step 4: Calculate dashboard metrics
    console.log('\n📍 Step 4: Calculating dashboard metrics...');

    const { data: vendorItems } = await supabase
      .from('order_items')
      .select('order_id, total_price')
      .eq('vendor_id', vendorId);

    if (!vendorItems || vendorItems.length === 0) {
      console.log('⚠️ No items linked');
      return;
    }

    // Get order statuses
    const orderIds = vendorItems.map(item => item.order_id);
    const { data: itemOrders } = await supabase
      .from('orders')
      .select('id, status')
      .in('id', orderIds);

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
    console.log(`   ✅ Total Items: ${vendorItems.length}`);
    console.log(`   ✅ Paid Orders: ${totalOrders}`);
    console.log(`   ✅ Total Revenue: $${(totalRevenue / 100).toFixed(2)}`);
    console.log(`   ✅ Average Order Value: $${(averageOrderValue / 100).toFixed(2)}`);
    console.log('\n✨ Dashboard should now show metrics!');

  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  process.exit(0);
}

linkOrdersWithoutVariants();
