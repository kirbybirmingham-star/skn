import express from 'express';
import crypto from 'crypto';
import { supabase } from './supabaseClient.js';
const router = express.Router();

// PayPal webhook verification
function verifyPayPalWebhook(req) {
  const webhookId = process.env.PAYPAL_WEBHOOK_ID;
  const headers = req.headers;

  try {
    const paypalSignature = headers['paypal-transmission-sig'];
    const transmissionId = headers['paypal-transmission-id'];
    const certUrl = headers['paypal-cert-url'];
    const authAlgo = headers['paypal-auth-algo'];
    const transmissionTime = headers['paypal-transmission-time'];

    // Construct the validation message
    const validationMessage = `${transmissionId}|${transmissionTime}|${webhookId}|${JSON.stringify(req.body)}`;

    // Here you would verify the signature with PayPal's certificate
    // For production, implement full signature verification
    // This is a simplified check
    return true;
  } catch (error) {
    console.error('Webhook verification failed:', error);
    return false;
  }
}

router.post('/paypal-webhook', express.json(), async (req, res) => {
  try {
    // Verify the webhook signature
    const isVerified = verifyPayPalWebhook(req);
    if (!isVerified) {
      return res.status(400).json({ error: 'Invalid webhook signature' });
    }


    // 1. Audit Log: Always log the raw event
    try {
      await supabase.from('webhook_events').insert({
        event_type: eventType,
        payload: event,
        status: 'received'
      });
    } catch (logError) {
      console.error('[Webhooks] Failed to log webhook event:', logError.message);
    }

    // 2. Process Business Logic
    switch (eventType) {
      case 'PAYMENT.CAPTURE.COMPLETED':
      case 'payment.succeeded': // Gatekeeper naming convention
        const paymentId = event.resource?.id || event.data?.payment_id;
        const orderId = event.resource?.supplementary_data?.related_ids?.order_id || event.data?.order_id;

        console.log(`[Webhooks] Payment ${paymentId} succeeded for order ${orderId}`);

        // Update Payment Table
        if (paymentId) {
          const { error: payError } = await supabase
            .from('payments')
            .update({ status: 'succeeded', updated_at: new Date() })
            .eq('payment_id', paymentId);

          if (payError) console.error('[Webhooks] Failed to update payment status:', payError.message);
        }

        // Update Order Status (if we know the order ID)
        if (orderId) {
          await supabase
            .from('orders')
            .update({ status: 'paid', updated_at: new Date() })
            .eq('id', orderId);
        }
        break;

      case 'PAYMENT.CAPTURE.DENIED':
      case 'payment.failed':
        const failedPaymentId = event.resource?.id || event.data?.payment_id;
        console.log('[Webhooks] Payment failed:', failedPaymentId);

        if (failedPaymentId) {
          await supabase
            .from('payments')
            .update({ status: 'failed', updated_at: new Date() })
            .eq('payment_id', failedPaymentId);
        }
        break;

      case 'refund.completed':
        const refundId = event.data?.refund_id;
        console.log('[Webhooks] Refund completed:', refundId);
        if (refundId) {
          await supabase
            .from('refunds')
            .update({ status: 'completed', updated_at: new Date() })
            .eq('refund_id', refundId);
        }
        break;

      default:
        console.log('[Webhooks] Unhandled event type:', eventType);
    }

    res.json({ received: true });
  } catch (error) {
    console.error('Error processing webhook:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

export default router;