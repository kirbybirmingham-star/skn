
import express from 'express';
import { supabase } from './supabaseClient.js';
import * as CartTrackingService from './cartTrackingService.js';

const router = express.Router();

/**
 * POST /api/cart/session
 * Log cart session and individual items for tracking
 * Writes to: cart_sessions table + cart_items table (one row per item)
 */
router.post('/session', async (req, res) => {
    try {
        const { customer_id, items, total_amount, currency = 'USD' } = req.body;

        if (!items || items.length === 0) {
            return res.status(400).json({ error: 'Cart items are required' });
        }

        if (!customer_id) {
            return res.status(400).json({ error: 'customer_id is required' });
        }

        console.log(`[CART] Processing cart session for customer: ${customer_id}, items: ${items.length}`);

        // Get or create cart session
        let cartSessionId = await CartTrackingService.getOrCreateCartSession(customer_id);

        if (!cartSessionId) {
            // Fallback: create session inline
            const { data: sessionData, error: sessionError } = await supabase
                .from('cart_sessions')
                .insert({
                    customer_id,
                    items_count: items.length,
                    total_amount_cents: total_amount || 0,
                    currency
                })
                .select()
                .single();

            if (sessionError) {
                console.error('[CART] Failed to create cart session:', sessionError.message);
                cartSessionId = null;
            } else {
                cartSessionId = sessionData.id;
            }
        }

        // Log each individual cart item ONLY if sync_items is true
        // This prevents duplicate logging on every totals update
        const loggedItems = [];
        if (req.body.sync_items) {
            for (const item of items) {
                const itemData = await CartTrackingService.logCartItem({
                    customer_id,
                    product_id: item.product_id,
                    product_name: item.name,
                    product_image: item.image,
                    quantity: item.quantity,
                    price_cents: item.price_cents || item.price || 0,
                    currency,
                    variant_id: item.variant_id,
                    variant_name: item.variant_name,
                    vendor_id: item.vendor_id,
                    action: 'added',
                    source: item.source || 'cart_page',
                    cart_session_id: cartSessionId,
                    metadata: {
                        session_id: cartSessionId,
                        added_from: item.source || 'unknown'
                    }
                });

                if (itemData) {
                    loggedItems.push(itemData);
                }
            }
        }

        // Update cart session totals
        if (cartSessionId) {
            await CartTrackingService.updateCartSessionTotals(
                cartSessionId,
                items.length,
                total_amount || 0
            );
        }

        console.log(`[CART] Cart session logged successfully. Session: ${cartSessionId}, Items logged: ${loggedItems.length}`);

        res.json({
            success: true,
            cart_session_id: cartSessionId,
            items_count: items.length,
            items_logged: loggedItems.length,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[CART] Error processing cart session:', error.message);
        res.status(500).json({ error: 'Failed to process cart session', details: error.message });
    }
});

/**
 * POST /api/cart/item/add
 * Log a single item being added to cart
 * Called in real-time when user clicks "Add to Cart"
 */
router.post('/item/add', async (req, res) => {
    console.log('[CART] /item/add endpoint received request');
    try {
        console.log('[CART] Request body:', JSON.stringify(req.body));
        
        const {
            customer_id,
            product_id,
            product_name,
            product_image,
            quantity = 1,
            price_cents,
            currency = 'USD',
            variant_id,
            variant_name,
            vendor_id,
            source = 'product_page'
        } = req.body;

        console.log('[CART] Extracted fields:', {
            customer_id,
            product_id,
            product_name,
            quantity
        });

        if (!customer_id || !product_id || !product_name) {
            console.warn('[CART] Missing required fields');
            return res.status(400).json({ error: 'Missing required fields: customer_id, product_id, product_name' });
        }

        console.log(`[CART] Item being added - ${product_name} (qty: ${quantity})`);

        // Get or create cart session for this customer
        const cartSessionId = await CartTrackingService.getOrCreateCartSession(customer_id);
        console.log('[CART] Cart session:', cartSessionId);

        // Log the item add action
        const itemLog = await CartTrackingService.logCartItem({
            customer_id,
            product_id,
            product_name,
            product_image,
            quantity,
            price_cents,
            currency,
            variant_id,
            variant_name,
            vendor_id,
            action: 'added',
            source,
            cart_session_id: cartSessionId,
            metadata: { source, added_from: source }
        });

        console.log('[CART] Item log result:', itemLog);

        if (!itemLog) {
            console.warn('[CART] Failed to log item addition');
            return res.status(500).json({ error: 'Failed to log cart item' });
        }

        console.log(`[CART] Item addition logged: ${itemLog.id}`);

        res.json({
            success: true,
            item_id: itemLog.id,
            cart_session_id: cartSessionId,
            message: 'Item added to cart and logged'
        });
    } catch (error) {
        console.error('[CART] Error logging item addition:', error.message);
        console.error('[CART] Error stack:', error.stack);
        res.status(500).json({ error: 'Failed to log item addition', details: error.message });
    }
});

/**
 * POST /api/cart/item/remove
 * Log a single item being removed from cart
 * Called in real-time when user clicks "Remove from Cart"
 */
router.post('/item/remove', async (req, res) => {
    try {
        const {
            customer_id,
            product_id,
            product_name,
            quantity = 1,
            vendor_id
        } = req.body;

        if (!customer_id || !product_id) {
            return res.status(400).json({ error: 'Missing required fields: customer_id, product_id' });
        }

        console.log(`[CART] Item being removed - ${product_name} (qty: ${quantity})`);

        // Get active cart session
        const cartSessionId = await CartTrackingService.getOrCreateCartSession(customer_id);

        // Log the item remove action
        const itemLog = await CartTrackingService.logCartItem({
            customer_id,
            product_id,
            product_name,
            quantity,
            vendor_id,
            action: 'removed',
            source: 'cart_removal',
            cart_session_id: cartSessionId,
            metadata: { removed_reason: 'user_action' }
        });

        if (!itemLog) {
            console.warn('[CART] Failed to log item removal');
            return res.status(500).json({ error: 'Failed to log cart item removal' });
        }

        console.log(`[CART] Item removal logged: ${itemLog.id}`);

        res.json({
            success: true,
            item_id: itemLog.id,
            message: 'Item removal logged'
        });
    } catch (error) {
        console.error('[CART] Error logging item removal:', error.message);
        res.status(500).json({ error: 'Failed to log item removal', details: error.message });
    }
});

/**
 * GET /api/cart/:customerId/items
 * Retrieve all cart items for a customer
 */
router.get('/:customerId/items', async (req, res) => {
    try {
        const { customerId } = req.params;
        const { limit = 100 } = req.query;

        if (!customerId) {
            return res.status(400).json({ error: 'customerId is required' });
        }

        const cartItems = await CartTrackingService.getCartItems(customerId, parseInt(limit));

        res.json({
            customer_id: customerId,
            items: cartItems,
            count: cartItems.length
        });
    } catch (error) {
        console.error('[CART] Error fetching cart items:', error.message);
        res.status(500).json({ error: 'Failed to fetch cart items', details: error.message });
    }
});

/**
 * GET /api/cart/:customerId/analytics
 * Get cart analytics for a customer
 */
router.get('/:customerId/analytics', async (req, res) => {
    try {
        const { customerId } = req.params;

        if (!customerId) {
            return res.status(400).json({ error: 'customerId is required' });
        }

        const analytics = await CartTrackingService.getCartAnalytics(customerId);

        res.json({
            customer_id: customerId,
            analytics
        });
    } catch (error) {
        console.error('[CART] Error fetching cart analytics:', error.message);
        res.status(500).json({ error: 'Failed to fetch cart analytics', details: error.message });
    }
});

// GET /api/cart/session/:id - Fetch a specific cart session by ID (for deep linking)
router.get('/session/:id', async (req, res) => {
    try {
        const { id } = req.params;
        // Logic to fetch session items
        // Since we don't have a direct "get session items" helper yet, use getCartItems filtered
        const { data: session, error } = await supabase
            .from('cart_sessions')
            .select('*')
            .eq('id', id)
            .single();

        if (error || !session) {
            return res.status(404).json({ error: 'Session not found' });
        }

        // Fetch items for this session
        const { data: items } = await supabase
            .from('cart_items')
            .select('*')
            .eq('cart_session_id', id);

        res.json({
            session,
            items: items || []
        });

    } catch (e) {
        console.error('Error fetching session:', e);
        res.status(500).json({ error: 'Internal error' });
    }
});

export default router;
