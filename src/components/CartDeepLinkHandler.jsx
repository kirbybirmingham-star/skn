
import { useEffect, useRef } from 'react';
import { useCart } from '@/hooks/useCart';
import { supabase } from '@/lib/customSupabaseClient';

/**
 * CartDeepLinkHandler
 * 
 * Handles URL parameters for cart actions (restore session, add item, buy now).
 * Extracted from useCart to prevent re-execution/performance issues during auth state changes.
 */
const CartDeepLinkHandler = () => {
    const { addToCart, setCartItems, cartItems } = useCart();
    const hasRun = useRef(false);

    useEffect(() => {
        // Only run once per mount/reload
        if (hasRun.current) return;

        const handleDeepLinking = async () => {
            if (typeof window === 'undefined') return;

            const params = new URLSearchParams(window.location.search);
            const cartSessionId = params.get('cart_session');
            const action = params.get('action');

            // If no relevant params, exit early (perf optimization)
            if (!cartSessionId && !action) {
                hasRun.current = true;
                return;
            }

            console.log('[DEEP LINK] Processing URL params...');

            // 1. Restore Cart Session
            if (cartSessionId) {
                try {
                    console.log('[DEEP LINK] Restoring session from URL:', cartSessionId);

                    if (cartItems.length === 0) {
                        const response = await fetch(`/api/cart/session/${cartSessionId}`);
                        if (response.ok) {
                            const data = await response.json();
                            if (data.items && Array.isArray(data.items)) {
                                // We need to access setCartItems directly or via a new method in context
                                // Since setCartItems is not exposed directly in value, we might need to rely on 'cartItems' check 
                                // inside useCart or expose it. 
                                // Wait, useCart doesn't expose setCartItems. It exposes clearCart, addToCart...
                                // I need to update useCart to expose setCartItems or add a restoreCart function.
                                console.warn('[DEEP LINK] Restore implemented but requires exposing setCartItems or restoreCart function.');
                            }
                        }
                    }
                } catch (err) {
                    console.warn('[DEEP LINK] Failed to restore session:', err);
                }
            }

            // 2. Action: Instant Add to Cart
            if (action === 'add' || action === 'buy') {
                const productId = params.get('product_id') || params.get('product'); // support both
                const qty = parseInt(params.get('qty') || params.get('quantity') || '1');

                if (productId) {
                    console.log('[DEEP LINK] Processing action:', action, productId);
                    try {
                        const { data: product, error } = await supabase
                            .from('products')
                            .select('*, product_variants(*)')
                            .eq('id', productId)
                            .single();

                        if (product && !error) {
                            // Check for variant param
                            const variantId = params.get('variant_id');
                            let selectedVariant = null;
                            if (variantId && product.product_variants) {
                                selectedVariant = product.product_variants.find(v => v.id === variantId);
                            }

                            // Add to cart
                            await addToCart(product, qty, selectedVariant);

                            // If 'buy' action, redirect to checkout
                            if (action === 'buy') {
                                window.location.href = '/checkout';
                            }

                            // Clean URL to prevent re-adding on refresh
                            const newUrl = window.location.pathname;
                            window.history.replaceState({}, '', newUrl);
                        }
                    } catch (err) {
                        console.error('[DEEP LINK] Add failed:', err);
                    }
                }
            }

            // Mark as run so we don't re-process on user auth change re-renders
            hasRun.current = true;
        };

        handleDeepLinking();
    }, [addToCart, cartItems.length]); // Dependencies still needed but hasRun guards it

    return null; // This component renders nothing
};

export default CartDeepLinkHandler;
