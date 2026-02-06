import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function fixIncompletePayments() {
  console.log('🔧 Fixing incomplete payments with variant handling...\n');

  try {
    // Fetch all payments
    const { data: payments, error: paymentError } = await supabase
      .from('payments')
      .select('*');

    if (paymentError) {
      console.error('❌ Failed to fetch payments:', paymentError);
      return;
    }

    if (!payments || payments.length === 0) {
      console.log('ℹ️  No payments found');
      return;
    }

    console.log(`Found ${payments.length} payments\n`);

    const errors = [];
    const variantCache = new Map(); // Cache product → variant mapping

    for (const payment of payments) {
      console.log(`Processing payment ${payment.id}...`);

      // Get the associated order
      const { data: orders, error: orderError } = await supabase
        .from('orders')
        .select('*')
        .eq('id', payment.order_id);

      if (orderError || !orders || orders.length === 0) {
        console.log(`  ⚠️  No order found for payment`);
        continue;
      }

      const order = orders[0];

      // Extract payment amount in cents
      const amountInCents = Math.round(payment.amount * 100);

      // Get product for this order (from first order_item if exists, or create default)
      let productId = null;
      
      const { data: existingItems } = await supabase
        .from('order_items')
        .select('product_id')
        .eq('order_id', order.id)
        .limit(1);

      if (existingItems && existingItems.length > 0) {
        productId = existingItems[0].product_id;
      } else {
        // Get first product in system
        const { data: products } = await supabase
          .from('products')
          .select('id')
          .limit(1);

        if (products && products.length > 0) {
          productId = products[0].id;
        } else {
          console.log(`  ❌ No products found in system`);
          errors.push({ payment_id: payment.id, error: 'No products found' });
          continue;
        }
      }

      let variantId = null;

      // Check cache first
      if (variantCache.has(productId)) {
        variantId = variantCache.get(productId);
      } else {
        // Check if product has variants
        const { data: variants } = await supabase
          .from('product_variants')
          .select('id')
          .eq('product_id', productId)
          .limit(1);

        if (variants && variants.length > 0) {
          variantId = variants[0].id;
        } else {
          // No variants exist - create original variant from base product
          console.log(`  [variant] Creating original variant from base product...`);
          
          const newVariantId = uuidv4();
          
          // Get product details to use for the original variant
          const { data: productData } = await supabase
            .from('products')
            .select('name, id')
            .eq('id', productId)
            .limit(1);
          
          if (!productData || productData.length === 0) {
            console.log(`  ❌ Could not fetch product details`);
            errors.push({ payment_id: payment.id, error: 'Product details not found' });
            continue;
          }
          
          const product = productData[0];
          
          const { error: variantError } = await supabase
            .from('product_variants')
            .insert({
              id: newVariantId,
              product_id: productId,
              sku: `${product.name.replace(/\s+/g, '-').toLowerCase()}-original`,
              name: product.name,
              price: amountInCents,
              metadata: {
                is_original: true,
                auto_created: true,
                source: 'legacy-payment-repair'
              }
            });

          if (variantError) {
            console.log(`  ❌ Failed to create original variant:`, variantError.message);
            errors.push({ payment_id: payment.id, error: variantError.message });
            continue;
          }

          variantId = newVariantId;
        }

        // Cache for future use
        variantCache.set(productId, variantId);
      }

      // Now fix the order_items for this order
      const { data: currentItems } = await supabase
        .from('order_items')
        .select('id')
        .eq('order_id', order.id);

      if (!currentItems || currentItems.length === 0) {
        // Create order item
        console.log(`  [4] Creating order item...`);
        const { error: itemError } = await supabase
          .from('order_items')
          .insert({
            id: uuidv4(),
            order_id: order.id,
            product_id: productId,
            variant_id: variantId,
            quantity: 1,
            unit_price: amountInCents,
            total_price: amountInCents,
            metadata: {
              auto_created: true,
              source: 'legacy-payment-repair'
            }
          });

        if (itemError) {
          console.log(`    ❌ Failed:`, itemError.message);
          errors.push({ 
            payment_id: payment.id, 
            error: itemError.message 
          });
        } else {
          console.log(`    ✅ Created`);
        }
      } else {
        // Update existing order items with variant_id if missing
        for (const item of currentItems) {
          const { error: updateError } = await supabase
            .from('order_items')
            .update({ variant_id: variantId })
            .eq('id', item.id);

          if (updateError) {
            console.log(`    ❌ Failed to update item:`, updateError.message);
            errors.push({ 
              payment_id: payment.id, 
              item_id: item.id,
              error: updateError.message 
            });
          }
        }
        console.log(`    ✅ Updated ${currentItems.length} item(s) with variant`);
      }

      console.log('');
    }

    // Print summary
    console.log('='.repeat(60));
    console.log('📊 REPAIR SUMMARY\n');
    console.log(`  Processed: ${payments.length}`);
    console.log(`  Errors: ${errors.length}`);

    if (errors.length > 0) {
      console.log('\n❌ Errors encountered:');
      errors.forEach(err => {
        console.log(`  -`, JSON.stringify(err));
      });
    }

    console.log('\n✅ Repair complete');

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

fixIncompletePayments();
