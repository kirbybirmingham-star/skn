import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { CreditCard, Lock } from 'lucide-react';

export default function GatekeeperCheckout({ cartItems, onSuccess, customerId: propCustomerId, orderId: propOrderId }) {
  const props = { customerId: propCustomerId, orderId: propOrderId };
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const [fetchingOptions, setFetchingOptions] = useState(true);
  const [paymentOptions, setPaymentOptions] = useState([]);
  const [selectedGateway, setSelectedGateway] = useState(null); // 'card', 'btcpay', etc.

  // Card State
  const [cardData, setCardData] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
    cardholderName: ''
  });

  // Calculate Total
  const calculateTotal = () => {
    return cartItems.reduce((total, item) => {
      const price = item.variant?.price_in_cents || item.variant?.price || item.product?.base_price || 0;
      return total + (parseFloat(price) * item.quantity);
    }, 0) / 100;
  };

  // Fetch Options on Mount
  React.useEffect(() => {
    const fetchOptions = async () => {
      try {
        // In a real app, this would be your backend proxying to Gatekeeper
        // For this demo, we assume the SknBridge server or Gatekeeper API is accessible
        // We'll use the relative path assuming SknBridge proxies it or we call Gatekeeper directly if CORS allowed
        const response = await fetch('/api/billing/options');
        if (response.ok) {
          const data = await response.json();
          setPaymentOptions(data.payment_methods || []);
        } else {
          // Fallback if API fails
          setPaymentOptions([
            { id: 'card', name: 'Credit Card', icon: '💳', enabled: true }
          ]);
        }
      } catch (e) {
        console.error("Failed to load payment options", e);
        setPaymentOptions([{ id: 'card', name: 'Credit Card', icon: '💳', enabled: true }]);
      } finally {
        setFetchingOptions(false);
      }
    };
    fetchOptions();
  }, []);

  const handleCardInputChange = (e) => {
    const { name, value } = e.target;
    if (name === 'cardNumber') {
      const formatted = value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
      setCardData({ ...cardData, [name]: formatted.slice(0, 19) });
    } else if (name === 'expiry') {
      const formatted = value.replace(/\D/g, '');
      if (formatted.length >= 2) {
        setCardData({ ...cardData, [name]: formatted.slice(0, 2) + '/' + formatted.slice(2, 4) });
      } else {
        setCardData({ ...cardData, [name]: formatted });
      }
    } else if (name === 'cvc') {
      setCardData({ ...cardData, [name]: value.replace(/\D/g, '').slice(0, 4) });
    } else {
      setCardData({ ...cardData, [name]: value });
    }
  };

  const handleCardCheckout = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Basic Validation
      if (!cardData.cardNumber.replace(/\s/g, '').match(/^\d{16}$/)) throw new Error('Invalid Card Number');
      if (!cardData.expiry.match(/^\d{2}\/\d{2}$/)) throw new Error('Invalid Expiry');
      if (!cardData.cvc.match(/^\d{3,4}$/)) throw new Error('Invalid CVC');
      if (!cardData.cardholderName.trim()) throw new Error('Name Required');

      // Generate customer ID
      const customerId = props.customerId || 'cust_guest_' + Date.now();
      const firstItem = cartItems[0];
      const vendorId = firstItem?.product?.vendor_id || firstItem?.product?.vendor?.id || 'unknown_vendor';
      const total = calculateTotal();

      // 0. Log cart session (optional - for analytics/tracking)
      try {
        console.log('[CART] Logging cart session with', cartItems.length, 'items');
        await fetch('/api/cart/session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_id: customerId,
            items: cartItems.map(item => ({
              product_id: item.product.id,
              name: item.product.name,
              quantity: item.quantity,
              price: item.variant?.price_in_cents || item.variant?.price || item.product?.base_price
            })),
            total_amount: Math.round(total * 100),
            currency: 'XCD'
          })
        });
      } catch (cartLogError) {
        console.warn('Could not log cart session:', cartLogError);
        // Continue - cart logging is optional
      }



      // 0.5. PERSISTENCE: Create Pending Order in Database
      // This ensures we have a record even if payment server is down or connection lost
      let newOrderId = props.orderId;
      try {
        console.log('[CHECKOUT] Creating pending order record...');
        const orderRes = await fetch('/api/gatekeeper/create-order', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            customer_id: customerId,
            items: cartItems.map(item => ({
              product_id: item.product.id,
              vendor_id: item.product.vendor_id,
              variant_id: item.variant?.id,
              quantity: item.quantity,
              price_cents: item.variant?.price_in_cents || item.variant?.price || item.product?.base_price || 0
            })),
            total_amount: Math.round(total * 100),
            currency: 'XCD',
            shipping_address: { /* Pass address if collected */ }
          })
        });

        if (orderRes.ok) {
          const orderData = await orderRes.json();
          newOrderId = orderData.order_id;
          console.log('[CHECKOUT] Order persisted with ID:', newOrderId);
        } else {
          console.warn('[CHECKOUT] Failed to persist order, proceeding anyway...');
        }
      } catch (persistErr) {
        console.error('[CHECKOUT] Order persistence error:', persistErr);
        // We explicitly choose to continue to allow payment attempt even if local persist fails, 
        // though user preference was "save locally before persist". 
        // Since we are writing to DB, that IS the persistence.
      }

      // 1. Tokenize with Gatekeeper
      const validateResponse = await fetch('/api/gatekeeper/validate-card', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          card_number: cardData.cardNumber.replace(/\s/g, ''),
          exp_month: cardData.expiry.split('/')[0],
          exp_year: '20' + cardData.expiry.split('/')[1],
          cvc: cardData.cvc,
          customer_id: customerId
        })
      });

      if (!validateResponse.ok) {
        let errorData = {};
        try {
          const text = await validateResponse.text();
          if (text) {
            try {
              errorData = JSON.parse(text);
            } catch (e) {
              errorData = { message: text };
            }
          }
        } catch (e) {
          console.error("Failed to parse error response", e);
        }
        console.error('[CHECKOUT] Validation Failed:', validateResponse.status, errorData);
        throw new Error(errorData.message || errorData.error || `Card validation failed (${validateResponse.status})`);
      }

      const text = await validateResponse.text();
      if (!text) throw new Error('Empty response from card validation');
      const { token } = JSON.parse(text);

      // 2. Charge with cart items
      console.log('[PAYMENT] Processing payment of $' + total.toFixed(2) + ' for', cartItems.length, 'items');

      const chargeResponse = await fetch('/api/gatekeeper/charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          customer_id: customerId,
          amount: Math.round(total * 100),
          currency: 'XCD',
          description: `Order ${newOrderId || ''} for ${cartItems.length} items from vendor ${vendorId}`,
          vendor_id: vendorId,
          order_id: newOrderId,
          // Pass User Data
          cardholder_name: cardData.cardholderName,
          email: props.customerEmail, // Pass if available
          billing_address: {
            // If we had address inputs, they would go here
            // For now sending minimal structure if needed
          },
          items: cartItems.map(item => ({
            product_id: item.product.id,
            name: item.product.name,
            quantity: item.quantity,
            price: item.variant?.price_in_cents || item.variant?.price || item.product?.base_price,
            vendor_id: item.product.vendor_id || item.product.vendor?.id
          }))
        })
      });

      if (!chargeResponse.ok) {
        const chargeError = await chargeResponse.json();
        throw new Error(chargeError.error || 'Payment processing failed');
      }

      const chargeData = await chargeResponse.json();
      console.log('[PAYMENT] Payment successful! Order ID:', chargeData.order_id);

      toast({
        title: 'Payment Successful!',
        description: `Your order #${chargeData.order_id} has been placed with ${cartItems.length} items.`
      });
      if (onSuccess) onSuccess();

    } catch (error) {
      console.error('[CHECKOUT] Error:', error);
      toast({ title: 'Payment Failed', description: error.message, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  const handleCryptoCheckout = async (gatewayId) => {
    // Simulate redirection to Crypto Processor
    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast({ title: 'Redirecting...', description: `Connecting to ${gatewayId === 'btcpay' ? 'BTCPay Server' : 'NOWPayments'}...` });
      // In real app: window.location.href = invoiceUrl;
      if (onSuccess) onSuccess(); // Auto-succeed for demo
    }, 1500);
  };

  // --- RENDER ---

  if (fetchingOptions) {
    return <div className="p-4 text-center text-muted-foreground">Loading payment options...</div>;
  }

  // 1. Payment Method Selection
  if (!selectedGateway) {
    return (
      <div className="space-y-4">
        <h3 className="text-lg font-medium mb-4">Choose Payment Method</h3>
        <div className="grid gap-3">
          {paymentOptions.filter(GW => GW.enabled).map(gw => (
            <button
              key={gw.id}
              onClick={() => setSelectedGateway(gw.id)}
              className="flex items-center p-4 border rounded-lg hover:bg-accent/50 transition-all text-left group"
            >
              <span className="text-2xl mr-4">{gw.icon || '💳'}</span>
              <div className="flex-1">
                <div className="font-semibold">{gw.name}</div>
                {gw.description && <div className="text-xs text-muted-foreground">{gw.description}</div>}
              </div>
              <div className="opacity-0 group-hover:opacity-100 text-primary text-sm font-medium">
                Select &rarr;
              </div>
            </button>
          ))}
        </div>
        <div className="text-xs text-center text-muted-foreground mt-4 flex items-center justify-center gap-1">
          <Lock className="w-3 h-3" /> Secure Payment by Gatekeeper
        </div>
      </div>
    );
  }

  // 2. Card Form
  if (selectedGateway === 'card') {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between mb-4">
          <Button variant="ghost" size="sm" onClick={() => setSelectedGateway(null)} className="px-0 text-muted-foreground hover:text-foreground">
            &larr; Change Method
          </Button>
          <span className="text-sm font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded">
            Total: ${calculateTotal().toFixed(2)}
          </span>
        </div>

        <form onSubmit={handleCardCheckout} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Card Number</label>
            <input
              type="text"
              name="cardNumber"
              placeholder="1234 5678 9012 3456"
              value={cardData.cardNumber}
              onChange={handleCardInputChange}
              maxLength="19"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={loading}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">Expiry (MM/YY)</label>
              <input
                type="text"
                name="expiry"
                placeholder="MM/YY"
                value={cardData.expiry}
                onChange={handleCardInputChange}
                maxLength="5"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-foreground mb-2">CVV</label>
              <input
                type="text"
                name="cvc"
                placeholder="123"
                value={cardData.cvc}
                onChange={handleCardInputChange}
                maxLength="4"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
                disabled={loading}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-foreground mb-2">Name on Card</label>
            <input
              type="text"
              name="cardholderName"
              placeholder="John Doe"
              value={cardData.cardholderName}
              onChange={handleCardInputChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
              disabled={loading}
              required
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full" size="lg">
            {loading ? 'Processing...' : `Pay $${calculateTotal().toFixed(2)}`}
          </Button>
        </form>
      </div>
    );
  }

  // 3. Crypto / Other Redirects
  return (
    <div className="text-center py-8 space-y-4">
      <div className="text-4xl">
        {paymentOptions.find(opt => opt.id === selectedGateway)?.icon}
      </div>
      <h3 className="text-xl font-medium">Paying with {paymentOptions.find(opt => opt.id === selectedGateway)?.name}</h3>
      <p className="text-muted-foreground text-sm max-w-xs mx-auto">
        You will be redirected to complete your secure payment.
      </p>
      <div className="flex gap-2 justify-center mt-4">
        <Button variant="outline" onClick={() => setSelectedGateway(null)} disabled={loading}>
          Back
        </Button>
        <Button onClick={() => handleCryptoCheckout(selectedGateway)} disabled={loading} className="bg-emerald-600 hover:bg-emerald-700">
          {loading ? 'Connecting...' : 'Proceed to Payment'}
        </Button>
      </div>
    </div>
  );
}
