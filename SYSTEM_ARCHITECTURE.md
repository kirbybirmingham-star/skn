# System Architecture Visualization

## Complete System Map

```
┌───────────────────────────────────────────────────────────────────┐
│                         MARKETPLACE FRONTEND                      │
│                    (React Single Page App)                        │
└──────────────────────────┬──────────────────────────────────────┘
                           │
        ┌──────────────────┼──────────────────┐
        │                  │                  │
        ▼                  ▼                  ▼
┌──────────────────┐ ┌───────────────┐ ┌──────────────────┐
│  /api/gatekeeper │ │/api/verification
│  (Payment        │ │(KYC/KYB Persist)│ │  /api/cart
│   Processing)    │ │                 │ │ (Cart Tracking)
│                  │ │                 │ │
│ ┌──────────────┐ │ │ ┌─────────────┐ │ │ ┌──────────────┐
│ │validate-card │ │ │ │kyc/submit   │ │ │ │item/add     │
│ │charge        │ │ │ │kyc/status   │ │ │ │item/remove  │
│ │refund        │ │ │ │kyb/submit   │ │ │ │session      │
│ │payment/:id   │ │ │ │kyb/status   │ │ │ │:id/items    │
│ └──────────────┘ │ │ └─────────────┘ │ │ └──────────────┘
└─────────┬────────┘ └────────┬────────┘ └────────┬─────────┘
          │                   │                   │
          ▼                   ▼                   ▼
┌──────────────────────────────────────────────────────────────────┐
│             MARKETPLACE BACKEND (Node.js/Express)               │
│                     skn-main-standalone                         │
├──────────────────────────────────────────────────────────────────┤
│                                                                  │
│  ┌────────────────────────┐  ┌──────────────────────────────┐  │
│  │  Route Handlers        │  │   Business Logic             │  │
│  ├────────────────────────┤  ├──────────────────────────────┤  │
│  │gatekeeper-routes.js    │  │orderStatusManager.js         │  │
│  │  ↓                     │  │cartTrackingService.js        │  │
│  │ Gatekeeper             │  │commission-payouts.js         │  │
│  │ (payment logic)        │  │emailService.js               │  │
│  │                        │  │analytics.js                  │  │
│  │verification-routes.js  │  │onboarding.js                 │  │
│  │  ↓                     │  │payouts.js                    │  │
│  │ Gatekeeper             │  │notifications.js              │  │
│  │ (KYC/KYB logic)        │  │(many more...)                │  │
│  │ ↓                      │  │                              │  │
│  │ Marketplace DB         │  │                              │  │
│  │ (store results)        │  │                              │  │
│  │                        │  │                              │  │
│  │cart-routes.js          │  │                              │  │
│  │  ↓                     │  │                              │  │
│  │ Marketplace DB         │  │                              │  │
│  │ (store cart data)      │  │                              │  │
│  └────────────────────────┘  └──────────────────────────────┘  │
│                                                                  │
└──────────────────────────────┬─────────────────────────────────┘
                               │
           ┌───────────────────┼───────────────────┐
           │                   │                   │
           ▼                   ▼                   ▼
┌──────────────────────┐  ┌──────────────────┐  ┌──────────────────┐
│  SUPABASE DATABASE   │  │  GATEKEEPER      │  │  THIRD PARTIES   │
│  (Marketplace Data)  │  │  (Verification   │  │  (Email, Payment │
│                      │  │   Service)       │  │   Processors)    │
│ ┌──────────────────┐ │  │                  │  │                  │
│ │ customers        │ │  │ ┌──────────────┐ │  │ ┌──────────────┐ │
│ │ vendors          │ │  │ │KYC Logic     │ │  │ │Email Service │ │
│ │ orders           │ │  │ │KYB Logic     │ │  │ │SMS Service   │ │
│ │ order_items      │ │  │ │Payment       │ │  │ │Document      │ │
│ │ payments         │ │  │ │Validation    │ │  │ │Verification  │ │
│ │ products         │ │  │ └──────────────┘ │  │ └──────────────┘ │
│ │ inventory        │ │  │                  │  │                  │
│ │ reviews          │ │  │ ┌──────────────┐ │  │                  │
│ │ cart_sessions    │ │  │ │No Data       │ │  │                  │
│ │ cart_items       │ │  │ │Persistence   │ │  │                  │
│ │ customer_kyc_    │ │  │ │(returns      │ │  │                  │
│ │  verifications   │ │  │ │results only) │ │  │                  │
│ │ vendor_kyb_      │ │  │ └──────────────┘ │  │                  │
│ │  verifications   │ │  │                  │  │                  │
│ │ refunds          │ │  │                  │  │                  │
│ │ (+ many more)    │ │  │                  │  │                  │
│ └──────────────────┘ │  └──────────────────┘  └──────────────────┘
└──────────────────────┘
```

---

## Data Flow: Payment Processing

```
┌─────────┐
│Customer │
└────┬────┘
     │ Enters card details
     ▼
┌──────────────────────────────────────┐
│ Frontend: Payment Form               │
│ - Card number, exp, CVC              │
└────┬─────────────────────────────────┘
     │
     │ POST /api/gatekeeper/validate-card
     ▼
┌──────────────────────────────────────┐
│ Marketplace: gatekeeper-routes.js    │
│ - Receive card data                  │
└────┬─────────────────────────────────┘
     │
     │ Call GatekeeperService.validateBillingMethod()
     ▼
┌──────────────────────────────────────┐
│ Gatekeeper (External Service)        │
│ - Validate card format               │
│ - Check against fraud database       │
│ - Return: token + brand + last4      │
└────┬─────────────────────────────────┘
     │ Return token
     ▼
┌──────────────────────────────────────┐
│ Frontend: Receive token              │
│ - Store securely (never card data!)  │
└────┬─────────────────────────────────┘
     │
     │ POST /api/gatekeeper/charge {token, amount, items}
     ▼
┌──────────────────────────────────────┐
│ Marketplace: gatekeeper-routes.js    │
│ - Receive token + amount             │
└────┬─────────────────────────────────┘
     │
     │ Call GatekeeperService.createPayment()
     ▼
┌──────────────────────────────────────┐
│ Gatekeeper (External Service)        │
│ - Charge card                        │
│ - Return: payment_id + status        │
└────┬─────────────────────────────────┘
     │ Return payment_id + status
     ▼
┌──────────────────────────────────────┐
│ Marketplace Database                 │
│ - INSERT payments {payment_id}       │
│ - INSERT orders {order_id}           │
│ - INSERT order_items {items}         │
│ - UPDATE orders SET status='paid'    │
└────┬─────────────────────────────────┘
     │
     │ Return success to frontend
     ▼
┌──────────────────────────────────────┐
│ Frontend: Show confirmation          │
│ - Order number                       │
│ - Delivery estimate                  │
└──────────────────────────────────────┘
```

---

## Data Flow: KYC Verification

```
┌─────────┐
│Customer │
└────┬────┘
     │ Wants to increase buying limits
     ▼
┌──────────────────────────────────────┐
│ Frontend: KYC Form                   │
│ - Full name                          │
│ - Date of birth                      │
│ - Address                            │
│ - Identity document                  │
│ - Selfie                             │
└────┬─────────────────────────────────┘
     │
     │ POST /api/verification/kyc/submit
     ▼
┌──────────────────────────────────────┐
│ Marketplace: verification-routes.js  │
│ - Receive KYC data                   │
└────┬─────────────────────────────────┘
     │
     │ Call GatekeeperService.submitKYCVerification()
     ▼
┌──────────────────────────────────────┐
│ Gatekeeper (External Service)        │
│ - Verify identity                    │
│ - Check against fraud DB             │
│ - Process documents                  │
│ - Return: verification_id + status   │
└────┬─────────────────────────────────┘
     │ Return verification_id + status
     ▼
┌──────────────────────────────────────┐
│ Marketplace Database                 │
│ - INSERT customer_kyc_verifications  │
│   {customer_id, full_name, email,    │
│    document_type, verification_id,   │
│    status, gatekeeper_response}      │
└────┬─────────────────────────────────┘
     │
     │ Return verification_id to frontend
     ▼
┌──────────────────────────────────────┐
│ Frontend: Show status                │
│ - "Verification pending"             │
│ - Check back later                   │
└────┬─────────────────────────────────┘
     │
     │ Later: GET /api/verification/kyc/:id/status
     ▼
┌──────────────────────────────────────┐
│ Marketplace: verification-routes.js  │
│ - Query customer_kyc_verifications   │
│ - Return: status + verified_at       │
└────┬─────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────┐
│ Frontend: Update status              │
│ - "Verification approved"            │
│ - Buying limits increased            │
└──────────────────────────────────────┘
```

---

## Data Flow: Cart Tracking

```
┌─────────┐
│Customer │
└────┬────┘
     │ Browse products
     │
     │ Click "Add to Cart"
     ▼
┌──────────────────────────────────────┐
│ Frontend: useCart hook               │
│ - Add item to local state            │
│ - Call addToCart()                   │
└────┬─────────────────────────────────┘
     │
     │ POST /api/cart/item/add
     │ {customer_id, product_id, qty}
     ▼
┌──────────────────────────────────────┐
│ Marketplace: cart-routes.js          │
│ - Receive item data                  │
└────┬─────────────────────────────────┘
     │
     │ INSERT cart_items
     │ {product_id, customer_id, action='added'}
     ▼
┌──────────────────────────────────────┐
│ Marketplace Database                 │
│ - Store in cart_items table          │
│ - Include timestamp                  │
│ - Track source (product_page)        │
└────┬─────────────────────────────────┘
     │
     │ Return success
     ▼
┌──────────────────────────────────────┐
│ Frontend: Cart updated               │
│ - Show "Item added" notification     │
│ - Update cart count                  │
└────┬─────────────────────────────────┘
     │
     │ Customer continues shopping...
     │
     │ Every 2 seconds: POST /api/cart/session
     │ {customer_id, items: [...]}
     ▼
┌──────────────────────────────────────┐
│ Marketplace: cart-routes.js          │
│ - Receive full cart state            │
└────┬─────────────────────────────────┘
     │
     │ INSERT cart_sessions
     │ INSERT cart_items (for batch items)
     ▼
┌──────────────────────────────────────┐
│ Marketplace Database                 │
│ - Sync cart state                    │
│ - Update item counts                 │
│ - Track total amount                 │
└────┬─────────────────────────────────┘
     │
     │ Later: GET /api/cart/:id/analytics
     ▼
┌──────────────────────────────────────┐
│ Marketplace: cart-routes.js          │
│ - Query cart_analytics view          │
│ - Return: sessions, items added,     │
│   unique products, vendors           │
└────┬─────────────────────────────────┘
     │
     ▼
┌──────────────────────────────────────┐
│ Admin Dashboard                      │
│ - See customer shopping patterns     │
│ - Track cart abandonment             │
│ - Optimize recommendations           │
└──────────────────────────────────────┘
```

---

## Service Interaction Map

```
                    ┌─────────────────────┐
                    │    MARKETPLACE      │
                    │   (Front + Backend)  │
                    └──────────┬──────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
   ┌─────────────┐        ┌──────────┐       ┌─────────────┐
   │ GATEKEEPER  │        │DATABASE  │       │  SERVICES   │
   │             │        │(Supabase)│       │(Email, etc) │
   │ - Payment   │        │          │       │             │
   │ - KYC       │        │ Stores:  │       │ Triggered   │
   │ - KYB       │        │ - Carts  │       │ by events   │
   │             │        │ - Orders │       │             │
   │ Returns:    │        │ - KYC    │       │             │
   │ - Results   │        │ - KYB    │       │             │
   │ - Status    │        │ - All    │       │             │
   │             │        │   data   │       │             │
   │ Does NOT    │        │          │       │             │
   │ persist     │        │          │       │             │
   │ marketplace │        │          │       │             │
   │ data        │        │          │       │             │
   └─────────────┘        └──────────┘       └─────────────┘
```

---

## Request/Response Examples

### Example 1: KYC Submission

**Request:**
```javascript
POST /api/verification/kyc/submit
Content-Type: application/json

{
  "customer_id": "cust_12345",
  "full_name": "John Doe",
  "date_of_birth": "1990-01-15",
  "email": "john@example.com",
  "phone": "+1-555-0123",
  "address": "123 Main St",
  "city": "Springfield",
  "state": "IL",
  "postal_code": "62701",
  "country": "US",
  "document_type": "passport",
  "document_number": "N123456789",
  "document_image_url": "https://cdn.example.com/docs/doc123.pdf",
  "selfie_image_url": "https://cdn.example.com/selfies/selfie123.jpg"
}
```

**Marketplace Processing:**
1. Call Gatekeeper.submitKYCVerification() with all data
2. Gatekeeper returns: `{id: "kyc_abc123", status: "pending"}`
3. Store in `customer_kyc_verifications`:
   - customer_id: "cust_12345"
   - gatekeeper_verification_id: "kyc_abc123"
   - full_name: "John Doe"
   - document_type: "passport"
   - verification_status: "pending"
   - gatekeeper_response: {...full response...}

**Response:**
```javascript
{
  "success": true,
  "verification_id": "uuid-from-marketplace",
  "gatekeeper_verification_id": "kyc_abc123",
  "status": "pending",
  "message": "KYC verification submitted and stored"
}
```

### Example 2: Check KYC Status

**Request:**
```javascript
GET /api/verification/kyc/cust_12345/status
```

**Marketplace Processing:**
1. Query `customer_kyc_verifications WHERE customer_id = "cust_12345"`
2. Return current record

**Response:**
```javascript
{
  "verified": false,
  "status": "pending",
  "verified_at": null,
  "rejection_reason": null,
  "submitted_at": "2026-01-27T10:30:00Z"
}
```

### Example 3: Payment Processing

**Request:**
```javascript
POST /api/gatekeeper/charge
Content-Type: application/json

{
  "token": "card_token_from_validation",
  "customer_id": "cust_12345",
  "amount": 9999,  // cents
  "currency": "XCD",
  "order_id": "optional_existing_order",
  "vendor_id": "vendor_abc",
  "items": [
    {
      "product_id": "prod_123",
      "name": "Product Name",
      "quantity": 2,
      "price": 49.99
    }
  ]
}
```

**Marketplace Processing:**
1. Call GatekeeperService.createPayment()
2. Gatekeeper returns: `{id: "pay_xyz789", status: "succeeded", ...}`
3. Store in marketplace:
   - INSERT payments: {payment_id: "pay_xyz789", amount: 9999, status: "succeeded"}
   - INSERT orders: {payment_id: "pay_xyz789", total_amount_cents: 9999}
   - INSERT order_items: {order_id, product_id, quantity, price}
   - UPDATE orders SET status: "paid"

**Response:**
```javascript
{
  "success": true,
  "payment_id": "pay_xyz789",
  "status": "succeeded",
  "amount": 9999,
  "currency": "XCD",
  "order_id": "order_new_id",
  "items_count": 1
}
```

---

## Database Table Relationships

```
┌──────────────────────────┐
│      customers           │
│ ─────────────────────── │
│ id (UUID)               │
│ email                   │
│ name                    │
└────────────┬────────────┘
             │ 1:1
             │
             ▼
┌──────────────────────────┐
│customer_kyc_verifications│
│ ─────────────────────── │
│ id (UUID)               │
│ customer_id (TEXT)      │
│ verification_status     │
│ gatekeeper_verification_│
│   id                    │
│ gatekeeper_response     │
└──────────────────────────┘

┌──────────────────────────┐
│      vendors            │
│ ─────────────────────── │
│ id (UUID)               │
│ name                    │
│ business_name           │
└────────────┬────────────┘
             │ 1:1
             │
             ▼
┌──────────────────────────┐
│ vendor_kyb_verifications │
│ ─────────────────────── │
│ id (UUID)               │
│ vendor_id (UUID)        │
│ verification_status     │
│ gatekeeper_verification_│
│   id                    │
│ gatekeeper_response     │
└──────────────────────────┘

┌──────────────────────────┐
│ customers               │
│ ─────────────────────── │
│ id (UUID)               │
└────────────┬────────────┘
             │ 1:N
             │
             ▼
┌──────────────────────────┐
│   cart_sessions         │
│ ─────────────────────── │
│ id (UUID)               │
│ customer_id (TEXT)      │
│ items_count             │
└────────────┬────────────┘
             │ 1:N
             │
             ▼
┌──────────────────────────┐
│   cart_items            │
│ ─────────────────────── │
│ id (UUID)               │
│ cart_session_id (UUID)  │
│ customer_id (TEXT)      │
│ product_id (UUID)       │
│ action ('added'/'removed')
└──────────────────────────┘
```

