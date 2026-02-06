import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';

dotenv.config();

const supabase = createClient(
  process.env.VITE_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function verifyOrders() {
  console.log('\n=== VERIFYING ORDERS IN DATABASE ===\n');

  try {
    // Get all orders
    console.log('📍 Checking orders table...');
    const { data: orders, error: ordersError } = await supabase
      .from('orders')
      .select('id, user_id, status, total_amount, currency, created_at')
      .order('created_at', { ascending: false });

    if (ordersError) {
      console.error('❌ Error fetching orders:', ordersError.message);
      return;
    }

    console.log(`✅ Found ${orders?.length || 0} orders\n`);

    if (orders && orders.length > 0) {
      console.log('📋 ORDERS:');
      orders.forEach((order, idx) => {
        console.log(`\n  ${idx + 1}. Order ID: ${order.id}`);
        console.log(`     User ID: ${order.user_id}`);
        console.log(`     Status: ${order.status}`);
        console.log(`     Amount: $${(order.total_amount / 100).toFixed(2)} ${order.currency}`);
        console.log(`     Created: ${order.created_at}`);
      });
    }

    // Get order_items
    console.log('\n\n📍 Checking order_items table...');
    const { data: orderItems, error: itemsError } = await supabase
      .from('order_items')
      .select('id, order_id, vendor_id, product_id, variant_id, quantity, unit_price, total_price');

    if (itemsError) {
      console.error('❌ Error fetching order_items:', itemsError.message);
      return;
    }

    console.log(`✅ Found ${orderItems?.length || 0} order items\n`);

    if (orderItems && orderItems.length > 0) {
      console.log('📦 ORDER ITEMS:');
      orderItems.forEach((item, idx) => {
        console.log(`\n  ${idx + 1}. Order Item ID: ${item.id}`);
        console.log(`     Order ID: ${item.order_id}`);
        console.log(`     Vendor ID: ${item.vendor_id}`);
        console.log(`     Product ID: ${item.product_id}`);
        console.log(`     Variant ID: ${item.variant_id}`);
        console.log(`     Quantity: ${item.quantity}`);
        console.log(`     Unit Price: $${(item.unit_price / 100).toFixed(2)}`);
        console.log(`     Total Price: $${(item.total_price / 100).toFixed(2)}`);
      });
    }

    // Summary
    console.log('\n\n📊 SUMMARY:');
    console.log(`  Total Orders: ${orders?.length || 0}`);
    console.log(`  Total Order Items: ${orderItems?.length || 0}`);
    
    if (orders && orderItems) {
      const linkedOrders = new Set(orderItems.map(item => item.order_id));
      console.log(`  Orders with Items: ${linkedOrders.size}`);
      console.log(`  Orphaned Orders: ${orders.length - linkedOrders.size}`);
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message);
  }

  process.exit(0);
}

verifyOrders();
