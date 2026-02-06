/**
 * Gatekeeper Payment Service
 * Replaces PayPal integration with Gatekeeper as the primary payment processor
 */

import fetch from 'node-fetch';
import { supabase } from './supabaseClient.js';

const GATEKEEPER_API = {
  sandbox: process.env.GATEKEEPER_API_URL || 'http://127.0.0.1:4000',
  production: process.env.GATEKEEPER_API_URL || 'https://gatekeeper.example.com'
};

const NODE_ENV = (process.env.NODE_ENV || process.env.VITE_NODE_ENV || 'development').toLowerCase();
const ENV = NODE_ENV === 'production' || NODE_ENV === 'live' ? 'production' : 'sandbox';

// Gatekeeper Configuration
const GATEKEEPER_CONFIG = {
  apiUrl: GATEKEEPER_API[ENV],
  apiKey: process.env.GATEKEEPER_API_KEY,
  environment: ENV
};

// Validate Gatekeeper configuration
if (!GATEKEEPER_CONFIG.apiKey) {
  console.error('Missing Gatekeeper API key. Set GATEKEEPER_API_KEY in environment variables.');
}

/**
 * Initialize a billing session with Gatekeeper
 * @param {Object} billingData - Billing information
 * @returns {Promise<Object>} - Session details with payment URL
 */
export async function initializeBillingSession(billingData) {
  try {
    const {
      customer_id,
      amount,
      currency = 'XCD',
      description,
      metadata = {}
    } = billingData;

    const payload = {
      customer_id,
      amount,
      currency,
      description,
      metadata,
      environment: ENV
    };

    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/billing/session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gatekeeper API error: ${error.message || 'Unknown error'}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to initialize billing session:', error.message);
    throw error;
  }
}

/**
 * Validate card using Luhn algorithm
 * @param {string} cardNumber - Card number without spaces
 * @returns {boolean} - Valid card number
 */
function validateLuhnChecksum(cardNumber) {
  let sum = 0;
  let isEven = false;

  for (let i = cardNumber.length - 1; i >= 0; i--) {
    let digit = parseInt(cardNumber.charAt(i), 10);

    if (isEven) {
      digit *= 2;
      if (digit > 9) {
        digit -= 9;
      }
    }

    sum += digit;
    isEven = !isEven;
  }

  return sum % 10 === 0;
}

/**
 * Determine card brand from card number
 * @param {string} cardNumber - Card number
 * @returns {string} - Card brand
 */
function detectCardBrand(cardNumber) {
  const patterns = {
    visa: /^4[0-9]{12}(?:[0-9]{3})?$/,
    mastercard: /^5[1-5][0-9]{14}$/,
    amex: /^3[47][0-9]{13}$/,
    discover: /^6(?:011|5[0-9]{2})[0-9]{12}$/
  };

  for (const [brand, pattern] of Object.entries(patterns)) {
    if (pattern.test(cardNumber)) {
      return brand;
    }
  }

  return 'unknown';
}

/**
 * Validate billing method (card)
 * @param {Object} cardData - Card details
 * @returns {Promise<Object>} - Validation result
 */
export async function validateBillingMethod(cardData) {
  try {
    const {
      card_number,
      exp_month,
      exp_year,
      cvc,
      cardholder_name,
      customer_id
    } = cardData;

    // Call the real Gatekeeper Identity API for card validation
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/billing/validate-card`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify({
        card_number,
        exp_month,
        exp_year,
        cvc,
        customer_id
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Card validation failed');
    }

    return await response.json();
  } catch (error) {
    console.error('Card validation error:', error.message);
    return {
      valid: false,
      error: error.message
    };
  }
}

/**
 * Create a payment (charge) with token
 * @param {Object} paymentData - Payment details
 * @returns {Promise<Object>} - Payment result
 */
/**
 * Create a payment charge
 * @param {Object} paymentData - Payment details
 * @param {string} paymentData.token - Payment token from Gatekeeper
 * @param {string} paymentData.customer_id - Customer ID (should be profiles ID from marketplace)
 * @param {number} paymentData.amount - Amount in cents
 * @param {string} paymentData.currency - Currency code
 * @param {string} paymentData.description - Payment description
 * @param {string} paymentData.order_id - Order ID reference
 * @param {string} paymentData.vendor_id - Vendor ID reference (from vendors table)
 * @param {Object} paymentData.metadata - Additional metadata
 * @returns {Promise<Object>} - Payment result
 */
export async function createPayment(paymentData) {
  try {
    const {
      token,
      customer_id,
      amount,
      currency = 'XCD',
      description,
      order_id,
      vendor_id,
      token_id, // Alias for token
      metadata = {},
      // New fields for user data
      cardholder_name,
      email,
      billing_address,
      shipping_address
    } = paymentData;

    // Call the real Gatekeeper Identity API for charging
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/payments/charge`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify({
        token: token || token_id,
        customer_id,
        vendor_id,
        order_id,
        amount,
        currency,
        description,
        items: metadata.items || [],
        // Pass user data to gateway
        cardholder_name,
        email,
        billing_address,
        shipping_address
      })
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.details || error.message || 'Payment failed');
    }

    const result = await response.json();

    // Store local copy in marketplace database
    try {
      if (order_id || vendor_id) {
        const { error: dbError } = await supabase.from('payments').insert({
          order_id: order_id || null,
          provider_payment_id: result.id,
          provider: 'gatekeeper',
          amount: amount / 100, // Convert cents to dollars
          currency,
          status: result.status === 'succeeded' ? 'captured' : 'pending',
          raw_response: {
            ...metadata,
            customer_profiles_id: customer_id,  // Store profiles ID
            vendor_id,
            gatekeeper_response: result
          }
        }).select();

        if (dbError) console.warn('[SUPABASE] Marketplace copy failed:', dbError.message);
      }
    } catch (dbError) {
      console.warn('Could not store local payment copy:', dbError.message);
    }

    return result;
  } catch (error) {
    console.error('Payment creation error:', error.message);
    throw error;
  }
}

/**
 * Get payment status
 * @param {string} paymentId - Payment ID
 * @returns {Promise<Object>} - Payment status
 */
export async function getPaymentStatus(paymentId) {
  try {
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/payments/${paymentId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to get payment status');
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Failed to get payment status:', error.message);
    throw error;
  }
}

/**
 * Refund a payment
 * @param {Object} refundData - Refund details
 * @returns {Promise<Object>} - Refund result
 */
export async function refundPayment(refundData) {
  try {
    const {
      payment_id,
      amount,
      reason,
      metadata = {}
    } = refundData;

    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/payments/${payment_id}/refund`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify({
        amount,
        reason,
        metadata,
        environment: ENV
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Refund failed');
    }

    // Store refund record in database
    await supabase.from('refunds').insert({
      payment_id,
      amount,
      status: data.status,
      refund_id: data.id,
      reason,
      metadata: data.metadata || {}
    });

    return data;
  } catch (error) {
    console.error('Refund error:', error.message);
    throw error;
  }
}

/**
 * Store billing method for future charges
 * @param {Object} methodData - Billing method details
 * @returns {Promise<Object>} - Stored method
 */
export async function storeBillingMethod(methodData) {
  try {
    const {
      customer_id,
      card_token,
      is_default = false,
      metadata = {}
    } = methodData;

    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/billing-methods`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify({
        customer_id,
        card_token,
        is_default,
        metadata,
        environment: ENV
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || 'Failed to store billing method');
    }

    // Store in database
    try {
      const { error: dbError } = await supabase.from('billing_methods').insert({
        customer_id,
        gatekeeper_method_id: data.id,
        brand: data.brand,
        last4: data.last4,
        exp_month: data.exp_month,
        exp_year: data.exp_year,
        is_default,
        environment: ENV,
        metadata
      });
      if (dbError) console.warn('[SUPABASE] Could not store billing method:', dbError.message);
    } catch (dbError) {
      console.warn('[SUPABASE ERROR] billing_methods insert failed:', dbError.message);
      // Continue - we have the gatekeeper data anyway
    }

    return data;
  } catch (error) {
    console.error('Failed to store billing method:', error.message);
    throw error;
  }
}

/**
 * Get billing methods for customer
 * @param {string} customerId - Customer ID
 * @returns {Promise<Array>} - List of billing methods
 */
export async function getBillingMethods(customerId) {
  try {
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/customers/${customerId}/billing-methods`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to get billing methods');
    }

    const data = await response.json();
    return data.methods || [];
  } catch (error) {
    console.error('Failed to get billing methods:', error.message);
    return [];
  }
}

/**
 * Delete billing method
 * @param {string} methodId - Billing method ID
 * @returns {Promise<void>}
 */
export async function deleteBillingMethod(methodId) {
  try {
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/billing-methods/${methodId}`, {
      method: 'DELETE',
      headers: {
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to delete billing method');
    }

    // Remove from database
    await supabase.from('billing_methods').delete().eq('gatekeeper_method_id', methodId);
  } catch (error) {
    console.error('Failed to delete billing method:', error.message);
    throw error;
  }
}

/**
 * Get customer payment history
 * @param {string} customerId - Customer ID
 * @returns {Promise<Array>} - Payment history
 */
export async function getPaymentHistory(customerId) {
  try {
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/api/customers/${customerId}/payments`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to get payment history');
    }

    const data = await response.json();
    return data.payments || [];
  } catch (error) {
    console.error('Failed to get payment history:', error.message);
    return [];
  }
}

/**
 * Submit KYC verification for a user
 * @param {Object} userData - User profile data from marketplace
 * @returns {Promise<Object>} - Verification result
 */
export async function submitKYCVerification(userData) {
  try {
    const {
      id,
      full_name,
      email,
      phone,
      address,
      city,
      state,
      zip_code,
      country,
      metadata = {}
    } = userData;

    const payload = {
      external_id: id,
      type: 'individual',
      data: {
        legal_name: full_name,
        contact_email: email,
        phone_number: phone,
        address: {
          line1: address,
          city,
          state,
          postal_code: zip_code,
          country
        }
      },
      metadata: {
        ...metadata,
        source: 'marketplace_profile_sync'
      },
      environment: ENV
    };

    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/v1/verifications`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gatekeeper API error: ${error.message || 'Unknown error'}`);
    }

    const verification = await response.json();

    // Store local record in marketplace
    try {
      await supabase.from('verifications').insert({
        user_id: id,
        gatekeeper_verification_id: verification.id,
        type: 'KYC',
        status: verification.status,
        metadata: {
          synced_at: new Date().toISOString(),
          gatekeeper_status: verification.status
        }
      });
    } catch (dbErr) {
      console.warn('[SUPABASE] Failed to log KYC event:', dbErr.message);
    }

    return verification;
  } catch (error) {
    console.error('Failed to submit KYC verification:', error.message);
    throw error;
  }
}

/**
 * Submit KYB verification for a vendor
 * @param {Object} businessData - Vendor/Business data from marketplace
 * @returns {Promise<Object>} - Verification result
 */
export async function submitKYBVerification(businessData) {
  try {
    const {
      id,
      name,
      slug,
      description,
      website,
      owner_id,
      metadata = {}
    } = businessData;

    const payload = {
      external_id: id,
      type: 'business',
      business_name: name,
      handle: slug,
      description,
      url: website,
      beneficial_owner: {
        id: owner_id,
        inherit_from_kyc: true // Attempt smart inheritance if owner is KYC'd
      },
      metadata: {
        ...metadata,
        marketplace_vendor_id: id,
        source: 'marketplace_vendor_sync'
      },
      environment: ENV
    };

    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/v1/business/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Gatekeeper API error: ${error.message || 'Unknown error'}`);
    }

    const verification = await response.json();

    // Store local record in marketplace
    try {
      await supabase.from('verifications').insert({
        user_id: owner_id,
        vendor_id: id,
        gatekeeper_verification_id: verification.id,
        type: 'KYB',
        status: verification.status,
        metadata: {
          synced_at: new Date().toISOString(),
          gatekeeper_status: verification.status,
          business_name: name
        }
      });
    } catch (dbErr) {
      console.warn('[SUPABASE] Failed to log KYB event:', dbErr.message);
    }

    return verification;
  } catch (error) {
    console.error('Failed to submit KYB verification:', error.message);
    throw error;
  }
}

/**
 * Get verification status
 * @param {string} verificationId - ID returned by submission
 * @returns {Promise<Object>} - Status details
 */
export async function getVerificationStatus(verificationId) {
  try {
    const response = await fetch(`${GATEKEEPER_CONFIG.apiUrl}/v1/verifications/${verificationId}`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${GATEKEEPER_CONFIG.apiKey}`
      }
    });

    if (!response.ok) {
      throw new Error('Failed to get verification status');
    }

    return await response.json();
  } catch (error) {
    console.error('Failed to get verification status:', error.message);
    throw error;
  }
}

/**
 * Create billing ledger entry
 * @param {Object} ledgerData - Ledger entry details
 * @returns {Promise<Object>} - Created entry
 */
export async function createLedgerEntry(ledgerData) {
  try {
    const {
      customer_id,
      type, // 'CREDIT' or 'DEBIT'
      amount,
      description,
      reference_id,
      metadata = {}
    } = ledgerData;

    const { data, error } = await supabase.from('billing_ledger').insert({
      customer_id,
      type,
      amount,
      description,
      reference_id,
      environment: ENV,
      metadata
    }).select();

    if (error) throw error;

    return data[0];
  } catch (error) {
    console.error('Failed to create ledger entry:', error.message);
    throw error;
  }
}

export default {
  initializeBillingSession,
  validateBillingMethod,
  createPayment,
  getPaymentStatus,
  refundPayment,
  storeBillingMethod,
  getBillingMethods,
  deleteBillingMethod,
  getPaymentHistory,
  createLedgerEntry
};
