# Dashboard Debug Guide

## Issue: Dashboard Not Populating Stored Data

### What I've Done
I've added comprehensive logging throughout the dashboard data flow to help identify exactly where the data is being lost. The logging will appear in:

1. **Browser Console** (Press F12 or right-click → Inspect → Console tab)
2. **Terminal** (where you run `npm run dev`)

### Enhanced Logging Points

#### Frontend (Browser Console - F12)
```
[VENDOR_DASHBOARD] - Debug logs from Dashboard component
[EcommerceApi] - Debug logs from API wrapper function
```

#### Backend (Terminal where server runs)
```
[Dashboard] - Debug logs from dashboard.js endpoint
```

### How to Test

#### 1. Start the Development Server
```bash
npm run dev
```

#### 2. Open Your Dashboard
- Navigate to `/dashboard/vendor` in your browser
- Open Developer Tools: Press **F12** or **Ctrl+Shift+I**
- Go to the **Console** tab

#### 3. Watch the Logs
You should see logs like:
```
[VENDOR_DASHBOARD] Starting dashboard data fetch for user: <user-id>
[VENDOR_DASHBOARD] Context vendor: { id: "...", business_name: "...", onboarding_status: "..." }
[EcommerceApi] Calling GET /api/dashboard/vendor/<vendor-id>
[EcommerceApi] Dashboard response status: 200
[EcommerceApi] Dashboard data parsed: { totalRevenue: 0, totalOrders: 0, ... }
[VENDOR_DASHBOARD] Dashboard API response: { totalRevenue: 0, totalOrders: 0, ... }
```

### Debugging Steps

#### Step 1: Is Vendor Being Loaded?
Look for:
```
[VENDOR_DASHBOARD] Context vendor: { ... }
```

**If you see this:**
- ✅ Vendor is loaded, move to Step 2

**If you see "Context vendor: null":**
- ❌ User is not a vendor
- ❌ Check: Is user logged in?
- ❌ Check: Does user have a vendor record?
- ❌ Check: Did vendor creation complete successfully?

#### Step 2: Is API Being Called?
Look for:
```
[EcommerceApi] Calling GET /api/dashboard/vendor/...
[EcommerceApi] Dashboard response status: 200
```

**If you see status 200:**
- ✅ API is responding, move to Step 3

**If you see a different status (404, 500, etc):**
- ❌ Check the error message in logs
- ❌ Check backend logs in terminal for `[Dashboard]` error messages
- ❌ May indicate server issue or incorrect vendor ID

#### Step 3: Is Data Being Returned?
Look for:
```
[EcommerceApi] Dashboard data parsed: { totalRevenue: X, totalOrders: Y, ... }
[VENDOR_DASHBOARD] Dashboard API response: { totalRevenue: X, totalOrders: Y, ... }
```

**If totalOrders > 0:**
- ✅ Vendor has orders, data should display

**If totalOrders === 0:**
- ⚠️ No orders found for vendor
- Check: Does vendor have any orders in database?
- Check: Are orders linked to this vendor via order_items table?
- Check: Are order statuses "paid" or "fulfilled"?

### Backend Logging

When you run `npm run dev`, watch the terminal for logs like:

```
[Dashboard] GET /vendor/:vendorId - vendorId: 00000000-0000-0000-0000-000000000001
[Dashboard] Fetching order items for vendor: ...
[Dashboard] Order items found: 4
[Dashboard] Unique order IDs: 2
[Dashboard] All orders found: 2
[Dashboard] Order statuses: paid,paid
[Dashboard] Paid/fulfilled orders: 2
[Dashboard] Returning dashboard data: { totalRevenue: 12999, totalOrders: 2, averageOrderValue: 6499.5 }
```

**If no logs appear:**
- ❌ API endpoint not being called
- ❌ Check browser console for fetch errors
- ❌ Check CORS issues

**If "Order items found: 0":**
- ❌ No orders in order_items table for this vendor
- ❌ This is the root cause of 0 values

### Common Issues and Solutions

#### Issue 1: "Dashboard API response: { totalRevenue: 0, totalOrders: 0, ... }"
**Cause:** Vendor has no orders in order_items table
**Solution:**
1. Create a test order for the vendor
2. Ensure order_items record has correct `vendor_id`
3. Ensure order status is "paid" or "fulfilled"

#### Issue 2: "No vendor data returned - user may not be a vendor"
**Cause:** User doesn't have vendor record
**Solution:**
1. Ensure user completed onboarding
2. Check: Did `POST /api/vendor` succeed?
3. Check vendors table: `SELECT * FROM vendors WHERE user_id = '<user-id>'`

#### Issue 3: "Dashboard response status: 500"
**Cause:** Backend error
**Solution:**
1. Check backend logs in terminal for `[Dashboard] Error...`
2. Fix the error
3. Restart server

#### Issue 4: "Dashboard response status: 404"
**Cause:** Vendor ID is incorrect or not being passed
**Solution:**
1. Check browser console: is vendor.id populated?
2. Check URL being called: should be `/api/dashboard/vendor/<uuid>`
3. Verify UUID format is correct

### Database Queries to Check

If metrics show 0, verify data exists:

```sql
-- Check if vendor exists
SELECT * FROM vendors WHERE id = '<vendor-id>';

-- Check if orders exist for vendor
SELECT oi.* FROM order_items oi 
WHERE oi.vendor_id = '<vendor-id>';

-- Check order statuses
SELECT o.id, o.status FROM orders o
WHERE o.id IN (
  SELECT DISTINCT oi.order_id FROM order_items oi 
  WHERE oi.vendor_id = '<vendor-id>'
);

-- Check total for vendor
SELECT SUM(oi.total_price) as revenue, COUNT(DISTINCT oi.order_id) as order_count
FROM order_items oi
WHERE oi.vendor_id = '<vendor-id>'
  AND oi.order_id IN (
    SELECT id FROM orders WHERE status IN ('paid', 'fulfilled')
  );
```

### Next Steps

1. Open `/dashboard/vendor` in browser
2. Press F12 to open console
3. Look for the logs mentioned above
4. Share the logs you see (just the `[VENDOR_DASHBOARD]`, `[EcommerceApi]`, and `[Dashboard]` lines)
5. I can tell you exactly what's wrong

### Summary

- ✅ All logging is now in place
- ✅ Frontend and backend both logging data flow
- ✅ Should be able to pinpoint exact issue
- 🔄 Run dashboard and check console logs

The issue is almost certainly that either:
1. **Vendor isn't being loaded** (authentication/profile issue)
2. **Vendor has no orders** (test data issue)
3. **Orders aren't linked correctly** (database schema issue)

With the enhanced logging, we'll know which one immediately!
