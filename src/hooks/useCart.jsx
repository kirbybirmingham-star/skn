import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { supabase } from '@/lib/customSupabaseClient';

const CartContext = createContext();

const CART_STORAGE_KEY = 'skn-cart';

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

// Format currency helper
const formatCurrency = (amount, currency = 'USD') => {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: currency,
    }).format(amount);
  } catch {
    return `$${amount.toFixed(2)}`;
  }
};

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const storedCart = localStorage.getItem(CART_STORAGE_KEY);
      return storedCart ? JSON.parse(storedCart) : [];
    } catch (error) {
      console.error('Error loading cart from localStorage:', error);
      return [];
    }
  });

  const [user, setUser] = useState(null);

  // Check for authenticated user
  useEffect(() => {
    const checkUser = async () => {
      try {
        if (!supabase) return;
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);
      } catch (error) {
        console.error('Error checking user:', error);
      }
    };

    checkUser();

    if (!supabase) return;

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setUser(session?.user || null);
    });

    return () => subscription?.unsubscribe();
  }, []);

  // Helper to log additions
  const logItemAddition = useCallback(async (product, quantity, selectedVariant, currentUserId) => {
    try {
      const variantData = selectedVariant || (Array.isArray(product?.product_variants) && product.product_variants[0]);
      const priceCents = variantData?.price_in_cents ??
        variantData?.price ??
        (product?.base_price ? Math.round(Number(product.base_price) * 100) : 0);

      await fetch('/api/cart/item/add', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: currentUserId,
          product_id: product.id,
          product_name: product.title || product.name,
          product_image: product.image || product.image_url,
          quantity,
          price_cents: priceCents,
          currency: product.currency || 'USD',
          variant_id: selectedVariant?.id,
          variant_name: selectedVariant?.name || selectedVariant?.title,
          vendor_id: product.vendor_id,
          source: 'product_page'
        })
      });
      console.log('[CART] Item addition logged to database');
    } catch (err) {
      console.warn('[CART] Failed to log item addition:', err);
    }
  }, []);

  // Helper to log removals
  const logItemRemoval = useCallback(async (product, quantity, currentUserId) => {
    try {
      await fetch('/api/cart/item/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customer_id: currentUserId,
          product_id: product.id,
          product_name: product.title || product.name,
          quantity: quantity,
          vendor_id: product.vendor_id
        })
      });
      console.log('[CART] Item removal logged to database');
    } catch (err) {
      console.warn('[CART] Failed to log item removal:', err);
    }
  }, []);

  // Define addToCart BEFORE it's used in useEffect dependencies
  const addToCart = useCallback((product, quantity = 1, selectedVariant = null) => {
    return new Promise((resolve, reject) => {
      try {
        const customerId = user?.id || localStorage.getItem('guest_id') || `guest_${Date.now()}`;
        if (!user?.id && !localStorage.getItem('guest_id')) {
          localStorage.setItem('guest_id', customerId);
        }

        setCartItems(prevItems => {
          const cartItemId = selectedVariant
            ? `${product.id}-${selectedVariant.id}`
            : product.id;

          const existingItem = prevItems.find(item => item.id === cartItemId);

          if (existingItem) {
            return prevItems.map(item =>
              item.id === cartItemId
                ? { ...item, quantity: item.quantity + quantity }
                : item
            );
          }

          const newItem = {
            id: cartItemId,
            product,
            variant: selectedVariant,
            quantity,
            addedAt: new Date().toISOString()
          };

          return [...prevItems, newItem];
        });

        // Log item addition to backend in real-time
        logItemAddition(product, quantity, selectedVariant, customerId);

        resolve();
      } catch (error) {
        reject(error);
      }
    });
  }, [user, logItemAddition]);

  // Deep Linking Logic: Handle URL parameters for cart actions
  useEffect(() => {
    const handleDeepLinking = async () => {
      if (typeof window === 'undefined') return;

      const params = new URLSearchParams(window.location.search);
      const cartSessionId = params.get('cart_session');
      const action = params.get('action');

      // 1. Restore Cart Session
      if (cartSessionId) {
        try {
          console.log('[CART] Restoring session from URL:', cartSessionId);
          // Fetch session details (implementation detail: requires endpoint)
          // For now, we assume if we have a session ID, we might need to fetch items
          // However, our backend sync logic is "push" mostly. 
          // If we want to PULL, we need endpoint: GET /api/gatekeeper/cart-session/:id
          // Let's implement a basic fetch if items are empty

          if (cartItems.length === 0) {
            const response = await fetch(`/api/gatekeeper/cart-session/${cartSessionId}`);
            if (response.ok) {
              const data = await response.json();
              if (data.items && Array.isArray(data.items)) {
                setCartItems(data.items);
                console.log('[CART] Session restored with', data.items.length, 'items');
              }
            }
          }
        } catch (err) {
          console.warn('[CART] Failed to restore session:', err);
        }
      }

      // 2. Action: Instant Add to Cart
      if (action === 'add' || action === 'buy') {
        const productId = params.get('product_id') || params.get('product'); // support both
        const qty = parseInt(params.get('qty') || params.get('quantity') || '1');

        if (productId) {
          console.log('[CART] Processing deep link action:', action, productId);
          // We need to fetch product details to add it properly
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

              // If 'buy' action, open cart or redirect to checkout
              if (action === 'buy') {
                window.location.href = '/checkout';
              } else {
                // Just open the cart drawer if possible, or show toast
                // Since we don't have direct access to setIsCartOpen here easily without context loop,
                // we rely on the toast notification from addToCart.
              }

              // Clean URL to prevent re-adding on refresh
              const newUrl = window.location.pathname;
              window.history.replaceState({}, '', newUrl);
            }
          } catch (err) {
            console.error('[CART] Deep link add failed:', err);
          }
        }
      }
    };

    handleDeepLinking();
  }, [addToCart]);


  // Track previous user to trigger full sync on login
  const previousUserRef = React.useRef(null);

  // Persist cart to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));

    // Debounced sync to backend
    const syncTimeout = setTimeout(async () => {
      try {
        const customerId = user?.id || localStorage.getItem('guest_id') || `guest_${Date.now()}`;
        if (!user?.id && !localStorage.getItem('guest_id')) {
          localStorage.setItem('guest_id', customerId);
        }

        const totalAmount = cartItems.reduce((total, item) => {
          // Re-calculate total safely
          let price = 0;
          if (item.variant) {
            const vp = item.variant.price_in_cents ?? item.variant.price;
            price = Number(vp || 0);
          } else {
            const bp = item.product?.base_price;
            price = Number(bp || 0) * 100; // base_price usually in dollars
          }
          return total + (price * item.quantity);
        }, 0);

        // Determine if we should sync items (only on ownership change/login)
        const currentUserStr = user?.id || 'guest';
        const previousUserStr = previousUserRef.current || 'guest';
        const shouldSyncItems = user?.id && currentUserStr !== previousUserStr;

        // Update ref
        previousUserRef.current = currentUserStr;

        await fetch('/api/cart/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_id: customerId,
            items: cartItems.map(item => ({
              product_id: item.product.id,
              name: item.product.title,
              quantity: item.quantity,
              price: 0 // We can rely on backend or just send 0 for analytics
            })),
            total_amount: Math.round(totalAmount),
            currency: 'USD',
            sync_items: shouldSyncItems // Only log items to DB if user changed
          })
        });

        if (shouldSyncItems) {
          console.log('[CART] Ownership transfer detected. Synced local cart items to user profile.');
        }

      } catch (err) {
        console.warn('Failed to sync cart to backend:', err);
      }
    }, 2000); // 2 second debounce

    return () => clearTimeout(syncTimeout);
  }, [cartItems, user]);

  const removeFromCart = useCallback((cartItemId) => {
    setCartItems(prevItems => {
      const itemToRemove = prevItems.find(item => item.id === cartItemId);

      // Log item removal to backend in real-time
      if (itemToRemove) {
        const customerId = user?.id || localStorage.getItem('guest_id') || `guest_${Date.now()}`;
        logItemRemoval(itemToRemove.product, itemToRemove.quantity, customerId);
      }

      return prevItems.filter(item => item.id !== cartItemId);
    });
  }, [user, logItemRemoval]);

  const updateQuantity = useCallback((cartItemId, newQuantity) => {
    if (newQuantity < 1) {
      removeFromCart(cartItemId);
      return;
    }

    setCartItems(prevItems => {
      const itemToUpdate = prevItems.find(item => item.id === cartItemId);

      if (itemToUpdate) {
        const oldQuantity = itemToUpdate.quantity;
        const delta = newQuantity - oldQuantity;
        const customerId = user?.id || localStorage.getItem('guest_id') || `guest_${Date.now()}`;

        if (delta > 0) {
          logItemAddition(itemToUpdate.product, delta, itemToUpdate.variant, customerId);
        } else if (delta < 0) {
          const absDelta = Math.abs(delta);
          logItemRemoval(itemToUpdate.product, absDelta, customerId);
        }
      }

      return prevItems.map(item =>
        item.id === cartItemId
          ? { ...item, quantity: newQuantity }
          : item
      );
    });
  }, [removeFromCart, user, logItemAddition, logItemRemoval]);

  const clearCart = useCallback(() => {
    setCartItems([]);
  }, []);

  const getItemPrice = useCallback((item) => {
    let priceInCents = 0;

    if (item.variant) {
      const variantPrice = item.variant.price_in_cents ?? item.variant.price ?? item.variant.price_cents;
      if (variantPrice != null) {
        const num = Number(variantPrice);
        priceInCents = num > 1000 ? num : num * 100;
      }
    } else {
      const firstVariant = Array.isArray(item.product?.product_variants) && item.product.product_variants.length > 0
        ? item.product.product_variants[0]
        : null;

      const variantPrice = firstVariant && (firstVariant.price_in_cents ?? firstVariant.price ?? firstVariant.price_cents);
      if (variantPrice != null && !Number.isNaN(Number(variantPrice))) {
        const num = Number(variantPrice);
        priceInCents = num > 1000 ? Math.round(num) : Math.round(num * 100);
      } else if (item.product?.base_price != null && !Number.isNaN(Number(item.product.base_price))) {
        const bp = Number(item.product.base_price);
        priceInCents = bp > 1000 ? Math.round(bp) : Math.round(bp * 100);
      }
    }

    return priceInCents / 100;
  }, []);

  const getCartTotalAmount = useCallback(() => {
    return cartItems.reduce((total, item) => {
      return total + (getItemPrice(item) * item.quantity);
    }, 0);
  }, [cartItems, getItemPrice]);

  const getCartTotal = useCallback(() => {
    const total = getCartTotalAmount();
    const currency = cartItems[0]?.product?.currency || 'USD';
    return formatCurrency(total, currency);
  }, [cartItems, getCartTotalAmount]);

  const getItemCount = useCallback(() => {
    return cartItems.reduce((count, item) => count + item.quantity, 0);
  }, [cartItems]);

  const value = useMemo(() => ({
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    clearCart,
    getCartTotal,
    getCartTotalAmount,
    getItemPrice,
    getItemCount,
    itemCount: getItemCount(),
    user,
    setCartItems, // Expose for Deep Link Handler
  }), [cartItems, addToCart, removeFromCart, updateQuantity, clearCart, getCartTotal, getCartTotalAmount, getItemPrice, getItemCount, user]);



  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
};
