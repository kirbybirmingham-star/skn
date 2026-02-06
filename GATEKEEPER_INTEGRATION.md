# Gatekeeper Payment Processor Integration Guide

## Overview
SKN Bridge Trade has successfully migrated from PayPal to **Gatekeeper** as the primary payment processor. This document outlines the complete integration, API changes, and configuration details.

## What Changed

### 1. Payment Processor Migration
- **Previous**: PayPal SDK and REST API
- **Current**: Gatekeeper Payment Service
- **Benefit**: Unified identity + payment platform, better control over payment flows

### 2. File Changes

#### New Files Created
1. **`server/gatekeeper-service.js`** - Core payment service module
   - Handles all communication with Gatekeeper API
   - Methods for billing sessions, card validation, charges, refunds, and ledger management
   - Supabase integration for payment records

2. **`server/gatekeeper-routes.js`** - Express API routes
   - `/api/gatekeeper/initialize-session` - Start a payment session
   - `/api/gatekeeper/validate-card` - Validate and tokenize card
   - `/api/gatekeeper/charge` - Process payment charge
   - `/api/gatekeeper/payment/:paymentId` - Get payment status
   - `/api/gatekeeper/refund` - Issue refund
   - `/api/gatekeeper/customer/:customerId/methods` - Get billing methods
   - `/api/gatekeeper/customer/:customerId/payments` - Get payment history
   - `/api/gatekeeper/webhook` - Handle Gatekeeper webhook events

#### Updated Files
1. **`server/index.js`**
   - Removed PayPal route imports and middleware
   - Added Gatekeeper route imports
   - Updated configuration logging
   - Routes now use `/api/gatekeeper` prefix instead of `/api/paypal`

2. **`src/pages/PaymentPage.jsx`**
   - Complete rewrite to use Gatekeeper payment flow
   - Real card validation and formatting
   - Direct API calls to gatekeeper endpoints
   - Better error handling and user feedback

3. **`.env`**
   - Removed PayPal credentials
   - Added Gatekeeper configuration:
     - `GATEKEEPER_API_KEY` - API authentication key
     - `GATEKEEPER_API_URL` - Gatekeeper server URL (default: http://localhost:4000)

#### Deprecated Files (Can be Removed)
- `server/paypal-orders.js`
- `server/paypal-capture.js`
- `server/paypal-payouts.js`
- `server/paypal-refunds.js`
- `server/paypal-verification.js`
- `server/paypal-webhooks.js`
- `server/paypal-middleware.js`

## API Endpoints Reference

### Initialize Billing Session
```
POST /api/gatekeeper/initialize-session
Body:
{
  "customer_id": "user_id",
  "amount": 50,
  "currency": "XCD",
  "description": "Seller subscription",
  "order_id": "order_123" (optional)
}

Response:
{
  "session_id": "session_xxx",
  "payment_url": "https://gatekeeper.com/pay/...",
  "status": "pending"
}
```

### Validate Card
```
POST /api/gatekeeper/validate-card
Body:
{
  "card_number": "4242424242424242",
  "exp_month": "12",
  "exp_year": "25",
  "cvc": "123",
  "cardholder_name": "John Doe",
  "customer_id": "user_id"
}

Response:
{
  "success": true,
  "billing_method_id": "method_xxx",
  "last4": "4242",
  "brand": "VISA"
}
```

### Create Payment Charge
```
POST /api/gatekeeper/charge
Body:
{
  "customer_id": "user_id",
  "billing_method_id": "method_xxx",
  "amount": 50,
  "currency": "XCD",
  "order_id": "order_123",
  "description": "Seller subscription payment"
}

Response:
{
  "payment_id": "pay_xxx",
  "status": "succeeded",
  "amount": 50,
  "currency": "XCD",
  "order_id": "order_123"
}
```

### Get Payment Status
```
GET /api/gatekeeper/payment/:paymentId

Response:
{
  "payment_id": "pay_xxx",
  "status": "succeeded",
  "amount": 50,
  "currency": "XCD",
  "created_at": "2025-01-24T12:00:00Z"
}
```

### Refund Payment
```
POST /api/gatekeeper/refund
Body:
{
  "payment_id": "pay_xxx",
  "amount": 50,
  "reason": "Customer requested refund"
}

Response:
{
  "refund_id": "ref_xxx",
  "payment_id": "pay_xxx",
  "status": "succeeded",
  "amount": 50
}
```

### Get Customer Billing Methods
```
GET /api/gatekeeper/customer/:customerId/methods

Response:
{
  "customer_id": "user_id",
  "methods": [
    {
      "id": "method_xxx",
      "brand": "VISA",
      "last4": "4242",
      "exp_month": "12",
      "exp_year": "25",
      "is_default": true
    }
  ]
}
```

### Get Customer Payment History
```
GET /api/gatekeeper/customer/:customerId/payments

Response:
{
  "customer_id": "user_id",
  "payments": [
    {
      "id": "pay_xxx",
      "amount": 50,
      "currency": "XCD",
      "status": "succeeded",
      "created_at": "2025-01-24T12:00:00Z"
    }
  ]
}
```

## Configuration

### Environment Variables
```env
# Required
GATEKEEPER_API_KEY=your_api_key_here
GATEKEEPER_API_URL=http://localhost:4000  # Local development
# or
GATEKEEPER_API_URL=https://api.gatekeeper.io  # Production
```

### Database Schema
The following tables are created/used:
1. **`billing_methods`** - Stored payment cards
2. **`billing_ledger`** - Payment transaction history
3. **`payments`** - Order payment records
4. **`refunds`** - Refund records

### Webhook Configuration
Configure Gatekeeper to send webhooks to:
```
POST /api/gatekeeper/webhook
```

Handled events:
- `payment.succeeded` - Payment completed successfully
- `payment.failed` - Payment processing failed
- `refund.completed` - Refund processed

## Frontend Integration

### Payment Form Flow
1. User selects tier → navigates to `/payment?tier=Professional&price=XCD%20150`
2. User enters card details (16 digits, MM/YY, CVC, name)
3. Frontend validates format and calls `/api/gatekeeper/validate-card`
4. If valid, card is tokenized and stored as billing method
5. Frontend calls `/api/gatekeeper/charge` with validated method ID
6. Backend updates order and user subscription status
7. User redirected to account settings

### Card Validation
- Real-time format validation
- Auto-formatting for card number and expiry
- CVC validation (3-4 digits)
- Cardholder name required
- Test card: `4242 4242 4242 4242` (expires any future date)

## Testing

### Test Mode
```
Card Number: 4242 4242 4242 4242
Expiry: 12/25
CVC: 123
Name: Test User
```

### Debug Logs
Enable detailed logging:
```javascript
// In gatekeeper-service.js
console.log('[Gatekeeper API]', request/response details);
```

## Migration Checklist

- [x] Create gatekeeper-service.js module
- [x] Create gatekeeper-routes.js endpoints
- [x] Update server/index.js to use gatekeeper
- [x] Rewrite PaymentPage component
- [x] Update .env configuration
- [ ] Test payment flow end-to-end
- [ ] Configure Gatekeeper webhooks
- [ ] Update API documentation
- [ ] Remove old PayPal files (optional cleanup)
- [ ] Deploy to production
- [ ] Monitor webhook processing
- [ ] Train support team on new payment system

## Rollback Instructions

If reverting to PayPal is needed:
1. Restore PayPal files from git history
2. Revert changes to `server/index.js`
3. Restore original `PaymentPage.jsx`
4. Update `.env` with PayPal credentials
5. Restart server

## Support & Troubleshooting

### Common Issues

**Issue**: Card validation fails with "Missing required fields"
- **Solution**: Ensure all fields (card, expiry, CVC, name) are filled

**Issue**: Payment charge fails with "Failed to get payment status"
- **Solution**: Check that GATEKEEPER_API_KEY is set correctly in .env

**Issue**: Webhook events not received
- **Solution**: Configure webhook URL in Gatekeeper dashboard to `/api/gatekeeper/webhook`

### Logging
All Gatekeeper API interactions are logged with `[Gatekeeper]` prefix for debugging.

## Next Steps

1. **Set up Gatekeeper Account**: Create account and get API credentials
2. **Configure Environment**: Add GATEKEEPER_API_KEY and GATEKEEPER_API_URL to .env
3. **Test Locally**: Start gatekeeper-identity service and test payment flow
4. **Configure Webhooks**: Set up webhook endpoint in Gatekeeper dashboard
5. **Deploy**: Deploy updated backend and frontend to production
6. **Monitor**: Watch logs for any payment processing issues

## Additional Resources

- Gatekeeper-Identity: `/gatekeeper-identity/README.md`
- Billing Component: `/gatekeeper-identity/components/Billing.tsx`
- Payment Types: `/gatekeeper-identity/types.ts`
