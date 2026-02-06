# Cart Item Database Tracking System

Complete implementation to ensure all item data is saved to database when added to any cart.

## Overview

This system provides comprehensive cart tracking with the following components:

1. **Database Tables** - `cart_sessions` and `cart_items` tables to store all cart data
2. **Cart Tracking Service** - Backend service to handle database operations
3. **Enhanced Routes** - New API endpoints for real-time cart logging
4. **Frontend Integration** - useCart hook updated to log items in real-time

## Database Schema

### 1. cart_sessions Table
Tracks each shopping cart session created by a customer.

**Fields:**
- `id` (UUID): Primary key
- `customer_id` (TEXT): Customer/user ID
- `items_count` (INTEGER): Total items in cart
- `total_amount_cents` (INTEGER): Total amount in cents
- `currency` (TEXT): Currency code (default: 'USD')
- `metadata` (JSONB): Additional metadata
- `created_at` (TIMESTAMP): When session was created
- `updated_at` (TIMESTAMP): Last update time

### 2. cart_items Table (NEW)
Tracks individual items added/removed from carts.

**Fields:**
- `id` (UUID): Primary key
- `cart_session_id` (UUID FK): Reference to cart session
- `customer_id` (TEXT): Customer ID
- `product_id` (UUID FK): Product being added/removed
- `product_name` (TEXT): Product name/title
- `product_image` (TEXT): Product image URL
- `quantity` (INTEGER): Quantity of item
- `price_cents` (INTEGER): Price in cents
- `currency` (TEXT): Currency code
- `variant_id` (UUID): Optional product variant
- `variant_name` (TEXT): Optional variant name
- `vendor_id` (UUID FK): Vendor who sells product
- `action` (TEXT): 'added' or 'removed'
- `source` (TEXT): Where action came from (product_page, search, recommendation, etc.)
- `metadata` (JSONB): Additional data
- `created_at` (TIMESTAMP): When action occurred

**Indexes:**
- cart_session_id (for cart queries)
- customer_id (for customer analytics)
- product_id (for product analytics)
- vendor_id (for vendor analytics)
- created_at (for time-based queries)

### 3. cart_analytics View
SQL view that summarizes cart activity by customer.

**Available Metrics:**
- `total_sessions`: Number of cart sessions
- `items_added`: Total items added
- `items_removed`: Total items removed
- `unique_products`: Unique products in cart
- `unique_vendors`: Unique vendors represented
- `total_quantity_added`: Sum of quantities added
- `last_cart_activity`: When customer last modified cart

## Backend Implementation

### File: server/cartTrackingService.js

Main service for cart tracking operations.

**Key Functions:**

#### logCartItem(params)
Logs a single item action (add/remove) to database.

```javascript
await CartTrackingService.logCartItem({
  customer_id: 'user123',
  product_id: 'prod_abc',
  product_name: 'Product Name',
  product_image: 'https://...',
  quantity: 2,
  price_cents: 2999,
  currency: 'USD',
  variant_id: 'var_xyz',
  vendor_id: 'vendor_123',
  action: 'added',  // or 'removed'
  source: 'product_page',
  cart_session_id: 'session_id',
  metadata: { custom: 'data' }
});
```

#### getOrCreateCartSession(customerId)
Gets or creates a cart session for the customer.

```javascript
const sessionId = await CartTrackingService.getOrCreateCartSession('user123');
```

#### updateCartSessionTotals(sessionId, itemsCount, totalAmountCents)
Updates session totals.

```javascript
await CartTrackingService.updateCartSessionTotals(
  sessionId,
  5,        // items count
  49999     // total in cents
);
```

#### getCartItems(customerId, limit)
Retrieves all cart items for a customer.

```javascript
const items = await CartTrackingService.getCartItems('user123', 100);
```

#### getCartAnalytics(customerId)
Gets cart analytics/metrics for a customer.

```javascript
const analytics = await CartTrackingService.getCartAnalytics('user123');
// Returns: { total_sessions, items_added, items_removed, unique_products, ... }
```

### File: server/gatekeeper-routes.js

Enhanced with new cart tracking endpoints.

**New Endpoints:**

#### POST /api/gatekeeper/cart-session
Logs entire cart session with all items.

**Request:**
```json
{
  "customer_id": "user123",
  "items": [
    {
      "product_id": "prod_abc",
      "name": "Product Name",
      "image": "https://...",
      "quantity": 2,
      "price_cents": 2999,
      "source": "product_page"
    }
  ],
  "total_amount": 5998,
  "currency": "USD"
}
```

**Response:**
```json
{
  "success": true,
  "cart_session_id": "uuid",
  "items_count": 1,
  "items_logged": 1,
  "timestamp": "2026-01-27T..."
}
```

#### POST /api/gatekeeper/cart-item/add
Logs single item being added in real-time.

**Request:**
```json
{
  "customer_id": "user123",
  "product_id": "prod_abc",
  "product_name": "Product Name",
  "product_image": "https://...",
  "quantity": 1,
  "price_cents": 2999,
  "currency": "USD",
  "variant_id": "var_xyz",
  "variant_name": "Size: Large",
  "vendor_id": "vendor_123",
  "source": "product_page"
}
```

**Response:**
```json
{
  "success": true,
  "item_id": "uuid",
  "cart_session_id": "uuid",
  "message": "Item added to cart and logged"
}
```

#### POST /api/gatekeeper/cart-item/remove
Logs single item being removed in real-time.

**Request:**
```json
{
  "customer_id": "user123",
  "product_id": "prod_abc",
  "product_name": "Product Name",
  "quantity": 1,
  "vendor_id": "vendor_123"
}
```

**Response:**
```json
{
  "success": true,
  "item_id": "uuid",
  "message": "Item removal logged"
}
```

#### GET /api/gatekeeper/cart/:customerId/items
Retrieves all cart items for customer.

**Query Parameters:**
- `limit` (default: 100): Maximum items to return

**Response:**
```json
{
  "customer_id": "user123",
  "items": [ ... cart_items rows ... ],
  "count": 5
}
```

#### GET /api/gatekeeper/cart/:customerId/analytics
Gets cart analytics for customer.

**Response:**
```json
{
  "customer_id": "user123",
  "analytics": {
    "total_sessions": 5,
    "items_added": 12,
    "items_removed": 2,
    "unique_products": 8,
    "unique_vendors": 3,
    "total_quantity_added": 15,
    "last_cart_activity": "2026-01-27T..."
  }
}
```

## Frontend Implementation

### File: src/hooks/useCart.jsx

Updated `addToCart` and `removeFromCart` functions now:
1. Update local state immediately (optimistic update)
2. Make async call to log action to database
3. Handle failures gracefully (don't block UI)

**addToCart Function:**
```javascript
const { addToCart } = useCart();

await addToCart(product, quantity, selectedVariant);
// Automatically logs to database with:
// - product details
// - quantity
// - price
// - variant info
// - source (product_page)
```

**removeFromCart Function:**
```javascript
const { removeFromCart } = useCart();

removeFromCart(cartItemId);
// Automatically logs removal to database
```

## Setup Instructions

### 1. Create Database Tables

Run [CART_TRACKING_SETUP.sql](./CART_TRACKING_SETUP.sql) in your Supabase SQL editor:

```sql
-- This creates:
-- - cart_sessions table
-- - cart_items table
-- - necessary indexes
-- - cart_analytics view
```

### 2. Install Backend Service

The `cartTrackingService.js` is already in `server/` directory.

Update your server imports:
```javascript
import * as CartTrackingService from './cartTrackingService.js';
```

### 3. Update Routes

The `gatekeeper-routes.js` has been updated with all new endpoints. Ensure your server imports:
```javascript
import * as CartTrackingService from './cartTrackingService.js';
```

### 4. Frontend Integration

The `useCart.jsx` hook has been updated to automatically call tracking endpoints. No additional frontend changes needed - the system works automatically when items are added/removed.

## Real-Time Data Flow

### When User Clicks "Add to Cart":

1. **Frontend (useCart.jsx)**
   - `addToCart()` called
   - State updated immediately (optimistic)
   - Async fetch to `/api/gatekeeper/cart-item/add`

2. **Backend (gatekeeper-routes.js)**
   - POST request received
   - Get or create cart session
   - Log item to `cart_items` table
   - Return success response

3. **Database**
   - New row inserted in `cart_items` (action='added')
   - `cart_sessions` updated with totals

### When User Clicks "Remove from Cart":

1. **Frontend (useCart.jsx)**
   - `removeFromCart()` called
   - Item filtered from state immediately
   - Async fetch to `/api/gatekeeper/cart-item/remove`

2. **Backend (gatekeeper-routes.js)**
   - POST request received
   - Get active cart session
   - Log removal to `cart_items` table

3. **Database**
   - New row inserted in `cart_items` (action='removed')

## Querying Cart Data

### Get Recent Cart Items for Customer:
```sql
SELECT * FROM cart_items 
WHERE customer_id = 'user123' 
AND action = 'added'
ORDER BY created_at DESC 
LIMIT 20;
```

### Get Cart Abandonment Rate:
```sql
SELECT 
  ci.customer_id,
  COUNT(DISTINCT ci.cart_session_id) as carts_created,
  COUNT(DISTINCT o.id) as orders_completed,
  COUNT(DISTINCT ci.cart_session_id) - COUNT(DISTINCT o.id) as carts_abandoned
FROM cart_items ci
LEFT JOIN orders o ON ci.customer_id = o.user_id
WHERE ci.action = 'added'
GROUP BY ci.customer_id
ORDER BY carts_abandoned DESC;
```

### Get Product-Level Analytics:
```sql
SELECT 
  product_id,
  product_name,
  COUNT(CASE WHEN action = 'added' THEN 1 END) as times_added,
  COUNT(CASE WHEN action = 'removed' THEN 1 END) as times_removed,
  COUNT(DISTINCT customer_id) as unique_customers
FROM cart_items
GROUP BY product_id, product_name
ORDER BY times_added DESC;
```

### Get Vendor Performance:
```sql
SELECT 
  vendor_id,
  COUNT(DISTINCT customer_id) as unique_shoppers,
  SUM(CASE WHEN action = 'added' THEN quantity ELSE 0 END) as total_items_added,
  AVG(CASE WHEN action = 'added' THEN price_cents ELSE NULL END) / 100.0 as avg_price
FROM cart_items
WHERE action = 'added'
GROUP BY vendor_id
ORDER BY unique_shoppers DESC;
```

## Debugging

### Check Cart Activity for Customer:
```bash
# Get all items added to cart
curl "http://localhost:3001/api/gatekeeper/cart/user123/items"

# Get cart analytics
curl "http://localhost:3001/api/gatekeeper/cart/user123/analytics"
```

### Monitor Logs:

Look for `[CART]` tags in server logs:
```
[CART] Item being added - Product Name (qty: 2)
[CART] Item addition logged: uuid
[CART] Item being removed - Product Name (qty: 1)
[CART] Item removal logged: uuid
[CART] Processing cart session for customer: user123
[CART] Cart session logged successfully
```

## Performance Considerations

1. **Real-Time Logging:**
   - Non-blocking: async operations don't block UI
   - Failures are non-critical: logged to console but don't affect cart
   - Debouncing: cart-session endpoint debounced 2 seconds to avoid spam

2. **Database Indexes:**
   - All frequently-queried columns are indexed
   - Queries should complete in <100ms for most customers

3. **Storage:**
   - Each cart item action is 1 row in `cart_items`
   - 10 items × 3 carts × 365 days × 1000 users = ~11M rows/year
   - Recommend archival after 90 days for large deployments

## Error Handling

- **Logging Failures:** Non-critical, logged to console, don't fail checkout
- **Session Creation Failures:** Fallback to inline session creation
- **Network Errors:** Caught and logged, cart continues normally
- **Database Errors:** Graceful degradation, returns to user

## Future Enhancements

1. **Real-Time Dashboard:** Display live cart activity for admins
2. **Cart Recovery:** Email customers about abandoned carts
3. **Recommendations:** Suggest items based on cart history
4. **Inventory Alerts:** Notify when low-stock items are carted
5. **A/B Testing:** Track which product placements drive cart additions
6. **Behavioral Analytics:** Understand browsing to purchase patterns
