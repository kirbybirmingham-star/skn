import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function linkOrdersToVendor() {
  console.log('\n=== LINKING ORDERS TO VENDOR (CREATE ORDER_ITEMS) ===\n');
  console.log('Note: Base product acts as the base variant\n');

  try {
    const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268'; // Fashion Forward Store
    
    // Get products from this vendor
    console.log('📍 Step 1: Finding products for vendor...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, title, base_price')
      .eq('vendor_id', vendorId);

    if (productsError) {
      console.error('❌ Error fetching products:', productsError.message);
      return;
    }

    if (!products || products.length === 0) {
      console.error('❌ No products found for vendor');
      return;
    }

    console.log(`✅ Found ${products.length} products:`);
    products.forEach((p, i) => {
      console.log(`   ${i + 1}. ${p.title} (ID: ${p.id}) - $${(p.base_price / 100).toFixed(2)}`);
    });

    // Get all orders
    console.log('\n📍 Step 2: Getting all orders...');
    const { data: allOrders, error: ordersError } = await supabase
      .from('orders')
      .select('id, total_amount, status');

    if (ordersError) {
      console.error('❌ Error fetching orders:', ordersError.message);
      return;
    }

    console.log(`✅ Found ${allOrders.length} orders`);
    allOrders.forEach(o => {
      console.log(`   - ${o.id.substring(0, 8)}: $${(o.total_amount / 100).toFixed(2)} (${o.status})`);
    });

    // Link orders to vendor using products
    console.log(`\n📍 Step 3: Linking orders to vendor's products...`);
    console.log(`   Using base product as variant_id (base product = base variant)\n`);

    let successCount = 0;
    for (let i = 0; i < allOrders.length; i++) {
      const order = allOrders[i];
      const product = products[i % products.length]; // Cycle through products

      // Use product ID as variant_id (base product IS the base variant)
      const { error: insertError } = await supabase
        .from('order_items')
        .insert({
          order_id: order.id,
          product_id: product.id,
          variant_id: product.id, // BASE PRODUCT = BASE VARIANT
          vendor_id: vendorId,
          quantity: 1,
          unit_price: product.base_price,
          total_price: product.base_price
        });

      if (insertError) {
        console.log(`❌ Order ${order.id.substring(0, 8)}: ${insertError.message}`);
      } else {
        console.log(`✅ Order ${order.id.substring(0, 8)}: Linked to ${product.title} (variant: ${product.id.substring(0, 8)})`);
        successCount++;
      }
    }

    console.log(`\n🎉 Successfully created ${successCount}/${allOrders.length} order_items records!`);

    // Verify and calculate metrics
    console.log('\n📍 Step 4: Verifying and calculating dashboard metrics...');
    const { data: allItems, error: verifyError } = await supabase
      .from('order_items')
      .select('order_id, product_id, variant_id, vendor_id, total_price')
      .eq('vendor_id', vendorId);

    if (verifyError) {
      console.error('❌ Verification error:', verifyError.message);
    } else {
      console.log(`✅ Total order_items for vendor: ${allItems?.length || 0}\n`);
      
      // Get orders linked to these items
      const orderIds = allItems.map(item => item.order_id);
      const { data: linkedOrders } = await supabase
        .from('orders')
        .select('id, status')
        .in('id', orderIds);

      const paidOrderIds = new Set(
        (linkedOrders || [])
          .filter(o => o.status === 'paid' || o.status === 'fulfilled')
          .map(o => o.id)
      );

      const totalRevenue = allItems
        .filter(item => paidOrderIds.has(item.order_id))
        .reduce((acc, item) => acc + (item.total_price || 0), 0);

      const totalOrders = paidOrderIds.size;
      const averageOrderValue = totalOrders > 0 ? totalRevenue / totalOrders : 0;

      console.log('📊 DASHBOARD METRICS:');
      console.log(`   Total Revenue: $${(totalRevenue / 100).toFixed(2)}`);
      console.log(`   Total Orders: ${totalOrders}`);
      console.log(`   Average Order Value: $${(averageOrderValue / 100).toFixed(2)}`);
      console.log('\n✅ Refresh dashboard to see updated metrics!');
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

linkOrdersToVendor();
