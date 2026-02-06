/**
 * Gatekeeper Payment API Routes
 * Replaces PayPal payment endpoints with Gatekeeper integration
 */

import express from 'express';
import { supabase } from './supabaseClient.js';
import { handleStatusChange } from './orderStatusManager.js';
import * as GatekeeperService from './gatekeeper-service.js';

const router = express.Router();

/**
 * GET /api/gatekeeper/options (or /api/billing/options)
 * Get available payment methods
 */
router.get('/options', (req, res) => {
  res.json({
    payment_methods: [
      { id: 'card', name: 'Credit / Debit Card', icon: '💳', enabled: true, description: 'Secure checkout with Visa, Mastercard' },
      { id: 'btcpay', name: 'Bitcoin (BTC)', icon: '⚡', enabled: true, description: 'Pay via Lightning or On-Chain' },
      { id: 'nowpayments', name: 'Altcoins', icon: '💎', enabled: true, description: 'ETH, USDC, SOL, and more' }
    ]
  });
});

/**
 * POST /api/gatekeeper/initialize-session
 * Initialize a billing session and get payment URL
 */
router.post('/initialize-session', async (req, res) => {
  try {
    const { customer_id, amount, currency = 'XCD', description, order_id } = req.body;

    if (!customer_id || !amount) {
      return res.status(400).json({ error: 'Missing required fields: customer_id, amount' });
    }

    const sessionData = await GatekeeperService.initializeBillingSession({
      customer_id,
      amount,
      currency,
      description: description || `Order payment`,
      metadata: { order_id }
    });

    res.json({
      session_id: sessionData.id,
      payment_url: sessionData.payment_url,
      status: 'pending'
    });
  } catch (error) {
    console.error('Error initializing billing session:', error.message);
    res.status(500).json({ error: 'Failed to initialize payment session' });
  }
});


/**
 * POST /api/gatekeeper/create-order
 * Create a pending order before payment processing (Persistence)
 */
router.post('/create-order', async (req, res) => {
  try {
    const { customer_id, items, total_amount, currency = 'XCD', shipping_address } = req.body;

    if (!customer_id || !items || items.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    console.log(`[ORDER] Creating pending order for ${customer_id}, ${items.length} items`);

    // 1. Determine Vendor (Simplified: assumes single vendor per order for now, or takes first)
    // In a real marketplace, you might split orders by vendor here.
    const firstItem = items[0];
    let vendorId = firstItem.vendor_id;

    // If vendor_id is missing on item, try to fetch product to find it
    if (!vendorId) {
      const { data: product } = await supabase
        .from('products')
        .select('vendor_id')
        .eq('id', firstItem.product_id)
        .single();
      vendorId = product?.vendor_id;
    }

    // 2. Create Order Record
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: customer_id.startsWith('guest') ? null : customer_id, // Link to user if auth, else null
        // Store guest ID in metadata if needed, or if schema supports a guest_id column
        // For now assuming user_id is foreign key to auth.users, so nullable for guests
        vendor_id: vendorId,
        status: 'pending_payment',
        total_amount_cents: total_amount || 0,
        currency: currency,
        shipping_address: shipping_address || {},
        payment_method: 'gatekeeper_card',
        metadata: {
          customer_id_ref: customer_id // Keep original ID ref here
        }
      })
      .select()
      .single();

    if (orderError) {
      console.error('[ORDER] Failed to create order record:', orderError);
      throw new Error('Database order creation failed');
    }

    // 3. Create Order Items
    const orderItems = items.map(item => ({
      order_id: order.id,
      product_id: item.product_id,
      variant_id: item.variant_id,
      quantity: item.quantity,
      price_at_purchase_cents: item.price || item.price_cents || 0,
      subtotal_cents: (item.price || item.price_cents || 0) * item.quantity
    }));

    const { error: itemsError } = await supabase
      .from('order_items')
      .insert(orderItems);

    if (itemsError) {
      console.error('[ORDER] Failed to create order items:', itemsError);
      // Verify if we should rollback order here? For now, we return partial success or error.
      throw new Error('Failed to save order items');
    }

    console.log(`[ORDER] Pending order created: ${order.id}`);
    res.json({ success: true, order_id: order.id });

  } catch (error) {
    console.error('[ORDER] Create order error:', error.message);
    res.status(500).json({ error: 'Failed to create pending order', details: error.message });
  }
});
router.post('/validate-card', async (req, res) => {
  try {
    const { card_number, exp_month, exp_year, cvc, cardholder_name, customer_id } = req.body;

    if (!card_number || !exp_month || !exp_year || !cvc || !customer_id) {
      return res.status(400).json({ error: 'Missing required card fields' });
    }

    // Validate the card using our local validation logic
    const validation = await GatekeeperService.validateBillingMethod({
      card_number,
      exp_month,
      exp_year,
      cvc,
      cardholder_name,
      customer_id
    });

    if (!validation.valid) {
      return res.status(400).json({ error: validation.error });
    }

    // Try to store the billing method for future use, but don't fail if it doesn't work
    try {
      await GatekeeperService.storeBillingMethod({
        customer_id,
        card_token: validation.token,
        is_default: false
      });
    } catch (storageError) {
      console.warn('Warning: Could not store billing method:', storageError.message);
      // Continue - validation succeeded, which is the main thing
    }

    // Return token for immediate use in payment
    res.json({
      token: validation.token,
      last4: validation.last4,
      brand: validation.brand,
      cardholder_name
    });
  } catch (error) {
    console.error('[GATEKEEPER ROUTE ERROR] validate-card failed:', error);
    res.status(500).json({
      error: 'Card validation failed',
      details: error.message
    });
  }
});

/**
 * POST /api/gatekeeper/charge
 * Create a payment charge with token
 * Writes to: orders, order_items, payments (if exists)
 * 
 * Note: customer_id should be a profiles ID from marketplace
 * Users create profile → creates store → stores saved in vendors table
 */
router.post('/charge', async (req, res) => {
  try {
    const { token, customer_id, amount, currency = 'XCD', order_id, vendor_id, description, items = [] } = req.body;

    if (!token || !amount) {
      return res.status(400).json({ error: 'Missing required fields: token, amount' });
    }

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required' });
    }

    // Validate customer_id is a profiles ID
    let profilesId = customer_id;
    if (customer_id) {
      // Verify customer exists in profiles table
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', customer_id)
        .single();

      if (profileError || !profile) {
        console.warn(`[PAYMENT] Customer ID ${customer_id} not found in profiles table`);
        // Fall back to provided customer_id but log the issue
        profilesId = customer_id;
      } else {
        console.log(`[PAYMENT] Verified customer in profiles: ${profilesId}`);
      }
    } else {
      // No customer_id provided - use guest ID but note this
      profilesId = `guest_${Date.now()}`;
      console.log(`[PAYMENT] No customer_id provided, using guest ID: ${profilesId}`);
    }

    // Log payment attempt
    console.log(`[PAYMENT] Processing payment: $${(amount / 100).toFixed(2)} for profiles ID ${profilesId}`);

    // Create payment
    const payment = await GatekeeperService.createPayment({
      token,
      customer_id: profilesId,
      amount,
      currency,
      description: description || `Order payment for ${items.length} items`,
      order_id,
      vendor_id,
      // Pass user data
      cardholder_name: req.body.cardholder_name,
      email: req.body.email,
      billing_address: req.body.billing_address,
      shipping_address: req.body.shipping_address,
      metadata: {
        order_id,
        vendor_id,
        items_count: items.length,
        items: items.map(i => ({ id: i.product_id, name: i.name, price: i.price }))
      }
    });

    // Log successful payment
    console.log(`[PAYMENT] Payment succeeded: ${payment.id}`);


    // Track payment in database (marketplace schema uses user_id references, customer data in raw_response)
    const { error: paymentDbError } = await supabase.from('payments').insert({
      provider_payment_id: payment.id,
      provider: 'gatekeeper',
      amount: amount / 100, // Convert cents to dollars (schema expects numeric)
      currency,
      status: payment.status, // e.g. 'succeeded'
      order_id,
      raw_response: {
        customer_profiles_id: profilesId,  // Profile ID from marketplace
        vendor_id,
        items_count: items.length,
        items: items.map(i => ({ id: i.product_id, name: i.name, price: i.price }))
      }
    });

    if (paymentDbError) {
      console.error('[PAYMENT] CRITICAL: Failed to log payment to DB:', paymentDbError.message);
      // We do NOT swallow this error silently anymore, but we don't block the response since payment succeeded at Gatekeeper level.
    } else {
      console.log('[PAYMENT] Successfully logged payment to DB');
    }

    // Handle fulfillment (Update existing order or create new one)
    let finalOrderId = order_id;

    if (payment.status === 'succeeded') {
      if (!finalOrderId && items.length > 0) {
        // Create an order automatically if missing
        try {
          console.log('[ORDER] Creating new order from cart items...');

          const { data: newOrder, error: orderError } = await supabase
            .from('orders')
            .insert({
              user_id: profilesId.startsWith('guest_') ? null : profilesId,  // Use profiles ID
              status: 'paid',
              total_amount: amount / 100, // Convert cents to dollars (schema expects numeric)
              currency: currency || 'XCD',
              payment_status: 'paid',
              payment_method: 'gatekeeper',
              payment_intent_id: payment.id,
              metadata: {
                vendor_id,
                items_count: items.length,
                auto_created: true,
                customer_profiles_id: profilesId  // Store profiles ID in metadata
              }
            })
            .select()
            .single();

          if (!orderError && newOrder) {
            finalOrderId = newOrder.id;
            console.log(`[ORDER] New order created: ${finalOrderId}`);

            // Create order items
            const orderItemsData = items.map(item => ({
              order_id: finalOrderId,
              product_id: item.product_id,
              quantity: item.quantity,
              price_at_purchase_cents: Math.round(item.price * 100),
              variant_id: item.variant_id || null,
              vendor_id: item.vendor_id || vendor_id
            }));

            const { error: itemsError } = await supabase
              .from('order_items')
              .insert(orderItemsData);

            if (!itemsError) {
              console.log(`[ORDER] Created ${orderItemsData.length} order items for order ${finalOrderId}`);
            } else {
              console.error('[ORDER] Error creating order items:', itemsError.message);
            }
          } else if (orderError) {
            console.error('[ORDER] Error creating order:', orderError.message);
          }
        } catch (err) {
          console.warn('[ORDER] Auto-order creation failed:', err.message);
        }
      }

      if (finalOrderId) {
        try {
          // Update order status to paid
          await handleStatusChange(finalOrderId, 'pending', 'paid', {
            payment_intent_id: payment.id,
            payment_method: 'gatekeeper',
            reason: 'Automated payment confirmation from Gatekeeper'
          });

          // Also update status directly in orders table
          await supabase
            .from('orders')
            .update({
              status: 'paid',
              payment_status: 'paid'
            })
            .eq('id', finalOrderId);

          console.log(`[ORDER] Order ${finalOrderId} marked as paid`);

        } catch (orderError) {
          console.warn('[ORDER] Could not update order status:', orderError.message);
        }
      }
    }

    // Response to client
    res.json({
      success: true,
      payment_id: payment.id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      order_id: finalOrderId,
      items_count: items.length
    });
  } catch (error) {
    console.error('[PAYMENT] Error creating payment:', error.message);
    res.status(500).json({
      error: error.message || 'Payment processing failed',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
});

/**
 * GET /api/gatekeeper/payment/:paymentId
 * Get payment status
 */
router.get('/payment/:paymentId', async (req, res) => {
  try {
    const { paymentId } = req.params;

    const payment = await GatekeeperService.getPaymentStatus(paymentId);

    // Verify payment data structure
    if (!payment || !payment.id || !payment.status) {
      console.warn('[PAYMENT] Retrieved payment missing required fields:', {
        id: payment?.id,
        status: payment?.status,
        amount: payment?.amount
      });
    } else {
      console.log('[PAYMENT] ✅ Retrieved payment data verified:', {
        id: payment.id,
        status: payment.status,
        amount: payment.amount,
        currency: payment.currency
      });
    }

    res.json({
      payment_id: payment.id,
      status: payment.status,
      amount: payment.amount,
      currency: payment.currency,
      created_at: payment.created_at
    });
  } catch (error) {
    console.error('Error getting payment status:', error.message);
    res.status(500).json({ error: 'Failed to get payment status' });
  }
});

/**
 * GET /api/gatekeeper/payments/:orderId
 * Get payments for a specific order
 */
router.get('/payments/order/:orderId', async (req, res) => {
  try {
    const { orderId } = req.params;

    if (!orderId) {
      return res.status(400).json({ error: 'Missing order ID' });
    }

    // Retrieve payments from database
    const { data: payments, error } = await supabase
      .from('payments')
      .select('*')
      .eq('order_id', orderId)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('[PAYMENT] Error retrieving order payments:', error.message);
      return res.status(500).json({ error: 'Failed to retrieve payments' });
    }

    if (!payments || payments.length === 0) {
      console.warn(`[PAYMENT] No payments found for order ${orderId}`);
      return res.json({ payments: [], count: 0 });
    }

    // Verify each payment record
    const verifiedPayments = payments.map(payment => {
      const verification = {
        id: !!payment.id,
        provider_payment_id: !!payment.provider_payment_id,
        provider: !!payment.provider,
        amount: !!payment.amount && typeof payment.amount === 'number',
        currency: !!payment.currency,
        status: !!payment.status,
        order_id: payment.order_id === orderId,
        raw_response: !!payment.raw_response
      };

      const allValid = Object.values(verification).every(v => v === true);

      if (!allValid) {
        console.warn(`[PAYMENT] Payment ${payment.id} missing fields:`, verification);
      } else {
        console.log(`[PAYMENT] ✅ Payment ${payment.id} verified - all required fields present`);
      }

      return {
        ...payment,
        _verification: verification,
        _valid: allValid
      };
    });

    const validCount = verifiedPayments.filter(p => p._valid).length;
    console.log(`[PAYMENT] Order ${orderId}: ${validCount}/${payments.length} payments valid`);

    res.json({
      order_id: orderId,
      payments: verifiedPayments.map(({ _verification, _valid, ...payment }) => payment),
      count: payments.length,
      valid_count: validCount,
      verification_details: verifiedPayments.map(p => ({
        id: p.id,
        valid: p._valid,
        issues: Object.entries(p._verification)
          .filter(([_, valid]) => !valid)
          .map(([field]) => field)
      }))
    });
  } catch (error) {
    console.error('[PAYMENT] Error fetching order payments:', error.message);
    res.status(500).json({ error: 'Failed to fetch payments', details: error.message });
  }
});

/**
 * POST /api/gatekeeper/refund
 * Refund a payment
 */
router.post('/refund', async (req, res) => {
  try {
    const { payment_id, amount, reason } = req.body;

    if (!payment_id) {
      return res.status(400).json({ error: 'Missing required field: payment_id' });
    }

    const refund = await GatekeeperService.refundPayment({
      payment_id,
      amount,
      reason: reason || 'Customer requested refund'
    });



    // Log refund to database
    // 1. Get the internal UUID for the payment using provider_payment_id
    const { data: paymentRecord } = await supabase
      .from('payments')
      .select('id')
      .eq('provider_payment_id', payment_id)
      .single();

    if (paymentRecord) {
      const { error: refundDbError } = await supabase.from('refunds').insert({
        refund_id: refund.id,
        payment_id: paymentRecord.id, // Use the UUID
        amount: amount || refund.amount,
        reason: reason || 'Customer requested refund',
        status: refund.status || 'pending'
      });

      if (refundDbError) {
        console.error('[REFUND] Failed to log refund to DB:', refundDbError.message);
      }
    } else {
      console.warn(`[REFUND] Could not log refund: Payment ${payment_id} not found in DB`);
    }

    res.json({
      refund_id: refund.id,
      payment_id: refund.payment_id,
      status: refund.status,
      amount: refund.amount
    });
  } catch (error) {
    console.error('Error processing refund:', error.message);
    res.status(500).json({ error: 'Refund processing failed' });
  }
});

/**
 * GET /api/gatekeeper/customer/:customerId/methods
 * Get billing methods for customer
 */
router.get('/customer/:customerId/methods', async (req, res) => {
  try {
    const { customerId } = req.params;

    const methods = await GatekeeperService.getBillingMethods(customerId);

    res.json({
      customer_id: customerId,
      methods: methods.map(m => ({
        id: m.id,
        brand: m.brand,
        last4: m.last4,
        exp_month: m.exp_month,
        exp_year: m.exp_year,
        is_default: m.is_default
      }))
    });
  } catch (error) {
    console.error('Error getting billing methods:', error.message);
    res.status(500).json({ error: 'Failed to get billing methods' });
  }
});

/**
 * DELETE /api/gatekeeper/method/:methodId
 * Delete a billing method
 */
router.delete('/method/:methodId', async (req, res) => {
  try {
    const { methodId } = req.params;

    await GatekeeperService.deleteBillingMethod(methodId);

    res.json({ success: true, message: 'Billing method deleted' });
  } catch (error) {
    console.error('Error deleting billing method:', error.message);
    res.status(500).json({ error: 'Failed to delete billing method' });
  }
});

/**
 * GET /api/gatekeeper/customer/:customerId/payments
 * Get payment history for customer
 */
router.get('/customer/:customerId/payments', async (req, res) => {
  try {
    const { customerId } = req.params;

    const payments = await GatekeeperService.getPaymentHistory(customerId);

    res.json({
      customer_id: customerId,
      payments: payments.map(p => ({
        id: p.id,
        amount: p.amount,
        currency: p.currency,
        status: p.status,
        created_at: p.created_at
      }))
    });
  } catch (error) {
    console.error('Error getting payment history:', error.message);
    res.status(500).json({ error: 'Failed to get payment history' });
  }
});

/**
 * POST /api/gatekeeper/webhook
 * Handle webhook events from Gatekeeper
 */
router.post('/webhook', async (req, res) => {
  try {
    const event = req.body;

    console.log('[Gatekeeper Webhook] Event received:', event.type);

    switch (event.type) {
      case 'payment.succeeded':
        // Update order status
        if (event.data.order_id) {
          await handleStatusChange(event.data.order_id, 'payment_completed', {
            payment_id: event.data.payment_id,
            payment_method: 'gatekeeper'
          });
        }
        break;

      case 'payment.failed':
        console.error('Payment failed:', event.data);
        // Update order status to payment_failed
        if (event.data.order_id) {
          await handleStatusChange(event.data.order_id, 'payment_failed', {
            error: event.data.error_message
          });
        }
        break;

      case 'refund.completed':
        console.log('Refund completed:', event.data.refund_id);
        break;

      default:
        console.log('Unknown event type:', event.type);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Webhook processing error:', error.message);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/**
 * POST /api/gatekeeper/kyc
 * Submit KYC verification for current user
 */
router.post('/kyc', async (req, res) => {
  try {
    const userData = req.body;

    if (!userData.id || !userData.full_name) {
      return res.status(400).json({ error: 'Missing required user data for KYC' });
    }

    const verification = await GatekeeperService.submitKYCVerification(userData);

    res.json({
      success: true,
      verification_id: verification.id,
      status: verification.status
    });
  } catch (error) {
    console.error('Error submitting KYC:', error.message);
    res.status(500).json({ error: error.message || 'KYC submission failed' });
  }
});

/**
 * POST /api/gatekeeper/kyb
 * Submit KYB verification for vendor
 */
router.post('/kyb', async (req, res) => {
  try {
    const businessData = req.body;

    if (!businessData.id || !businessData.name) {
      return res.status(400).json({ error: 'Missing required business data for KYB' });
    }

    const verification = await GatekeeperService.submitKYBVerification(businessData);

    res.json({
      success: true,
      verification_id: verification.id,
      status: verification.status
    });
  } catch (error) {
    console.error('Error submitting KYB:', error.message);
    res.status(500).json({ error: error.message || 'KYB submission failed' });
  }
});

/**
 * GET /api/gatekeeper/verify-payments
 * Verify all payment data integrity in database
 */
router.get('/verify-payments', async (req, res) => {
  try {
    console.log('[PAYMENT VERIFICATION] Starting data integrity check...');

    // Retrieve all recent payments
    const { data: payments, error } = await supabase
      .from('payments')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(50);

    if (error) {
      console.error('[PAYMENT VERIFICATION] Error retrieving payments:', error.message);
      return res.status(500).json({ error: 'Failed to retrieve payments' });
    }

    const verificationResults = {
      total_payments: payments?.length || 0,
      verified: 0,
      failed: 0,
      issues: [],
      summary: {}
    };

    if (!payments || payments.length === 0) {
      console.log('[PAYMENT VERIFICATION] No payments found');
      return res.json({ message: 'No payments to verify', ...verificationResults });
    }

    // Verify each payment
    payments.forEach((payment, index) => {
      const paymentVerification = {
        index,
        id: payment.id,
        issues: []
      };

      // Check required fields
      if (!payment.provider_payment_id) {
        paymentVerification.issues.push('Missing provider_payment_id');
      }
      if (!payment.provider) {
        paymentVerification.issues.push('Missing provider');
      }
      if (!payment.amount) {
        paymentVerification.issues.push('Missing amount');
      }
      if (!payment.currency) {
        paymentVerification.issues.push('Missing currency');
      }
      if (!payment.status) {
        paymentVerification.issues.push('Missing status');
      }
      if (!payment.order_id) {
        paymentVerification.issues.push('Missing order_id');
      }

      // Verify data types
      if (typeof payment.amount !== 'number') {
        paymentVerification.issues.push(`Amount is ${typeof payment.amount}, expected number`);
      }
      if (typeof payment.provider_payment_id !== 'string') {
        paymentVerification.issues.push(`provider_payment_id is ${typeof payment.provider_payment_id}, expected string`);
      }

      // Check raw_response structure
      if (payment.raw_response) {
        if (typeof payment.raw_response !== 'object') {
          paymentVerification.issues.push('raw_response is not an object');
        } else {
          const requiredFields = ['customer_profiles_id', 'vendor_id'];
          requiredFields.forEach(field => {
            if (!payment.raw_response[field]) {
              paymentVerification.issues.push(`raw_response missing ${field}`);
            }
          });
        }
      } else {
        paymentVerification.issues.push('Missing raw_response');
      }

      // Log result
      if (paymentVerification.issues.length === 0) {
        console.log(`[PAYMENT VERIFICATION] ✅ Payment ${payment.id} - All fields valid`);
        verificationResults.verified++;
        paymentVerification.status = 'valid';
      } else {
        console.warn(`[PAYMENT VERIFICATION] ⚠️ Payment ${payment.id} - Issues found:`, paymentVerification.issues);
        verificationResults.failed++;
        paymentVerification.status = 'invalid';
        verificationResults.issues.push(paymentVerification);
      }
    });

    // Generate summary
    verificationResults.summary = {
      total: verificationResults.total_payments,
      valid: verificationResults.verified,
      invalid: verificationResults.failed,
      success_rate: verificationResults.total_payments > 0
        ? `${((verificationResults.verified / verificationResults.total_payments) * 100).toFixed(1)}%`
        : 'N/A'
    };

    console.log('[PAYMENT VERIFICATION] Verification complete:', verificationResults.summary);

    res.json(verificationResults);
  } catch (error) {
    console.error('[PAYMENT VERIFICATION] Error during verification:', error.message);
    res.status(500).json({ error: 'Verification failed', details: error.message });
  }
});

/**
 * GET /api/gatekeeper/verification/:id/status
 * Get verification status
 */
router.get('/verification/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const status = await GatekeeperService.getVerificationStatus(id);
    res.json(status);
  } catch (error) {
    console.error('Error getting verification status:', error.message);
    res.status(500).json({ error: 'Failed to get verification status' });
  }
});

export default router;
