import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet';
import { motion } from 'framer-motion';
import { CreditCard, Shield, ArrowLeft, CheckCircle, Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/contexts/SupabaseAuthContext';
import { useToast } from '@/components/ui/use-toast';

const PaymentPage = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();

  const [loading, setLoading] = useState(false);
  const [paymentComplete, setPaymentComplete] = useState(false);
  const [cardData, setCardData] = useState({
    cardNumber: '',
    expiry: '',
    cvc: '',
    cardholderName: ''
  });

  const tier = searchParams.get('tier');
  const price = searchParams.get('price');

  // Define tier details
  const tierDetails = {
    'Starter': {
      price: 'XCD 50',
      description: 'Basic seller subscription',
      commission: '8%',
      features: ['Basic dashboard', 'Standard support', 'Platform payments']
    },
    'Professional': {
      price: 'XCD 150',
      description: 'Growing business subscription',
      commission: '6%',
      features: ['Advanced analytics', 'Priority support', 'Direct payments']
    },
    'Enterprise': {
      price: 'XCD 300',
      description: 'Established seller subscription',
      commission: '5%',
      features: ['All features', 'Dedicated support', 'API access']
    }
  };

  const selectedTier = tierDetails[tier];

  if (!tier || !selectedTier) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Invalid Plan Selection</h2>
          <Button onClick={() => navigate('/become-seller')}>
            Back to Plans
          </Button>
        </div>
      </div>
    );
  }

  const handleCardInputChange = (e) => {
    const { name, value } = e.target;
    
    if (name === 'cardNumber') {
      // Format card number with spaces
      const formatted = value.replace(/\s/g, '').replace(/(\d{4})/g, '$1 ').trim();
      setCardData({ ...cardData, [name]: formatted.slice(0, 19) });
    } else if (name === 'expiry') {
      // Format expiry as MM/YY
      const formatted = value.replace(/\D/g, '');
      if (formatted.length >= 2) {
        setCardData({ ...cardData, [name]: formatted.slice(0, 2) + '/' + formatted.slice(2, 4) });
      } else {
        setCardData({ ...cardData, [name]: formatted });
      }
    } else if (name === 'cvc') {
      // Only numbers for CVC
      setCardData({ ...cardData, [name]: value.replace(/\D/g, '').slice(0, 4) });
    } else {
      setCardData({ ...cardData, [name]: value });
    }
  };

  const handlePayment = async (e) => {
    e.preventDefault();

    if (!user) {
      toast({
        title: 'Authentication Required',
        description: 'Please sign in to continue with payment.',
        variant: 'destructive'
      });
      sessionStorage.setItem('redirectAfterLogin', window.location.pathname + window.location.search);
      navigate('/auth');
      return;
    }

    // Validate card data
    if (!cardData.cardNumber.replace(/\s/g, '').match(/^\d{16}$/)) {
      toast({
        title: 'Invalid Card Number',
        description: 'Please enter a valid 16-digit card number.',
        variant: 'destructive'
      });
      return;
    }

    if (!cardData.expiry.match(/^\d{2}\/\d{2}$/)) {
      toast({
        title: 'Invalid Expiry',
        description: 'Please enter expiry in MM/YY format.',
        variant: 'destructive'
      });
      return;
    }

    if (!cardData.cvc.match(/^\d{3,4}$/)) {
      toast({
        title: 'Invalid CVC',
        description: 'Please enter a valid CVC (3-4 digits).',
        variant: 'destructive'
      });
      return;
    }

    if (!cardData.cardholderName.trim()) {
      toast({
        title: 'Name Required',
        description: 'Please enter the cardholder name.',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);

    try {
      // Step 1: Validate card with Gatekeeper
      const validateResponse = await fetch('/api/gatekeeper/validate-card', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          card_number: cardData.cardNumber.replace(/\s/g, ''),
          exp_month: cardData.expiry.split('/')[0],
          exp_year: cardData.expiry.split('/')[1],
          cvc: cardData.cvc,
          cardholder_name: cardData.cardholderName,
          customer_id: user.id
        })
      });

      if (!validateResponse.ok) {
        const error = await validateResponse.json();
        throw new Error(error.error || 'Card validation failed');
      }

      const validated = await validateResponse.json();
      
      // Step 2: Create payment charge
      const priceAmount = parseInt(selectedTier.price.replace(/[^\d]/g, ''));
      
      const chargeResponse = await fetch('/api/gatekeeper/charge', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          customer_id: user.id,
          billing_method_id: validated.billing_method_id,
          amount: priceAmount,
          currency: 'XCD',
          description: `${tier} Seller Tier Subscription`,
          metadata: {
            tier: tier.toLowerCase(),
            tier_type: 'seller_subscription'
          }
        })
      });

      if (!chargeResponse.ok) {
        const error = await chargeResponse.json();
        throw new Error(error.error || 'Payment processing failed');
      }

      const charge = await chargeResponse.json();

      // Step 3: Update user tier in Supabase
      const { supabase } = await import('../lib/customSupabaseClient');

      const { error } = await supabase
        .from('profiles')
        .update({
          seller_tier: tier.toLowerCase(),
          subscription_active: true,
          subscription_start: new Date().toISOString(),
          commission_rate: parseInt(selectedTier.commission.replace('%', '')),
          payment_method: 'gatekeeper',
          last_payment_id: charge.payment_id
        })
        .eq('id', user.id);

      if (error) throw error;

      setPaymentComplete(true);

      toast({
        title: 'Payment Successful!',
        description: `Welcome to the ${tier} tier! Your subscription is now active.`,
      });

      // Redirect to account page after a delay
      setTimeout(() => {
        navigate('/account-settings');
      }, 3000);

    } catch (error) {
      console.error('Payment error:', error);
      toast({
        title: 'Payment Failed',
        description: error.message || 'There was an error processing your payment. Please try again.',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  if (paymentComplete) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-green-50 to-emerald-50 flex items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-white rounded-2xl p-8 shadow-xl text-center max-w-md"
        >
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-4">Payment Successful!</h2>
          <p className="text-gray-600 mb-6">
            Welcome to the <span className="font-semibold text-[#00A86B]">{tier}</span> tier!
            Your subscription is now active.
          </p>
          <p className="text-sm text-gray-500">Redirecting to your account...</p>
        </motion.div>
      </div>
    );
  }

  return (
    <>
      <Helmet>
        <title>Complete Payment - {tier} Plan | SKN Bridge Trade</title>
        <meta name="description" content={`Complete your ${tier} subscription payment for SKN Bridge Trade seller account.`} />
      </Helmet>

      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 py-16 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Back Button */}
          <motion.button
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            onClick={() => navigate('/become-seller')}
            className="flex items-center space-x-2 text-[#1E90FF] hover:text-[#1E90FF]/80 transition-colors mb-8"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back to Plans</span>
          </motion.button>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Plan Summary */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-2xl p-6 shadow-lg border"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-6">Plan Summary</h2>

              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Plan:</span>
                  <span className="font-semibold text-[#1E90FF]">{tier}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Price:</span>
                  <span className="font-bold text-2xl text-[#00A86B]">{selectedTier.price}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Commission Rate:</span>
                  <span className="font-semibold">{selectedTier.commission}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-gray-600">Billing:</span>
                  <span className="font-semibold">Monthly</span>
                </div>

                <hr className="my-4" />

                <div className="space-y-2">
                  <h3 className="font-semibold text-gray-900">Included Features:</h3>
                  <ul className="space-y-1">
                    {selectedTier.features.map((feature, index) => (
                      <li key={index} className="text-sm text-gray-600 flex items-center">
                        <CheckCircle className="w-4 h-4 text-green-500 mr-2 flex-shrink-0" />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </motion.div>

            {/* Payment Form */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-lg border"
            >
              <div className="flex items-center mb-6">
                <CreditCard className="w-6 h-6 text-[#00A86B] mr-3" />
                <h2 className="text-2xl font-bold text-gray-900">Payment Details</h2>
              </div>

              <div className="space-y-6">
                {/* Mock Payment Form */}
                <form onSubmit={handlePayment} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Card Number
                    </label>
                    <input
                      type="text"
                      name="cardNumber"
                      placeholder="1234 5678 9012 3456"
                      value={cardData.cardNumber}
                      onChange={handleCardInputChange}
                      maxLength="19"
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00A86B] focus:border-transparent"
                      disabled={loading}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Expiry Date (MM/YY)
                      </label>
                      <input
                        type="text"
                        name="expiry"
                        placeholder="MM/YY"
                        value={cardData.expiry}
                        onChange={handleCardInputChange}
                        maxLength="5"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00A86B] focus:border-transparent"
                        disabled={loading}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        CVV
                      </label>
                      <input
                        type="text"
                        name="cvc"
                        placeholder="123"
                        value={cardData.cvc}
                        onChange={handleCardInputChange}
                        maxLength="4"
                        className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00A86B] focus:border-transparent"
                        disabled={loading}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Name on Card
                    </label>
                    <input
                      type="text"
                      name="cardholderName"
                      placeholder="John Doe"
                      value={cardData.cardholderName}
                      onChange={handleCardInputChange}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#00A86B] focus:border-transparent"
                      disabled={loading}
                      required
                    />
                  </div>

                  {/* Security Notice */}
                  <div className="flex items-center space-x-2 text-sm text-gray-600 bg-gray-50 p-3 rounded-lg">
                    <Lock className="w-4 h-4 text-green-500 flex-shrink-0" />
                    <span>Your payment information is secure and encrypted with Gatekeeper</span>
                  </div>

                  {/* Pay Button */}
                  <button
                    type="submit"
                    disabled={loading}
                    className="w-full bg-[#00A86B] hover:bg-[#00A86B]/90 disabled:bg-gray-400 text-white py-4 text-lg font-semibold rounded-lg transition-colors"
                  >
                    {loading ? (
                      <div className="flex items-center justify-center">
                        <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                        Processing Payment...
                      </div>
                    ) : (
                      `Pay ${selectedTier.price} - Subscribe Now`
                    )}
                  </button>

                  <p className="text-xs text-center text-gray-500">
                    By subscribing, you agree to our terms of service and privacy policy.
                    Subscription will auto-renew monthly.
                  </p>
                </form>
              </div>
            </motion.div>
          </div>
        </div>
      </div>
    </>
  );
};

export default PaymentPage;