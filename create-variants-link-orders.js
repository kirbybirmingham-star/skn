import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createVariantsAndLinkOrders() {
  console.log('\n=== CREATE VARIANTS AND LINK ORDERS ===\n');

  try {
    const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268'; // Fashion Forward Store
    
    // Get products for vendor
    console.log('📍 Step 1: Getting products...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, title, base_price')
      .eq('vendor_id', vendorId)
      .limit(3);

    if (productsError) {
      console.error('❌ Error:', productsError.message);
      return;
    }

    if (!products || products.length === 0) {
      console.error('❌ No products found');
      return;
    }

    console.log(`✅ Found ${products.length} product(s)`);

    // Create variants for products that don't have them
    console.log('\n📍 Step 2: Creating variants for products...');
    const productVariants = {};
    
    for (const product of products) {
      // Check if variant exists
      const { data: existing } = await supabase
        .from('product_variants')
        .select('id')
        .eq('product_id', product.id)
        .limit(1);

      if (existing && existing.length > 0) {
        productVariants[product.id] = existing[0].id;
        console.log(`   ✅ ${product.title}: Using existing variant`);
      } else {
        // Create new variant
        const variantId = crypto.randomUUID();
        const { error: insertError } = await supabase
          .from('product_variants')
          .insert({
            id: variantId,
            product_id: product.id,
            sku: `${product.id.substring(0, 8)}-default`,
            price: product.base_price,
            quantity: 999
          });

        if (insertError) {
          console.log(`   ❌ ${product.title}: ${insertError.message}`);
        } else {
          productVariants[product.id] = variantId;
          console.log(`   ✅ ${product.title}: Created variant`);
        }
      }
    }

    // Get paid orders
    console.log('\n📍 Step 3: Getting paid orders...');
    const { data: paidOrders } = await supabase
      .from('orders')
      .select('id, total_amount')
      .eq('status', 'paid')
      .limit(3);

    if (!paidOrders || paidOrders.length === 0) {
      console.error('❌ No paid orders found');
      return;
    }

    console.log(`✅ Found ${paidOrders.length} paid order(s)`);

    // Create order_items
    console.log('\n📍 Step 4: Creating order_items...');
    let successCount = 0;

    for (let i = 0; i < paidOrders.length; i++) {
      const order = paidOrders[i];
      const product = products[i % products.length];
      const variantId = productVariants[product.id];

      if (!variantId) {
        console.log(`   ⚠️  Order ${order.id.substring(0, 8)}: No variant`);
        continue;
      }

      const { error: insertError } = await supabase
        .from('order_items')
        .insert({
          id: crypto.randomUUID(),
          order_id: order.id,
          product_id: product.id,
          variant_id: variantId,
          vendor_id: vendorId,
          quantity: 1,
          unit_price: product.base_price,
          total_price: product.base_price
        });

      if (insertError) {
        console.log(`   ❌ Order ${order.id.substring(0, 8)}: ${insertError.message}`);
      } else {
        console.log(`   ✅ Order ${order.id.substring(0, 8)}: Linked ($${(product.base_price / 100).toFixed(2)})`);
        successCount++;
      }
    }

    console.log(`\n✅ Created ${successCount} order_items!`);

    // Verify revenue
    console.log('\n📍 Step 5: Verifying revenue...');
    const { data: items } = await supabase
      .from('order_items')
      .select('total_price')
      .eq('vendor_id', vendorId);

    if (items) {
      const totalRevenue = items.reduce((sum, item) => sum + item.total_price, 0);
      console.log(`💰 Vendor total revenue: $${(totalRevenue / 100).toFixed(2)}`);
      console.log(`📦 Total order items: ${items.length}`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

createVariantsAndLinkOrders();
