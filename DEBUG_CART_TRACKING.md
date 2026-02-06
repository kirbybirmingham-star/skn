# 🔧 Cart Tracking Debug Guide

**Problem**: `POST http://localhost:5000/api/cart/session 500 (Internal Server Error)`

**Root Cause**: Database tables don't exist

**Solution**: Create tables + test endpoints

---

## Quick Fix (3 Steps)

### Step 1: Check if Tables Exist
```bash
node debug-schema.js
```

**Expected output:**
```
✅ cart_sessions          - EXISTS
✅ cart_items              - EXISTS
✅ customer_kyc_verifications - EXISTS
✅ vendor_kyb_verifications   - EXISTS
```

**If you see ❌ NOT FOUND**, proceed to Step 2.

### Step 2: Create the Tables
```bash
node setup-tables.js
```

This executes `CART_TRACKING_SETUP.sql` using your service role key.

**Expected output:**
```
✅ Read CART_TRACKING_SETUP.sql
[1/45] CREATE TABLE...
   ✅ OK
[2/45] CREATE INDEX...
   ✅ OK
...
✅ Setup complete!
```

### Step 3: Verify and Test
```bash
# Restart server
npm run dev

# In another terminal, test endpoints
node test-cart-endpoints.js
```

**Expected output:**
```
✅ Add Item          - PASS
✅ Sync Session      - PASS
✅ Get Items         - PASS
✅ Get Analytics     - PASS
✅ Remove Item       - PASS

Result: 5/5 tests passed
🎉 All tests passed! Cart tracking is working.
```

### Step 4: Verify Data Persistence
```bash
node verify-persistence.js
```

---

## Detailed Debugging

### Understanding the Error

**Browser Console Shows:**
```
POST http://localhost:5000/api/cart/session 500 (Internal Server Error)
```

**This means:**
1. ✅ Frontend sent request
2. ✅ Backend received request
3. ✅ Backend route exists
4. ❌ Database operation failed
5. ❌ Returned error to browser

### Root Cause Analysis

The cart routes try to write to tables that don't exist:

```javascript
// server/cart-routes.js, line ~50
const { data: sessionData, error: sessionError } = await supabase
  .from('cart_sessions')  // ❌ This table doesn't exist
  .insert({...})
```

When the table doesn't exist, Supabase returns SQL error → 500 response.

---

## Script Details

### 1. debug-schema.js
**Purpose**: Check which tables exist in your database

**What it does:**
- Connects using service role
- Attempts to query each required table
- Reports which tables exist
- Reports which tables are missing

**Usage:**
```bash
node debug-schema.js
```

**Output Example:**
```
✅ cart_sessions          - EXISTS
❌ cart_items             - NOT FOUND
⚠️  customer_kyc_verifications - ERROR: permission denied
```

---

### 2. setup-tables.js
**Purpose**: Create all required tables automatically

**What it does:**
- Reads CART_TRACKING_SETUP.sql
- Splits into individual SQL statements
- Executes each statement
- Reports status of each

**Usage:**
```bash
node setup-tables.js
```

**What it creates:**
- `cart_sessions` table
- `cart_items` table
- `customer_kyc_verifications` table
- `vendor_kyb_verifications` table
- Indexes (for performance)
- Helper functions (for status queries)

---

### 3. test-cart-endpoints.js
**Purpose**: Test all cart API endpoints

**What it does:**
- POSTs test data to `/api/cart/item/add`
- POSTs to `/api/cart/session`
- GETs from `/api/cart/:id/items`
- GETs from `/api/cart/:id/analytics`
- POSTs to `/api/cart/item/remove`
- Reports pass/fail for each

**Usage:**
```bash
node test-cart-endpoints.js
```

**Expected Results:**
```
✅ Add Item          - PASS
✅ Sync Session      - PASS
✅ Get Items         - PASS
✅ Get Analytics     - PASS
✅ Remove Item       - PASS
```

---

### 4. verify-persistence.js
**Purpose**: Confirm data was actually saved to database

**What it does:**
- Connects using service role
- Queries cart_sessions table
- Queries cart_items table
- Queries customer_kyc_verifications table
- Queries vendor_kyb_verifications table
- Shows sample records for each

**Usage:**
```bash
node verify-persistence.js
```

**Expected Output:**
```
📊 Cart Sessions:
   ✅ Found 3 sessions
   Sample: {id: "...", customer_id: "...", items_count: 1, ...}

📊 Cart Items:
   ✅ Found 5 items
   Sample: {id: "...", product_id: "...", action: "added", ...}
```

---

## Service Role vs JWT

### Service Role Key
- Can access database directly
- Has full permissions
- Used for admin operations
- Used in these scripts

### JWT Token
- Specific to logged-in user
- Limited permissions (RLS enforced)
- Used by frontend

**These scripts use service role because:**
- Need to create tables (admin operation)
- Need to bypass RLS for initial setup
- Need direct database access for debugging

---

## Troubleshooting

### "Missing environment variables"
```
❌ VITE_SUPABASE_URL not found
❌ SUPABASE_SERVICE_ROLE_KEY not found
```

**Fix**: Check your `.env` file
```bash
# .env should have:
VITE_SUPABASE_URL=https://xxxx.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGc...
```

### "Connection refused"
```
❌ Error: ECONNREFUSED 127.0.0.1:5432
```

**Fix**: Supabase is unreachable
- Check internet connection
- Verify SUPABASE_URL is correct
- Check if Supabase project is running

### "Permission denied"
```
⚠️  Error: permission denied for relation cart_sessions
```

**Fix**: Service role key doesn't have permissions
- Verify key is valid
- Check Supabase RLS policies

### Tables exist but endpoints still fail

**Check server logs:**
```bash
# Terminal where npm run dev is running
# Look for error messages

# Or check with curl:
curl -X POST http://localhost:5000/api/cart/session \
  -H "Content-Type: application/json" \
  -d '{"customer_id":"test","items":[]}'
```

---

## Full Debug Workflow

```bash
# 1. Check what tables exist
node debug-schema.js

# 2. If tables missing, create them
node setup-tables.js

# 3. Verify tables were created
node debug-schema.js

# 4. Restart backend
npm run dev

# 5. Test endpoints (in another terminal)
node test-cart-endpoints.js

# 6. Verify data in database
node verify-persistence.js

# 7. Check browser console
# - Navigate to app
# - Add item to cart
# - Check for errors
```

---

## Expected Behavior After Fix

### Browser Console (Should See)
```
✅ Configuration valid
✅ Supabase client initialized
[CART] Item added - product_123
POST /api/cart/item/add 200 (OK)
POST /api/cart/session 200 (OK)
```

### No More Errors
```
❌ POST http://localhost:5000/api/cart/session 500
❌ Failed to load resource: the server responded with a status of 500
```

---

## What Each Table Does

### cart_sessions
Tracks shopping sessions
```
id            - Unique session ID
customer_id   - Which customer
items_count   - How many items
total_amount  - Total value
created_at    - When it started
```

### cart_items
Tracks individual items added/removed
```
id              - Unique item record
cart_session_id - Which session
customer_id     - Who added it
product_id      - What product
action          - 'added' or 'removed'
quantity        - How many
price_cents     - What price
created_at      - When
```

### customer_kyc_verifications
Stores customer identity verification
```
id                          - Unique record
customer_id                 - Which customer
gatekeeper_verification_id  - Reference to Gatekeeper
full_name, email, phone     - Customer details
verification_status         - 'pending', 'approved', 'rejected'
gatekeeper_response         - Full response from Gatekeeper
```

### vendor_kyb_verifications
Stores vendor business verification
```
id                          - Unique record
vendor_id                   - Which vendor
gatekeeper_verification_id  - Reference to Gatekeeper
business_name, ein_tax_id   - Business details
verification_status         - 'pending', 'approved', 'rejected'
gatekeeper_response         - Full response from Gatekeeper
```

---

## Next Steps

1. **Run the debug scripts** above
2. **Create tables** if needed
3. **Restart server**
4. **Test in browser** - cart should work now
5. **Check verification** - data should be in database

**Result**: Cart tracking working, 500 errors gone ✅

