import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('🔍 Testing cart item insertion...\n');
  
  // Get a real customer ID
  const { data: profiles } = await supabase
    .from('profiles')
    .select('id')
    .limit(1);
  
  if (!profiles || profiles.length === 0) {
    console.log('❌ No customers found');
    return;
  }
  
  const customerId = profiles[0].id;
  console.log('Using customer:', customerId);
  
  // Create a cart session first
  console.log('\n[1/3] Creating cart session...');
  const { data: session, error: sessionError } = await supabase
    .from('cart_sessions')
    .insert({
      customer_id: customerId,
      items_count: 1,
      total_amount_cents: 9999,
      currency: 'USD'
    })
    .select()
    .single();
  
  if (sessionError) {
    console.log('❌ Session error:', sessionError.message);
    return;
  }
  
  console.log('✅ Session created:', session.id);
  
  // Try to insert a cart item
  console.log('\n[2/3] Inserting cart item...');
  const { data: item, error: itemError } = await supabase
    .from('cart_items')
    .insert({
      cart_session_id: session.id,
      customer_id: customerId,
      product_id: '550e8400-e29b-41d4-a716-446655440000', // fake UUID
      product_name: 'Test Product',
      product_image: 'https://example.com/image.jpg',
      quantity: 1,
      price_cents: 9999,
      currency: 'USD',
      action: 'added',
      source: 'test'
    })
    .select()
    .single();
  
  if (itemError) {
    console.log('❌ Item error:', itemError.message);
    console.log('Error details:', itemError);
    return;
  }
  
  console.log('✅ Item inserted:', item.id);
  
  // Verify both records exist
  console.log('\n[3/3] Verifying data...');
  const { data: itemsCount } = await supabase
    .from('cart_items')
    .select('*', { count: 'exact' })
    .eq('customer_id', customerId);
  
  console.log(`✅ Found ${itemsCount?.length || 0} items for customer`);
  
  console.log('\n🎉 All tests passed!');
})();
