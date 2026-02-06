# Gatekeeper Integration - Visual Architecture & Flow Diagrams

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Frontend (React)                         │
├─────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  PaymentPage.jsx                                           │ │
│  │  • Card input form                                         │ │
│  │  • Real-time validation                                    │ │
│  │  • Auto-formatting                                         │ │
│  │  • Error handling                                          │ │
│  └──────┬─────────────────────────────────────────────────────┘ │
│         │                                                        │
│         │ 1. POST /api/gatekeeper/validate-card               │
│         │ 2. POST /api/gatekeeper/charge                      │
│         │ 3. UPDATE profiles in Supabase                      │
│         │                                                        │
└─────────┼────────────────────────────────────────────────────────┘
          │
          │
┌─────────▼────────────────────────────────────────────────────────┐
│                    Backend (Node.js/Express)                     │
├──────────────────────────────────────────────────────────────────┤
│                                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  server/index.js                                           │ │
│  │  • Routes setup                                            │ │
│  │  • CORS configuration                                      │ │
│  │  • Middleware initialization                              │ │
│  └────────────────────────────────────────────────────────────┘ │
│                           │                                      │
│                           ▼                                      │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  server/gatekeeper-routes.js                               │ │
│  │  • 9 REST endpoints                                        │ │
│  │  • Request validation                                      │ │
│  │  • Response handling                                       │ │
│  │  • Webhook processing                                      │ │
│  └────────────┬───────────────────────────────────────────────┘ │
│               │                                                   │
│               ▼                                                   │
│  ┌────────────────────────────────────────────────────────────┐ │
│  │  server/gatekeeper-service.js                              │ │
│  │  • validateBillingMethod()                                 │ │
│  │  • createPayment()                                         │ │
│  │  • refundPayment()                                         │ │
│  │  • storeBillingMethod()                                    │ │
│  │  • createLedgerEntry()                                     │ │
│  └───────────┬──────────────────────────────────────────────┬─┘ │
│              │                                              │    │
└──────────────┼──────────────────────────────────────────────┼────┘
               │                                              │
    ┌──────────▼───────────┐                    ┌────────────▼────┐
    │                      │                    │                 │
    ▼                      ▼                    ▼                 ▼
┌─────────────────┐  ┌──────────────┐    ┌──────────────┐   ┌────────────┐
│ Gatekeeper API  │  │  Supabase    │    │ Supabase SQL │   │ Analytics  │
│                 │  │  Realtime    │    │   Database   │   │  & Logging │
│ • Charge card   │  │              │    │              │   │            │
│ • Validate card │  │ • Send events│    │ • Payments   │   │ • Metrics  │
│ • Refund        │  │ • Webhooks   │    │ • Ledger     │   │ • Errors   │
│ • Status        │  │              │    │ • Methods    │   │            │
└─────────────────┘  └──────────────┘    └──────────────┘   └────────────┘
```

---

## Payment Processing Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                    1. USER INITIATES PAYMENT                     │
└─────────────────────────────────────────────────────────────────┘
                                │
                                ▼
        ┌───────────────────────────────────────────┐
        │  User navigates to:                       │
        │  /payment?tier=Professional&price=XCD 150│
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  PaymentPage Loads                        │
        │  • Display tier details                  │
        │  • Show price and features               │
        │  • Render card form                      │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│              2. CARD INPUT & CLIENT VALIDATION                   │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  User enters card details:                │
        │  • Card Number: 4242 4242 4242 4242      │
        │  • Expiry: 12/25                         │
        │  • CVC: 123                              │
        │  • Name: John Doe                        │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Frontend Validation                      │
        │  ✓ 16-digit card number                  │
        │  ✓ MM/YY expiry format                   │
        │  ✓ 3-4 digit CVC                         │
        │  ✓ Cardholder name not empty            │
        └───────────┬──────────────────────────────┘
                    │
                    ▼ (Validation passes)
┌─────────────────────────────────────────────────────────────────┐
│              3. VALIDATE CARD (BACKEND)                          │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  POST /api/gatekeeper/validate-card      │
        │  {                                        │
        │    "card_number": "4242...",             │
        │    "exp_month": "12",                    │
        │    "exp_year": "25",                     │
        │    "cvc": "123",                         │
        │    "cardholder_name": "John Doe",       │
        │    "customer_id": "user_123"             │
        │  }                                        │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  gatekeeper-routes.js validates-card      │
        │  handler receives request                 │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  gatekeeper-service.js calls:             │
        │  validateBillingMethod()                  │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  HTTP POST to Gatekeeper API              │
        │  (external payment processor)             │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Gatekeeper validates & tokenizes card    │
        │  Returns: billing_method_id               │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Store in Supabase billing_methods table  │
        └───────────┬──────────────────────────────┘
                    │
                    ▼ (Response sent to frontend)
        ┌───────────────────────────────────────────┐
        │  Frontend receives:                       │
        │  {                                        │
        │    "success": true,                      │
        │    "billing_method_id": "method_xxx",    │
        │    "last4": "4242",                      │
        │    "brand": "VISA"                       │
        │  }                                        │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│              4. PROCESS PAYMENT (BACKEND)                        │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  POST /api/gatekeeper/charge              │
        │  {                                        │
        │    "customer_id": "user_123",            │
        │    "billing_method_id": "method_xxx",    │
        │    "amount": 150,                        │
        │    "currency": "XCD",                    │
        │    "description": "Professional Tier"    │
        │  }                                        │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  gatekeeper-routes.js charge handler      │
        │  calls gatekeeper-service.js              │
        │  createPayment()                          │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  HTTP POST to Gatekeeper API              │
        │  /charge endpoint                         │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Gatekeeper processes payment             │
        │  Returns: payment_id, status              │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Store in Supabase:                       │
        │  • payments table                         │
        │  • billing_ledger (DEBIT entry)           │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Update order status in database          │
        │  (if order_id provided)                   │
        └───────────┬──────────────────────────────┘
                    │
                    ▼ (Response sent to frontend)
        ┌───────────────────────────────────────────┐
        │  Frontend receives:                       │
        │  {                                        │
        │    "payment_id": "pay_xxx",               │
        │    "status": "succeeded",                 │
        │    "amount": 150,                         │
        │    "currency": "XCD"                      │
        │  }                                        │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│              5. UPDATE USER SUBSCRIPTION                         │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  UPDATE profiles table:                   │
        │  • seller_tier = 'professional'          │
        │  • subscription_active = true             │
        │  • subscription_start = now()             │
        │  • commission_rate = 6                    │
        │  • payment_method = 'gatekeeper'         │
        │  • last_payment_id = 'pay_xxx'           │
        └───────────┬──────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────────────┐
│              6. SUCCESS & REDIRECT                               │
└─────────────────────────────────────────────────────────────────┘
                    │
                    ▼
        ┌───────────────────────────────────────────┐
        │  Show success message:                    │
        │  "Payment Successful!"                    │
        │  "Welcome to Professional tier!"          │
        └───────────┬──────────────────────────────┘
                    │
                    ▼ (After 3 seconds)
        ┌───────────────────────────────────────────┐
        │  Redirect to /account-settings            │
        │  User sees active subscription            │
        └───────────────────────────────────────────┘
```

---

## Webhook Event Flow

```
┌──────────────────────────────────────┐
│   Gatekeeper Payment Event Occurs    │
│   (Payment succeeded/failed/refunded)│
└──────────────┬───────────────────────┘
               │
               ▼
        ┌──────────────────┐
        │ POST /api/        │
        │ gatekeeper/       │
        │ webhook           │
        └────────┬─────────┘
                 │
    ┌────────────┼────────────┐
    │            │            │
    ▼            ▼            ▼
PAYMENT      PAYMENT       REFUND
SUCCEEDED    FAILED        COMPLETED
    │            │            │
    ▼            ▼            ▼
UPDATE       UPDATE        UPDATE
ORDER        ORDER         REFUND
STATUS       STATUS        RECORD
    │            │            │
    └────────────┼────────────┘
                 │
                 ▼
          ✓ Webhook processed
```

---

## Database Table Relationships

```
┌─────────────────────────────────────────────────────────────┐
│                     AUTH.USERS (Supabase)                   │
│                      (User Account)                          │
└────────────┬────────────────────────────────────────────────┘
             │
    ┌────────┴────────┬──────────────┬─────────────┐
    │                 │              │             │
    ▼                 ▼              ▼             ▼
┌─────────────┐  ┌──────────────┐  ┌──────────┐  ┌────────────┐
│  PROFILES   │  │ BILLING_     │  │ PAYMENTS │  │  REFUNDS   │
│             │  │ METHODS      │  │          │  │            │
│ • id (PK)   │  │              │  │ • id (PK)│  │ • id (PK)  │
│ • email     │  │ • id (PK)    │  │ • payment│  │ • payment_ │
│ • name      │  │ • customer_  │  │   _id    │  │   id (FK)  │
│ • tier      │  │   id (FK)    │  │   (UNIQUE)  │ • refund_  │
│ • payment_  │  │ • last4      │  │ • customer_ │   id       │
│   method    │  │ • brand      │  │   id (FK)   │ • amount   │
│ • last_     │  │ • is_default │  │ • amount    │ • status   │
│   payment_  │  │ • environment│  │ • currency  │ • reason   │
│   id (FK)   │  │              │  │ • status    │            │
└─────────────┘  └──────────────┘  └──────────┘  └────────────┘
    │                    │               │             │
    └────────────────────┼───────────────┼─────────────┘
                         │               │
                         ▼               ▼
             ┌────────────────────────────────┐
             │   BILLING_LEDGER               │
             │                                │
             │ • id (PK)                      │
             │ • customer_id (FK)             │
             │ • type (CREDIT/DEBIT)          │
             │ • amount                       │
             │ • description                  │
             │ • reference_id                 │
             └────────────────────────────────┘
```

---

## API Endpoint Summary

```
PAYMENT PROCESSOR API
├── Initialize Session
│   └── POST /api/gatekeeper/initialize-session
│
├── Card Management
│   ├── POST /api/gatekeeper/validate-card
│   ├── GET /api/gatekeeper/customer/:customerId/methods
│   └── DELETE /api/gatekeeper/method/:methodId
│
├── Payment Operations
│   ├── POST /api/gatekeeper/charge
│   ├── GET /api/gatekeeper/payment/:paymentId
│   ├── GET /api/gatekeeper/customer/:customerId/payments
│   └── POST /api/gatekeeper/refund
│
└── Webhooks
    └── POST /api/gatekeeper/webhook
```

---

## Data Flow Summary

```
User Input
    ↓
Frontend Validation
    ↓
POST validate-card
    ↓
Gatekeeper API (tokenize)
    ↓
Save billing_method
    ↓
POST charge
    ↓
Gatekeeper API (process)
    ↓
Save payment record
    ↓
Create ledger entry
    ↓
Update user subscription
    ↓
Show success
    ↓
Redirect
```

---

## Error Handling Flow

```
Request
    ↓
┌─ Validation Error?
│  └─ Return 400 Bad Request
│     └─ Show user message
│
├─ API Error?
│  └─ Return 500 Server Error
│     └─ Log [Gatekeeper] error
│     └─ Notify user
│
├─ Payment Declined?
│  └─ Return 402 Payment Required
│     └─ Show decline reason
│
└─ Success?
   └─ Return 200 OK
      └─ Proceed with fulfillment
```

---

**Last Updated**: January 24, 2026
