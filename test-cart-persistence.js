import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

const testCustomerId = '6f56dd2f-63b8-49d5-beef-b2376acfddaa';
const testProductId = '550e8400-e29b-41d4-a716-446655440000';

async function testCartPersistence() {
  console.log('🧪 CART PERSISTENCE TEST\n');
  console.log(`Testing with customer: ${testCustomerId}\n`);

  try {
    // Step 1: Create a cart session
    console.log('1️⃣ Creating cart session...');
    const { data: sessionData, error: sessionError } = await supabase
      .from('cart_sessions')
      .insert({
        customer_id: testCustomerId,
        items_count: 0,
        total_amount_cents: 0,
        currency: 'USD'
      })
      .select()
      .single();

    if (sessionError) {
      console.error('❌ Failed to create session:', sessionError.message);
      return;
    }

    const sessionId = sessionData.id;
    console.log(`✅ Session created: ${sessionId}\n`);

    // Step 2: Insert a cart item
    console.log('2️⃣ Inserting cart item...');
    const { data: itemData, error: itemError } = await supabase
      .from('cart_items')
      .insert({
        cart_session_id: sessionId,
        customer_id: testCustomerId,
        product_id: testProductId,
        product_name: 'Test Product',
        product_image: 'https://example.com/image.jpg',
        quantity: 2,
        price_cents: 2999,
        currency: 'USD',
        action: 'added',
        source: 'test_script',
        metadata: { test: true }
      })
      .select()
      .single();

    if (itemError) {
      console.error('❌ Failed to insert item:', itemError.message);
      console.error('Details:', itemError);
      return;
    }

    const itemId = itemData.id;
    console.log(`✅ Item created: ${itemId}\n`);

    // Step 3: Verify item was saved
    console.log('3️⃣ Verifying item in database...');
    const { data: verifyData, error: verifyError } = await supabase
      .from('cart_items')
      .select('*')
      .eq('id', itemId)
      .single();

    if (verifyError) {
      console.error('❌ Failed to verify item:', verifyError.message);
      return;
    }

    console.log(`✅ Item verified in database:`);
    console.log(`   - ID: ${verifyData.id}`);
    console.log(`   - Product: ${verifyData.product_name}`);
    console.log(`   - Quantity: ${verifyData.quantity}`);
    console.log(`   - Price: $${(verifyData.price_cents / 100).toFixed(2)}\n`);

    // Step 4: Query all items for customer
    console.log('4️⃣ Fetching all cart items for customer...');
    const { data: allItems, error: allError } = await supabase
      .from('cart_items')
      .select('*')
      .eq('customer_id', testCustomerId)
      .order('created_at', { ascending: false });

    if (allError) {
      console.error('❌ Failed to fetch items:', allError.message);
      return;
    }

    console.log(`✅ Found ${allItems.length} item(s) in database`);
    allItems.forEach((item, idx) => {
      console.log(`   ${idx + 1}. ${item.product_name} (qty: ${item.quantity})`);
    });

    console.log('\n✅ ✅ ✅ CART PERSISTENCE TEST PASSED ✅ ✅ ✅\n');
    console.log('Summary:');
    console.log('  ✓ Cart session created successfully');
    console.log('  ✓ Cart item inserted successfully');
    console.log('  ✓ Cart item verified in database');
    console.log('  ✓ All items retrievable by customer');

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
    console.error('Stack:', error.stack);
  }
}

testCartPersistence();
