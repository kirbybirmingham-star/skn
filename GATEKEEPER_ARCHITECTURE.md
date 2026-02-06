# Marketplace Architecture: Gatekeeper as Modular Verification Service

## Overview

Gatekeeper is designed as a **modular, pluggable verification service** for the marketplace. It provides specialized verification capabilities but does **not** persist marketplace data. The marketplace manages all its own data storage and business logic.

## Architecture Pattern

```
Marketplace (Business Logic & Data Storage)
    ↓
Verification Service (Gatekeeper)
    ├── Payment Verification (Card validation, charges, refunds)
    ├── KYC Verification (Customer identity verification)
    └── KYB Verification (Business/Vendor verification)
```

## Core Principle

**Separation of Concerns:**
- **Gatekeeper**: Verification logic only (what is valid? who is legitimate?)
- **Marketplace**: Data persistence and business rules (store results, enforce policy)

---

## Service Breakdown

### 1. Payment Processing (Gatekeeper Module)

**Gatekeeper Routes:** `/api/gatekeeper/*`
- `POST /validate-card` - Card validation logic
- `POST /charge` - Create payment
- `POST /refund` - Refund payment
- `GET /payment/:id` - Check payment status
- `POST /webhook` - Handle payment callbacks

**Marketplace Responsibility:**
- Store payment records in `payments` table
- Create/update orders in `orders` table
- Manage order items in `order_items` table
- Handle order status transitions via `orderStatusManager.js`

**Example Flow:**
```
Frontend → Submit payment with card token
         ↓
Marketplace (POST /charge) → Call Gatekeeper
                          ↓
                    Gatekeeper validates & charges
                          ↓
                    Returns payment_id + status
                          ↓
Marketplace stores to payments table
         ↓
Creates/updates orders
         ↓
Updates order status to 'paid'
```

---

### 2. Customer KYC Verification (Gatekeeper Module)

**Gatekeeper Routes:** `/api/gatekeeper/kyc`
- `POST /kyc` - Submit KYC data to Gatekeeper
- `GET /verification/:id/status` - Check verification status

**Marketplace Routes:** `/api/verification/kyc/*` (NEW)
- `POST /kyc/submit` - Submit KYC + persist to marketplace
- `GET /kyc/:customerId/status` - Get customer verification status
- `GET /kyc/:customerId/raw` - Get full verification details (admin)

**Marketplace Data Storage:**
- Table: `customer_kyc_verifications`
- Stores: Full customer identity data, document references, verification status
- Gatekeeper Response: Stored as JSONB for audit trail

**Example Flow:**
```
Customer → Submit KYC (name, DOB, documents, selfie)
        ↓
Marketplace (/api/verification/kyc/submit) 
        ↓
Call Gatekeeper for KYC verification logic
        ↓
Gatekeeper returns verification_id + status
        ↓
Marketplace stores full record in customer_kyc_verifications
        ↓
Return verification_id to customer
        ↓
Customer can check status via /kyc/:customerId/status
```

**Database Schema:**
```sql
customer_kyc_verifications {
  id (UUID primary key)
  customer_id (TEXT unique)
  gatekeeper_verification_id (TEXT) - Reference to Gatekeeper
  full_name, date_of_birth, email, phone
  address, city, state, postal_code, country
  document_type, document_number, document_image_url
  selfie_image_url
  verification_status ('pending', 'approved', 'rejected')
  rejection_reason (optional)
  gatekeeper_response (JSONB) - Full Gatekeeper response for audit
  submitted_at, verified_at, updated_at
}
```

---

### 3. Vendor KYB Verification (Gatekeeper Module)

**Gatekeeper Routes:** `/api/gatekeeper/kyb`
- `POST /kyb` - Submit KYB data to Gatekeeper
- `GET /verification/:id/status` - Check verification status

**Marketplace Routes:** `/api/verification/kyb/*` (NEW)
- `POST /kyb/submit` - Submit KYB + persist to marketplace
- `GET /kyb/:vendorId/status` - Get vendor verification status
- `GET /kyb/:vendorId/raw` - Get full verification details (admin)

**Marketplace Data Storage:**
- Table: `vendor_kyb_verifications`
- Stores: Full business data, EIN, beneficial owners, document references, verification status
- Gatekeeper Response: Stored as JSONB for audit trail

**Example Flow:**
```
Vendor → Submit KYB (business name, EIN, owners, documents)
      ↓
Marketplace (/api/verification/kyb/submit)
      ↓
Call Gatekeeper for KYB verification logic
      ↓
Gatekeeper returns verification_id + status
      ↓
Marketplace stores full record in vendor_kyb_verifications
      ↓
Return verification_id to vendor
      ↓
Vendor can check status via /kyb/:vendorId/status
```

**Database Schema:**
```sql
vendor_kyb_verifications {
  id (UUID primary key)
  vendor_id (UUID unique, references vendors)
  gatekeeper_verification_id (TEXT) - Reference to Gatekeeper
  business_name, business_registration_number, business_type
  ein_tax_id, business_address, business_city, state, postal_code, country
  authorized_representative_name, title, email
  beneficial_owners (JSONB array)
  company_registration_document_url
  ownership_verification_document_url
  beneficial_ownership_declaration_url
  verification_status ('pending', 'approved', 'rejected')
  rejection_reason (optional)
  gatekeeper_response (JSONB) - Full Gatekeeper response for audit
  submitted_at, verified_at, updated_at
}
```

---

### 4. Cart Tracking (Marketplace Module)

**Marketplace Routes:** `/api/cart/*`
- `POST /session` - Log cart session
- `POST /item/add` - Log item addition
- `POST /item/remove` - Log item removal
- `GET /:customerId/items` - Retrieve cart items
- `GET /:customerId/analytics` - Get cart metrics

**Marketplace Data Storage:**
- Tables: `cart_sessions`, `cart_items`
- Purpose: Track customer shopping behavior

**Note:** Cart tracking is purely marketplace concern. Gatekeeper has no involvement.

---

## Route Organization

```
/api/gatekeeper/*          → Payment verification logic only
                             ├── validate-card
                             ├── charge
                             ├── refund
                             ├── webhook
                             ├── kyc (Gatekeeper logic)
                             └── kyb (Gatekeeper logic)

/api/verification/*        → Marketplace KYC/KYB persistence
                             ├── kyc/submit
                             ├── kyc/:customerId/status
                             ├── kyb/submit
                             └── kyb/:vendorId/status

/api/cart/*               → Marketplace cart tracking
                             ├── session
                             ├── item/add
                             ├── item/remove
                             ├── :customerId/items
                             └── :customerId/analytics

/api/orders/*             → Marketplace order management
/api/vendor/*             → Marketplace vendor management
/api/profile/*            → Marketplace profile management
(other marketplace routes)
```

---

## Verification Status Queries

### Helper Functions

**For KYC:**
```sql
SELECT * FROM get_customer_kyc_status('customer_id');
-- Returns: is_verified, verification_status, verified_at
```

**For KYB:**
```sql
SELECT * FROM get_vendor_kyb_status(vendor_id::uuid);
-- Returns: is_verified, verification_status, verified_at
```

### Business Logic Examples

**Allow payment only if customer is KYC approved:**
```javascript
const { data: kycStatus } = await supabase.rpc('get_customer_kyc_status', {
  p_customer_id: customerId
});

if (!kycStatus?.is_verified) {
  return res.status(403).json({ error: 'KYC verification required' });
}
```

**Show vendor products only if KYB approved:**
```javascript
const { data: kybStatus } = await supabase.rpc('get_vendor_kyb_status', {
  p_vendor_id: vendorId
});

if (!kybStatus?.is_verified) {
  return res.status(403).json({ error: 'Vendor not verified' });
}
```

---

## Implementation Checklist

- [x] **gatekeeper-routes.js** - Payment verification only
- [x] **verification-routes.js** - KYC/KYB marketplace persistence
- [x] **cart-routes.js** - Cart tracking (marketplace)
- [x] **CART_TRACKING_SETUP.sql** - Database tables for cart + KYC/KYB
- [ ] **Run SQL** - User must execute CART_TRACKING_SETUP.sql in Supabase
- [ ] **Frontend endpoints** - Update to call /api/verification/* instead of /api/gatekeeper/kyc/kyb
- [ ] **Restart server** - After all changes are deployed

---

## Key Benefits of This Architecture

1. **Modularity**: Gatekeeper can be replaced with another verification service
2. **Data Ownership**: Marketplace controls all its data
3. **Audit Trail**: Full Gatekeeper responses stored for compliance
4. **Flexibility**: Business logic can be adjusted without touching Gatekeeper
5. **Scalability**: Each service can scale independently
6. **Testability**: Can mock Gatekeeper for testing marketplace logic

---

## Migration Path

If you need to switch verification providers:
1. Create new verification service adapter
2. Update `/api/verification/*` routes to call new service
3. No changes needed to marketplace database or frontend
4. Gatekeeper becomes optional

