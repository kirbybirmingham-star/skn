# Cart Tracking System - Fixes Applied

## Problem
The cart tracking system had a 500 error on `/api/cart/session` and marketplace data was not persisting to the database.

## Root Causes

1. **Missing Backend Routes**: The cart tracking endpoints were never actually added to `gatekeeper-routes.js`. The code was written but not saved to the file.
2. **Endpoint Mismatch**: 
   - Frontend was calling `/api/cart/session`, `/api/cart/item/add`, `/api/cart/item/remove`
   - I had created `/api/gatekeeper/cart-session`, `/api/gatekeeper/cart-item/add`, `/api/gatekeeper/cart-item/remove`
3. **Missing Database Tables**: The `cart_sessions` and `cart_items` tables may not exist in the Supabase database

## Solutions Applied

### 1. Added All Cart Endpoints to gatekeeper-routes.js

Added complete implementations for:
- `POST /api/gatekeeper/cart-session` - Log entire cart
- `POST /api/gatekeeper/cart-item/add` - Log item addition  
- `POST /api/gatekeeper/cart-item/remove` - Log item removal
- `GET /api/gatekeeper/cart/:customerId/items` - Retrieve cart items
- `GET /api/gatekeeper/cart/:customerId/analytics` - Get cart metrics

### 2. Added Alias Routes for Frontend Compatibility

Added matching routes with `/api/cart/*` paths so frontend calls work:
- `POST /api/cart/session` → Creates cart session and logs items
- `POST /api/cart/item/add` → Logs item addition
- `POST /api/cart/item/remove` → Logs item removal

**Both paths now work** - `/api/gatekeeper/*` and `/api/cart/*` are aliases.

### 3. Each Route Now:
- ✅ Validates required input fields
- ✅ Creates/retrieves cart sessions per customer
- ✅ Inserts cart items with full details (product, quantity, price, vendor, source)
- ✅ Returns success responses with IDs
- ✅ Logs all operations with `[CART]` tags for debugging
- ✅ Handles errors gracefully with detailed error messages

## Required Setup Steps

### 1. Create Database Tables

Run this SQL in your Supabase SQL editor:

```bash
# Execute the contents of CART_TRACKING_SETUP.sql
```

Or manually run:

```sql
-- Cart Sessions Table
CREATE TABLE IF NOT EXISTS public.cart_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL,
  items_count INTEGER DEFAULT 0,
  total_amount_cents INTEGER DEFAULT 0,
  currency TEXT DEFAULT 'USD',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Cart Items Table
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_session_id UUID REFERENCES public.cart_sessions(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  product_id UUID NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_cents INTEGER,
  currency TEXT DEFAULT 'USD',
  variant_id UUID,
  variant_name TEXT,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  source TEXT,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_cart_sessions_customer_id ON public.cart_sessions(customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_sessions_created_at ON public.cart_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_session_id ON public.cart_items(cart_session_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_customer_id ON public.cart_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON public.cart_items(product_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_vendor_id ON public.cart_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_created_at ON public.cart_items(created_at);

-- Analytics View
CREATE OR REPLACE VIEW public.cart_analytics AS
SELECT 
  ci.customer_id,
  COUNT(DISTINCT ci.cart_session_id) as total_sessions,
  COUNT(CASE WHEN ci.action = 'added' THEN 1 END) as items_added,
  COUNT(CASE WHEN ci.action = 'removed' THEN 1 END) as items_removed,
  COUNT(DISTINCT ci.product_id) as unique_products,
  COUNT(DISTINCT ci.vendor_id) as unique_vendors,
  SUM(CASE WHEN ci.action = 'added' THEN ci.quantity ELSE 0 END) as total_quantity_added,
  MAX(ci.created_at) as last_cart_activity
FROM public.cart_items ci
GROUP BY ci.customer_id;
```

### 2. Restart Backend Server

```bash
# Stop the server (Ctrl+C)
# Then restart
npm run dev
# or
node server/index.js
```

### 3. Test Cart Tracking

When you add/remove items from cart:

**Watch for logs in backend console:**
```
[CART] Item being added - Product Name (qty: 2)
[CART] Item addition logged: <uuid>
[CART] Processing cart session for customer: <id>
[CART] Cart session logged successfully
```

**Check Supabase data:**
- Open Supabase → SQL Editor
- Query cart data:
```sql
SELECT * FROM cart_sessions ORDER BY created_at DESC LIMIT 10;
SELECT * FROM cart_items ORDER BY created_at DESC LIMIT 20;
```

## Data Flow

### When Adding Item to Cart:

1. **Frontend** (useCart.jsx)
   - Calls `addToCart(product, quantity, variant)`
   - Updates local state immediately
   - Async calls `POST /api/cart/item/add`

2. **Backend** (gatekeeper-routes.js)
   - Receives request
   - Creates/gets cart session
   - Inserts row in `cart_items` table (action='added')
   - Returns success with item ID

3. **Database** (Supabase)
   - New row in `cart_items` with full product details
   - Customer ID for tracking
   - Timestamp for audit trail

### When Removing Item:

Same flow but with `action='removed'`

### Batch Sync (Every 2 seconds):

Frontend debounces cart changes and sends entire cart to `/api/cart/session` with all items for bulk logging.

## Troubleshooting

### Still Getting 500 Errors?

1. **Check backend console** for `[CART]` error messages
2. **Verify tables exist** in Supabase:
   ```sql
   SELECT table_name FROM information_schema.tables 
   WHERE table_schema = 'public' AND table_name LIKE 'cart%';
   ```
3. **Check Supabase RLS policies** - tables need read/write access
4. **Verify vendor_id** - if product doesn't have vendor_id, the FK reference might fail

### Data Not Appearing?

1. **Check browser console** for network errors (F12 → Network tab)
2. **Verify endpoint** - should be `/api/cart/session` or `/api/gatekeeper/cart-session`
3. **Check auth** - ensure customer_id is being sent and populated

### How to Check What's Logged

```sql
-- Get all cart items for a customer
SELECT * FROM cart_items 
WHERE customer_id = 'user_id_here'
ORDER BY created_at DESC;

-- Get summary by customer
SELECT 
  customer_id,
  COUNT(*) as total_actions,
  COUNT(CASE WHEN action = 'added' THEN 1 END) as items_added,
  COUNT(CASE WHEN action = 'removed' THEN 1 END) as items_removed
FROM cart_items
GROUP BY customer_id
ORDER BY COUNT(*) DESC;

-- Get what vendors have items in carts
SELECT 
  vendor_id,
  COUNT(DISTINCT customer_id) as unique_customers,
  SUM(CASE WHEN action = 'added' THEN quantity ELSE 0 END) as total_quantity
FROM cart_items
WHERE action = 'added'
GROUP BY vendor_id;
```

## Files Modified

1. **server/gatekeeper-routes.js** - Added all cart endpoints (both `/gatekeeper/` and `/cart/` paths)
2. **src/hooks/useCart.jsx** - Already calling `/api/cart/item/add` and `/api/cart/item/remove`
3. **src/components/GatekeeperCheckout.jsx** - Already calling `/api/cart/session`

## Next Steps

1. ✅ Backend endpoints are now ready
2. ⏳ **Create the database tables** (run the SQL)
3. ⏳ **Restart your backend server**
4. ⏳ **Test by adding items to cart** and checking Supabase for data

Once the tables are created and server restarts, cart data should persist automatically!
