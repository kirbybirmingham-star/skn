# Customer ID Mapping Documentation

## Data Model Overview

The marketplace uses a specific user/customer data model:

```
User Journey:
1. User creates a **Profile** → stored in `profiles` table
   - Profile ID is a UUID
   - Contains user information, preferences, etc.

2. User creates a **Store** → stored in `vendors` table  
   - Vendor ID is a UUID
   - References the profile ID
   - Contains store information, settings, products, etc.

3. User makes purchases → stored in `orders` and `payments` tables
   - Orders reference `user_id` = `profiles.id` (NOT auth.users)
   - Payments store customer data in `raw_response` JSON
```

## Critical Mapping Rules

### ✅ CORRECT - What to use

| Context | Field Name | Value | Source |
|---------|-----------|-------|--------|
| Order Creation | `user_id` | Profile UUID | `profiles.id` |
| Cart Tracking | `customer_id` | Profile UUID | `profiles.id` |
| Payment Raw Response | `customer_profiles_id` | Profile UUID | `profiles.id` |
| Vendor Reference | `vendor_id` | Vendor UUID | `vendors.id` |

### ❌ INCORRECT - What NOT to use

| ❌ Wrong | Why |
|---------|-----|
| `customer_id` as direct column in payments table | Marketplace schema doesn't have this column |
| `auth.users.id` for orders `user_id` | Use profiles table, not auth table |
| Direct `vendor_id` column in orders | Store in metadata instead |
| `payment_id` in orders table | Use `payment_intent_id` instead |

## Implementation in Code

### 1. Payment Processing (`gatekeeper-routes.js`)

```javascript
// ✅ CORRECT: Verify customer is in profiles table
const { data: profile } = await supabase
  .from('profiles')
  .select('id')
  .eq('id', customer_id)
  .single();

if (profile) {
  console.log(`Verified customer in profiles: ${customer_id}`);
  profilesId = customer_id;
}

// ✅ CORRECT: Store in payments with correct schema
await supabase.from('payments').insert({
  provider_payment_id: payment.id,
  provider: 'gatekeeper',
  amount: amount / 100,
  currency,
  status: payment.status,
  order_id,
  raw_response: {
    customer_profiles_id: profilesId,  // ← Profile ID
    vendor_id,                         // ← From vendors table
    items_count: items.length,
    items: [...]
  }
});

// ✅ CORRECT: Create order with profiles ID
await supabase.from('orders').insert({
  user_id: profilesId,              // ← Profiles ID as user_id
  status: 'paid',
  total_amount: amount / 100,
  currency,
  payment_status: 'paid',
  payment_intent_id: payment.id,
  metadata: {
    vendor_id,                       // ← Vendor in metadata
    customer_profiles_id: profilesId,
    items_count: items.length,
    auto_created: true
  }
});
```

### 2. Cart Tracking (`cartTrackingService.js`)

```javascript
// ✅ CORRECT: customer_id is profiles ID
export async function logCartItem({
  customer_id,  // ← Should be profiles.id
  product_id,
  quantity,
  price_cents,
  vendor_id,    // ← Should be vendors.id
  // ...
}) {
  const insertObject = {
    customer_id,    // ← Stored as profiles ID
    product_id,
    quantity,
    price_cents,
    vendor_id,      // ← Stored as vendors ID
    // ...
  };
  
  await supabase.from('cart_items').insert(insertObject);
}
```

## Database Schema Reference

### profiles table
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY,
  email TEXT,
  display_name TEXT,
  -- Other profile fields
);
```

### vendors table
```sql
CREATE TABLE vendors (
  id UUID PRIMARY KEY,
  profile_id UUID REFERENCES profiles(id),  -- ← Links to profile
  name TEXT,
  -- Other vendor fields
);
```

### orders table
```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES profiles(id),  -- ← Uses profiles.id, NOT auth.users
  vendor_id UUID,  -- NOT a direct column
  status TEXT,
  total_amount NUMERIC,
  payment_status TEXT,
  payment_intent_id TEXT,
  metadata JSONB,  -- ← vendor_id and customer_profiles_id stored here
  created_at TIMESTAMP
);
```

### payments table
```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  provider_payment_id TEXT,  -- ← Gatekeeper payment ID
  provider TEXT,  -- ← 'gatekeeper', 'stripe', etc.
  amount NUMERIC,  -- ← Dollars, not cents
  currency TEXT,
  status TEXT,
  raw_response JSONB,  -- ← customer_profiles_id and vendor_id stored here
  created_at TIMESTAMP
);
```

## Testing Verification

When testing payment flow, verify these fields:

```sql
-- Check order was created with correct profiles ID
SELECT id, user_id, metadata->>'customer_profiles_id' as customer_from_metadata
FROM orders
WHERE user_id IS NOT NULL;

-- Check payment was logged with customer in raw_response
SELECT id, provider_payment_id, raw_response->>'customer_profiles_id' as customer_id
FROM payments
WHERE provider = 'gatekeeper';

-- Verify no orphaned records (null user_id when customer exists)
SELECT * FROM orders 
WHERE user_id IS NULL AND metadata->>'customer_profiles_id' IS NOT NULL;
```

## Migration Checklist

- [x] Updated `gatekeeper-routes.js` to verify customer in profiles
- [x] Updated payment insertion to use correct schema columns
- [x] Updated order creation to use profiles ID
- [x] Updated `gatekeeper-service.js` to store customer_profiles_id in raw_response
- [x] Updated `cartTrackingService.js` documentation
- [x] Added comments documenting the data model
- [ ] Test: Create payment with profiles ID and verify database entry
- [ ] Test: Verify order.user_id matches profiles.id
- [ ] Test: Verify payment.raw_response has customer_profiles_id

## Summary

**The key principle:** `customer_id` passed to payment endpoints must be a **profiles table ID**, not auth.users ID. The profiles table is the source of truth for customer identity in the marketplace, and this ID gets:

1. Stored in orders as `user_id`
2. Stored in payments' `raw_response` as `customer_profiles_id`
3. Used to look up vendor information through the vendors table
