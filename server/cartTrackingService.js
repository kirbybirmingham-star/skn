/**
 * Cart Tracking Service
 * Handles logging of all cart items to database
 */

import { supabase } from './supabaseClient.js';

/**
 * Log a cart item (when item is added or removed)
 * @param {Object} params - Cart item parameters
 * @param {string} params.customer_id - Customer/user ID (should be profiles ID from marketplace)
 * @param {UUID} params.product_id - Product ID
 * @param {string} params.product_name - Product name/title
 * @param {string} params.product_image - Product image URL
 * @param {number} params.quantity - Quantity
 * @param {number} params.price_cents - Price in cents
 * @param {string} params.currency - Currency code
 * @param {UUID} params.variant_id - Optional variant ID
 * @param {string} params.variant_name - Optional variant name
 * @param {UUID} params.vendor_id - Vendor ID (from vendors table)
 * @param {string} params.action - 'added' or 'removed'
 * @param {string} params.source - Source of action ('product_page', 'search', etc.)
 * @param {UUID} params.cart_session_id - Current cart session ID
 * @param {Object} params.metadata - Additional metadata
 * 
 * Data Model Note:
 * - Users create profile in profiles table
 * - Users create store → saved in vendors table
 * - customer_id should reference profiles.id, not auth.users
 */
export async function logCartItem({
  customer_id,
  product_id,
  product_name,
  product_image,
  quantity,
  price_cents,
  currency = 'USD',
  variant_id,
  variant_name,
  vendor_id,
  action = 'added',
  source = 'unknown',
  cart_session_id,
  metadata = {}
}) {
  try {
    if (!customer_id || !product_id || !action) {
      console.warn('[CART] Missing required fields for logging cart item');
      return null;
    }

    // Ensure we have a valid action
    if (!['added', 'removed'].includes(action)) {
      console.warn(`[CART] Invalid action: ${action}`);
      return null;
    }

    console.log(`[CART] Inserting: ${product_name} (qty: ${quantity}, $${(price_cents/100).toFixed(2)})`);\n    console.log(`[CART]   Customer: ${customer_id}, Product: ${product_id}, Session: ${cart_session_id}`);\n\n    const insertObject = {\n      cart_session_id: cart_session_id || null,\n      customer_id,\n      product_id,\n      product_name,\n      quantity: quantity || 1,\n      price_cents: price_cents || 0,\n      currency,\n      action,\n      source,\n      metadata: metadata || {}\n    };\n\n    if (product_image) insertObject.product_image = product_image;\n    if (variant_id) insertObject.variant_id = variant_id;\n    if (variant_name) insertObject.variant_name = variant_name;\n    if (vendor_id) insertObject.vendor_id = vendor_id;\n\n    const { data, error } = await supabase\n      .from('cart_items')\n      .insert(insertObject)\n      .select()\n      .single();\n\n    if (error) {\n      console.error(`[CART] DB ERROR: ${error.message}`);\n      console.error('[CART] Code:', error.code);\n      return null;\n    }\n\n    if (!data) {\n      console.error('[CART] ERROR: No data returned from insert');\n      return null;\n    }\n\n    console.log(`[CART] ✅ SAVED: ${data.id}`);\n    return data;
  } catch (err) {
    console.error('[CART] Error in logCartItem:', err.message);
    return null;
  }
}

/**
 * Get or create cart session for customer
 */
export async function getOrCreateCartSession(customerId) {
  try {
    if (!customerId) {
      console.warn('[CART] No customer ID provided');
      return null;
    }

    // Try to get existing session created today
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: existingSession, error: fetchError } = await supabase
      .from('cart_sessions')
      .select('id')
      .eq('customer_id', customerId)
      .gte('created_at', today.toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .single();

    if (existingSession) {
      return existingSession.id;
    }

    // Create new session
    const { data: newSession, error: createError } = await supabase
      .from('cart_sessions')
      .insert({
        customer_id: customerId,
        items_count: 0,
        total_amount_cents: 0
      })
      .select()
      .single();

    if (createError) {
      console.error('[CART] Error creating cart session:', createError.message);
      return null;
    }

    console.log(`[CART] New cart session created: ${newSession.id}`);
    return newSession.id;
  } catch (err) {
    console.error('[CART] Error in getOrCreateCartSession:', err.message);
    return null;
  }
}

/**
 * Update cart session totals
 */
export async function updateCartSessionTotals(sessionId, itemsCount, totalAmountCents) {
  try {
    if (!sessionId) {
      console.warn('[CART] No session ID provided');
      return null;
    }

    const { data, error } = await supabase
      .from('cart_sessions')
      .update({
        items_count: itemsCount,
        total_amount_cents: totalAmountCents,
        updated_at: new Date().toISOString()
      })
      .eq('id', sessionId)
      .select()
      .single();

    if (error) {
      console.error('[CART] Error updating cart session:', error.message);
      return null;
    }

    return data;
  } catch (err) {
    console.error('[CART] Error in updateCartSessionTotals:', err.message);
    return null;
  }
}

/**
 * Get cart items for a customer
 */
export async function getCartItems(customerId, limit = 100) {
  try {
    if (!customerId) {
      console.warn('[CART] No customer ID provided');
      return [];
    }

    const { data, error } = await supabase
      .from('cart_items')
      .select('*')
      .eq('customer_id', customerId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('[CART] Error fetching cart items:', error.message);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error('[CART] Error in getCartItems:', err.message);
    return [];
  }
}

/**
 * Get cart analytics for a customer
 */
export async function getCartAnalytics(customerId) {
  try {
    if (!customerId) {
      console.warn('[CART] No customer ID provided');
      return null;
    }

    const { data, error } = await supabase
      .from('cart_analytics')
      .select('*')
      .eq('customer_id', customerId)
      .single();

    if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
      console.error('[CART] Error fetching cart analytics:', error.message);
      return null;
    }

    return data || {
      customer_id: customerId,
      total_sessions: 0,
      items_added: 0,
      items_removed: 0,
      unique_products: 0,
      unique_vendors: 0
    };
  } catch (err) {
    console.error('[CART] Error in getCartAnalytics:', err.message);
    return null;
  }
}

export default {
  logCartItem,
  getOrCreateCartSession,
  updateCartSessionTotals,
  getCartItems,
  getCartAnalytics
};
