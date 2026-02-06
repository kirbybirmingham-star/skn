import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function createLegacyVariants() {
  console.log('🔧 Creating legacy product variants...\n');

  try {
    // First, get the product we used in fix-incomplete-payments.js
    const { data: products, error: productError } = await supabase
      .from('products')
      .select('id')
      .limit(1);

    if (productError) {
      console.error('❌ Failed to fetch products:', productError);
      return;
    }

    if (!products || products.length === 0) {
      console.error('❌ No products found in database');
      return;
    }

    const productId = products[0].id;
    console.log(`Found product: ${productId}\n`);

    // Create 2 legacy variants (one for each incomplete payment)
    const variants = [
      {
        id: uuidv4(),
        product_id: productId,
        sku: 'LEGACY-001',
        name: 'Legacy Variant 1 (from PayPal)',
        price: 9999, // in cents
        metadata: { source: 'legacy-paypal', auto_created: true }
      },
      {
        id: uuidv4(),
        product_id: productId,
        sku: 'LEGACY-002',
        name: 'Legacy Variant 2 (from PayPal)',
        price: 9999, // in cents
        metadata: { source: 'legacy-paypal', auto_created: true }
      }
    ];

    const { data, error } = await supabase
      .from('product_variants')
      .insert(variants)
      .select();

    if (error) {
      console.error('❌ Failed to create variants:', error);
      return;
    }

    console.log('✅ Created variants:');
    data.forEach((v, i) => {
      console.log(`  [${i + 1}] ID: ${v.id}`);
      console.log(`      SKU: ${v.sku}`);
      console.log(`      Name: ${v.name}`);
    });

    // Save variant IDs for use in fix script
    console.log('\n📝 Variant IDs for fix-incomplete-payments.js:');
    data.forEach((v, i) => {
      console.log(`  Payment ${i + 1}: ${v.id}`);
    });

  } catch (err) {
    console.error('❌ Error:', err.message);
  }
}

createLegacyVariants();
