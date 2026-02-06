# Payment & Order Schema Fixes - Complete Summary

## Issues Found & Fixed

### 1. ✅ FIXED: server/orders.js - Legacy PayPal Integration
**File**: [server/orders.js](server/orders.js)
**Issue**: Used old schema columns that don't exist in marketplace tables
**Lines Changed**: 72-82

**Before**:
```javascript
.insert({
  user_id: userId,
  vendor_id: product.vendor_id,           // ❌ vendor_id is not direct column
  status: 'pending',
  total_amount_cents: totalCents,         // ❌ Wrong column name & unit
  currency: 'USD',
  shipping_address: shippingAddress,
  payment_method: 'paypal',
  payment_id: paypalOrderId                // ❌ Wrong column name
})
```

**After**:
```javascript
.insert({
  user_id: userId,
  status: 'paid',
  total_amount: totalCents / 100,         // ✅ Correct: dollars not cents
  currency: 'USD',
  payment_status: 'paid',                 // ✅ Correct column name
  payment_method: 'paypal',
  payment_intent_id: paypalOrderId,       // ✅ Correct column name
  metadata: {
    vendor_id: product.vendor_id,         // ✅ vendor_id in metadata
    shipping_address: shippingAddress
  }
})
```

---

### 2. ✅ FIXED: server/gatekeeper-routes.js - Refund Lookup
**File**: [server/gatekeeper-routes.js](server/gatekeeper-routes.js)
**Issue**: Querying by non-existent `payment_id` column
**Line Changed**: 444

**Before**:
```javascript
const { data: paymentRecord } = await supabase
  .from('payments')
  .select('id')
  .eq('payment_id', payment_id)              // ❌ No 'payment_id' column
  .single();
```

**After**:
```javascript
const { data: paymentRecord } = await supabase
  .from('payments')
  .select('id')
  .eq('provider_payment_id', payment_id)     // ✅ Correct column name
  .single();
```

---

### 3. ✅ FIXED: server/gatekeeper-routes.js - Order Status Update
**File**: [server/gatekeeper-routes.js](server/gatekeeper-routes.js)
**Issue**: Using non-existent `payout_status` column
**Lines Changed**: 355, 367

**Before**:
```javascript
await supabase
  .from('orders')
  .update({
    status: 'paid',
    payout_status: 'pending'                // ❌ Column doesn't exist
  })
  .eq('id', finalOrderId);
```

**After**:
```javascript
await supabase
  .from('orders')
  .update({
    status: 'paid',
    payment_status: 'paid'                  // ✅ Correct column name
  })
  .eq('id', finalOrderId);
```

---

## Error Log Analysis

### Original Errors:
```
[PAYMENT] CRITICAL: Failed to log payment to DB: Could not find the 'customer_id' column of 'payments'
[ORDER] Error creating order: Could not find the 'payment_id' column of 'orders'
```

### Root Causes:
1. **gatekeeper-routes.js** - Payment insertion was fixed previously ✅
2. **gatekeeper-routes.js** - Order creation was fixed previously ✅
3. **orders.js** - Legacy PayPal order creation using wrong columns ❌ **[FIXED NOW]**
4. **gatekeeper-routes.js** - Refund lookup using wrong column name ❌ **[FIXED NOW]**
5. **gatekeeper-routes.js** - Order update using non-existent column ❌ **[FIXED NOW]**

---

## Schema Column Mapping Reference

### Orders Table - Correct Columns
| Column | Purpose | Type | Note |
|--------|---------|------|------|
| `id` | Primary key | UUID | Auto-generated |
| `user_id` | Customer reference | UUID | References `profiles.id`, NOT `auth.users` |
| `status` | Order status | TEXT | 'paid', 'processing', 'shipped', 'delivered' |
| `total_amount` | Total amount | NUMERIC | **In DOLLARS, not cents** |
| `currency` | Currency code | TEXT | 'USD', 'XCD', etc. |
| `payment_status` | Payment status | TEXT | 'paid', 'pending', 'failed' |
| `payment_method` | How payment was made | TEXT | 'gatekeeper', 'paypal', 'stripe' |
| `payment_intent_id` | Payment reference | TEXT | ✅ **NOT `payment_id`** |
| `metadata` | Additional data | JSONB | vendor_id, customer_profiles_id, shipping_address |

### Payments Table - Correct Columns
| Column | Purpose | Type | Note |
|--------|---------|------|------|
| `id` | Primary key | UUID | Auto-generated |
| `order_id` | Order reference | UUID | References `orders.id` |
| `provider_payment_id` | Provider ID | TEXT | ✅ **NOT `payment_id`** |
| `provider` | Payment provider | TEXT | 'gatekeeper', 'paypal', 'stripe' |
| `amount` | Amount | NUMERIC | **In DOLLARS, not cents** |
| `currency` | Currency code | TEXT | 'USD', 'XCD', etc. |
| `status` | Payment status | TEXT | 'succeeded', 'pending', 'failed' |
| `raw_response` | Provider response | JSONB | ✅ customer_profiles_id stored here |

---

## What Was Wrong Across Codebase

### ❌ Wrong - Never Use
- `total_amount_cents` - Should be `total_amount` with dollars
- `payment_id` column - Should be `payment_intent_id` in orders, `provider_payment_id` in payments
- `payout_status` - Should be `payment_status`
- `vendor_id` as direct column in orders - Should be in metadata
- `customer_id` as direct column in payments - Should be in raw_response

### ✅ Correct - Always Use
- `user_id` = `profiles.id` (NOT `auth.users.id`)
- `total_amount` in dollars with decimal (e.g., 10.50, not 1050)
- `payment_intent_id` in orders table
- `provider_payment_id` in payments table
- `payment_status` instead of `payout_status`
- Vendor and customer data in metadata/raw_response JSONB fields

---

## Testing After Fixes

### 1. Test PayPal Order Creation
```bash
POST /api/orders
Body: {
  "userId": "profiles-uuid",
  "itemDetails": [...],
  "shippingAddress": {...},
  "paypalOrderId": "PAYPAL-ORDER-ID"
}
```
**Expected**: Order created with `payment_intent_id` and `total_amount` (dollars)

### 2. Test Gatekeeper Payment Creation
```bash
POST /api/gatekeeper/charge
Body: {
  "token": "...",
  "customer_id": "profiles-uuid",
  "amount": 5054,
  "items": [...]
}
```
**Expected**: 
- Payment logged with `provider_payment_id` ✅
- Order created with `payment_intent_id` ✅
- No schema errors ✅

### 3. Test Refund Processing
```bash
POST /api/gatekeeper/refund
Body: {
  "payment_id": "py_xxxxx",
  "amount": 5054,
  "reason": "Refund reason"
}
```
**Expected**: Refund lookup using `provider_payment_id` succeeds ✅

---

## Files Modified Summary

| File | Changes | Status |
|------|---------|--------|
| server/gatekeeper-routes.js | - Payment insertion (profiles ID mapping) ✅<br>- Order creation (schema columns) ✅<br>- Refund lookup (provider_payment_id) ✅<br>- Order update (payment_status) ✅ | FIXED |
| server/gatekeeper-service.js | - Payment copy with correct schema ✅ | FIXED |
| server/cartTrackingService.js | - Documentation only ✅ | FIXED |
| server/orders.js | - Legacy PayPal order creation schema ✅ | FIXED NOW |

---

## Next Steps
1. Clear Supabase schema cache if needed
2. Restart server: `npm start`
3. Test payment flow end-to-end
4. Monitor logs for `[PAYMENT]`, `[ORDER]` messages
5. Verify database records have correct column values
