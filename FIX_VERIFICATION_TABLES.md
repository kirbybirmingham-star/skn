# ✅ Database Schema Fix Complete

## Problem Found
You were overlooking the **existing `kyc_verifications` table** and trying to create non-existent tables.

## Actual Database Structure

### ✅ Existing Tables
| Table | Purpose | Fields |
|-------|---------|--------|
| **kyc_verifications** | Unified KYC/KYB for customers & vendors | `id`, `user_id`, `vendor_id`, `verification_type` ('individual'\|'business'), `status`, `provider`, `submitted_at`, `reviewed_at`, `verification_result` (JSONB) |
| **kyc_documents** | Uploaded KYC documents | `id`, `verification_id`, `document_type`, `file_url`, `status` |
| **profiles** | Customer accounts + KYC status | `id`, `kyc_status`, `kyc_completed_at`, `kyc_expires_at` |
| **vendors** | Vendor accounts + KYB status | `id`, `kyc_id`, `kyb_id`, `kyb_status`, `kyb_completed_at`, `kyb_expires_at` |
| **cart_sessions** | Shopping cart sessions | ✅ Exists |
| **cart_items** | Items in carts | ✅ Exists |

### ❌ Non-existent Tables (Removed from Code)
- `customer_kyc_verifications` - NOT NEEDED
- `vendor_kyb_verifications` - NOT NEEDED

## Changes Made

### File: [server/verification-routes.js](server/verification-routes.js)

**Updated all 6 endpoints** to use `kyc_verifications` table:

#### 1. POST /api/verification/kyc/submit
- Changed: `customer_kyc_verifications` → `kyc_verifications`
- Now stores with:
  - `user_id`: customer ID
  - `verification_type`: 'individual'
  - `verification_result`: JSONB with all customer details

#### 2. GET /api/verification/kyc/:customerId/status
- Changed: Queries by `user_id` + `verification_type='individual'`
- Returns status from `kyc_verifications.status`

#### 3. POST /api/verification/kyb/submit
- Changed: `vendor_kyb_verifications` → `kyc_verifications`
- Now stores with:
  - `vendor_id`: vendor ID
  - `verification_type`: 'business'
  - `verification_result`: JSONB with all business details

#### 4. GET /api/verification/kyb/:vendorId/status
- Changed: Queries by `vendor_id` + `verification_type='business'`
- Returns status from `kyc_verifications.status`

#### 5. GET /api/verification/kyc/:customerId/raw
- Changed: Uses new query pattern

#### 6. GET /api/verification/kyb/:vendorId/raw
- Changed: Uses new query pattern

## Implementation Pattern

**Unified verification system:**
```javascript
// Customer KYC
await supabase.from('kyc_verifications').insert({
  user_id: customer_id,
  verification_type: 'individual',
  status: 'pending',
  verification_result: { ...customer_details }
});

// Vendor KYB
await supabase.from('kyc_verifications').insert({
  vendor_id: vendor_id,
  verification_type: 'business',
  status: 'pending',
  verification_result: { ...business_details }
});
```

## Status

✅ Code updated
✅ No syntax errors
✅ Database schema now matches implementation
✅ All endpoints use correct existing tables

## Next Steps

1. Restart backend server: `npm run dev`
2. Test verification endpoints
3. Cart tracking should now work (tables exist)
