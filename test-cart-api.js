import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

(async () => {
  console.log('🧪 Testing Cart Item API\n');
  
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
  
  // Test 1: Call /api/cart/item/add
  console.log('\n[TEST 1] POST /api/cart/item/add');
  const addPayload = {
    customer_id: customerId,
    product_id: '550e8400-e29b-41d4-a716-446655440000',
    product_name: 'Test Product API',
    product_image: 'https://example.com/image.jpg',
    quantity: 1,
    price_cents: 5999,
    currency: 'USD',
    source: 'test'
  };
  
  try {
    const response = await fetch('http://localhost:3001/api/cart/item/add', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(addPayload)
    });
    
    const data = await response.json();
    console.log(`Status: ${response.status}`);
    if (response.ok) {
      console.log('✅ Success:', data);
    } else {
      console.log('❌ Error:', data);
    }
  } catch (err) {
    console.log('❌ Request failed:', err.message);
  }
  
  // Test 2: Query database
  console.log('\n[TEST 2] Checking database');
  const { data: items } = await supabase
    .from('cart_items')
    .select('*')
    .eq('customer_id', customerId)
    .order('created_at', { ascending: false })
    .limit(1);
  
  if (items && items.length > 0) {
    console.log('✅ Item found:', items[0].product_name);
  } else {
    console.log('❌ No items found in database');
  }
})();
