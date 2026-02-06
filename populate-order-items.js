import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function populateOrderItems() {
  console.log('\n=== POPULATING ORDER_ITEMS TABLE ===\n');

  const vendorId = '93312eef-68f6-49b2-92ed-bcbeec83f268';

  try {
    // Step 1: Get existing orders
    console.log('📍 Step 1: Fetching orders...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, status, total_amount');

    if (ordersError) {
      console.error('❌ Error fetching orders:', ordersError.message);
      process.exit(1);
    }

    console.log(`✅ Found ${orders?.length || 0} orders`);

    // Step 2: Get products and create variants if needed
    console.log('\n📍 Step 2: Fetching vendor products...');
    const { data: products, error: productsError } = await supabase
      .from('products')
      .select('id, base_price')
      .eq('vendor_id', vendorId);

    if (productsError) {
      console.error('❌ Error fetching products:', productsError.message);
      process.exit(1);
    }

    console.log(`✅ Found ${products?.length || 0} products for vendor`);

    if (!products || products.length === 0) {
      console.error('❌ Vendor has no products - creating test product...');
      
      const { data: newProduct, error: prodError } = await supabase
        .from('products')
        .insert({
          vendor_id: vendorId,
          title: 'Test Product',
          slug: 'test-product-' + Date.now(),
          base_price: 2999,
          currency: 'USD',
          description: 'A test product for dashboard metrics',
          is_published: true
        })
        .select('id, base_price');

      if (prodError) {
        console.error('❌ Error creating product:', prodError.message);
        process.exit(1);
      }

      console.log('✅ Created test product:', newProduct[0].id);
      products.push(newProduct[0]);
    }

    // Create variants for products if they don't exist
    console.log('\n📍 Getting or creating variants...');
    const variants = [];
    
    for (const product of products) {
      // Try to get existing variant
      let { data: existingVariants } = await supabase
        .from('product_variants')
        .select('id')
        .eq('product_id', product.id)
        .limit(1);

      if (existingVariants && existingVariants.length > 0) {
        variants.push(existingVariants[0]);
        console.log(`✅ Found existing variant for product ${product.id.substring(0, 8)}`);
      } else {
        // Create a default variant
        const { data: newVariant, error: variantError } = await supabase
          .from('product_variants')
          .insert({
            product_id: product.id,
            name: 'Default',
            sku: 'DEFAULT-' + product.id.substring(0, 8)
          })
          .select('id');

        if (variantError) {
          console.error(`❌ Error creating variant for product ${product.id}:`, variantError.message);
          // Use a fallback - query to get any variant id format
          console.log('   Trying to fetch any variant...');
        } else if (newVariant && newVariant.length > 0) {
          variants.push(newVariant[0]);
          console.log(`✅ Created default variant for product ${product.id.substring(0, 8)}`);
        }
      }
    }

    if (variants.length === 0) {
      console.error('❌ Could not create or find variants - variants array is empty');
      process.exit(1);
    }

    // Step 3: Create order_items for paid/fulfilled orders
    console.log('\n📍 Step 3: Creating order_items...');
    
    let created = 0;
    let paidOrders = orders.filter(o => o.status === 'paid' || o.status === 'fulfilled');
    
    console.log(`Creating order_items for ${paidOrders.length} paid/fulfilled orders`);

    for (let i = 0; i < paidOrders.length; i++) {
      const order = paidOrders[i];
      const product = products[i % products.length];
      const variant = variants[i % variants.length];
      const quantity = 1;
      const unitPrice = order.total_amount || product.base_price || 2999;
      const totalPrice = unitPrice * quantity;

      const { data: inserted, error: insertError } = await supabase
        .from('order_items')
        .insert({
          order_id: order.id,
          product_id: product.id,
          variant_id: variant.id,
          vendor_id: vendorId,
          quantity: quantity,
          unit_price: unitPrice,
          total_price: totalPrice
        })
        .select();

      if (insertError) {
        console.error(`❌ Error creating order_item for order ${order.id}:`, insertError.message);
      } else {
        console.log(`✅ Created order_item for order ${order.id.substring(0, 8)}... (amount: $${(totalPrice / 100).toFixed(2)})`);
        created++;
      }
    }

    // Step 4: Verify
    console.log('\n📍 Step 4: Verifying...');
    const { data: verifyItems, error: verifyError } = await supabase
      .from('order_items')
      .select('*')
      .eq('vendor_id', vendorId);

    if (!verifyError && verifyItems) {
      console.log(`✅ Total order_items for vendor: ${verifyItems.length}`);
      
      const totalRevenue = verifyItems.reduce((sum, item) => sum + (item.total_price || 0), 0);
      console.log(`✅ Total revenue: $${(totalRevenue / 100).toFixed(2)}`);
      console.log(`✅ Total orders: ${verifyItems.length}`);
      console.log(`✅ Average order value: $${(totalRevenue / verifyItems.length / 100).toFixed(2)}`);
    }

    console.log('\n✅ ORDER_ITEMS POPULATION COMPLETE');
    console.log('Refresh your dashboard to see the metrics!');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

populateOrderItems();
