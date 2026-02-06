// Configuration Reference for Gatekeeper Integration
// Use this file to understand how Gatekeeper is configured in SKN

/**
 * ENVIRONMENT VARIABLES
 * 
 * Add these to your .env file:
 */
export const GATEKEEPER_CONFIG = {
  // API Configuration
  apiKey: process.env.GATEKEEPER_API_KEY,
  apiUrl: process.env.GATEKEEPER_API_URL || 'http://localhost:4000',
  
  // Environment
  environment: process.env.NODE_ENV === 'production' ? 'production' : 'sandbox',
  
  // Currency
  defaultCurrency: 'XCD',
  
  // Retry Configuration
  maxRetries: 3,
  retryDelay: 1000, // ms
};

/**
 * REQUIRED ENVIRONMENT VARIABLES
 * 
 * .env format:
 * 
 * # Gatekeeper Payment Processor
 * GATEKEEPER_API_KEY=sk_test_your_key_here
 * GATEKEEPER_API_URL=http://localhost:4000
 * 
 * # For Frontend (Vite)
 * VITE_GATEKEEPER_API_URL=http://localhost:4000
 */

/**
 * API ENDPOINT CONFIGURATION
 * 
 * All endpoints are prefixed with /api/gatekeeper
 * Base URL: http://localhost:3001/api/gatekeeper (in development)
 */
export const GATEKEEPER_ENDPOINTS = {
  // Session Management
  INITIALIZE_SESSION: '/api/gatekeeper/initialize-session',
  
  // Card Operations
  VALIDATE_CARD: '/api/gatekeeper/validate-card',
  GET_METHODS: '/api/gatekeeper/customer/:customerId/methods',
  DELETE_METHOD: '/api/gatekeeper/method/:methodId',
  
  // Payment Operations
  CHARGE: '/api/gatekeeper/charge',
  GET_PAYMENT_STATUS: '/api/gatekeeper/payment/:paymentId',
  GET_PAYMENT_HISTORY: '/api/gatekeeper/customer/:customerId/payments',
  REFUND: '/api/gatekeeper/refund',
  
  // Webhooks
  WEBHOOK: '/api/gatekeeper/webhook',
};

/**
 * DATABASE TABLES
 * 
 * The following tables are used by Gatekeeper integration:
 */
export const DATABASE_TABLES = {
  // Stores tokenized payment methods/cards
  BILLING_METHODS: 'billing_methods',
  
  // Ledger of all billing transactions
  BILLING_LEDGER: 'billing_ledger',
  
  // Payment transaction records
  PAYMENTS: 'payments',
  
  // Refund records
  REFUNDS: 'refunds',
};

/**
 * PAYMENT STATUSES
 * 
 * These are the possible payment states:
 */
export const PAYMENT_STATUSES = {
  PENDING: 'pending',
  SUCCEEDED: 'succeeded',
  FAILED: 'failed',
};

/**
 * LEDGER TYPES
 * 
 * Transaction types in billing ledger:
 */
export const LEDGER_TYPES = {
  CREDIT: 'CREDIT',   // Money added to account
  DEBIT: 'DEBIT',     // Money charged from account
};

/**
 * WEBHOOK EVENTS
 * 
 * Events that Gatekeeper sends to your webhook endpoint:
 */
export const WEBHOOK_EVENTS = {
  PAYMENT_SUCCEEDED: 'payment.succeeded',
  PAYMENT_FAILED: 'payment.failed',
  REFUND_COMPLETED: 'refund.completed',
  REFUND_FAILED: 'refund.failed',
};

/**
 * CARD VALIDATION RULES
 * 
 * Frontend validation rules for card input:
 */
export const CARD_VALIDATION = {
  // Card number must be 16 digits
  cardNumberLength: 16,
  cardNumberRegex: /^\d{16}$/,
  
  // Expiry format: MM/YY
  expiryFormat: 'MM/YY',
  expiryRegex: /^\d{2}\/\d{2}$/,
  
  // CVC: 3-4 digits
  cvcMinLength: 3,
  cvcMaxLength: 4,
  cvcRegex: /^\d{3,4}$/,
};

/**
 * TEST CARD NUMBERS
 * 
 * Use these for testing in sandbox environment:
 */
export const TEST_CARDS = {
  // Successful payment
  VISA_SUCCESS: {
    number: '4242 4242 4242 4242',
    expiry: 'any future date',
    cvc: 'any 3-4 digits',
  },
  
  // Failed payment
  VISA_DECLINE: {
    number: '4000 0000 0000 0002',
    expiry: 'any future date',
    cvc: 'any 3-4 digits',
  },
};

/**
 * SUPABASE INTEGRATION
 * 
 * Supabase client is imported from:
 */
export const SUPABASE_CONFIG = {
  // Used in: server/supabaseClient.js
  // Initialize with:
  // import { createClient } from '@supabase/supabase-js';
  // const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
};

/**
 * CORS & SECURITY CONFIGURATION
 * 
 * CORS is configured in server/index.js
 * Frontend URLs are specified in SERVER_CONFIG.frontend.urls
 * 
 * Headers for Gatekeeper API calls:
 */
export const API_HEADERS = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${process.env.GATEKEEPER_API_KEY}`,
};

/**
 * PAYMENT FLOW CONFIGURATION
 * 
 * This is how a payment is processed:
 */
export const PAYMENT_FLOW = {
  // Step 1: Validate card and get method token
  step1: {
    endpoint: 'POST /api/gatekeeper/validate-card',
    inputs: ['card_number', 'exp_month', 'exp_year', 'cvc', 'cardholder_name'],
    outputs: ['billing_method_id', 'last4', 'brand'],
  },
  
  // Step 2: Create payment charge
  step2: {
    endpoint: 'POST /api/gatekeeper/charge',
    inputs: ['customer_id', 'billing_method_id', 'amount', 'currency'],
    outputs: ['payment_id', 'status', 'amount'],
  },
  
  // Step 3: Update user subscription
  step3: {
    action: 'Update Supabase profiles table',
    fields: ['seller_tier', 'subscription_active', 'subscription_start', 'payment_method'],
  },
  
  // Step 4: Redirect to success page
  step4: {
    action: 'Navigate to /account-settings',
    delay: 3000, // milliseconds
  },
};

/**
 * ERROR CODES & MESSAGES
 * 
 * User-friendly error messages:
 */
export const ERROR_MESSAGES = {
  INVALID_CARD_NUMBER: 'Please enter a valid 16-digit card number',
  INVALID_EXPIRY: 'Please enter expiry in MM/YY format',
  INVALID_CVC: 'Please enter a valid CVC (3-4 digits)',
  MISSING_NAME: 'Please enter the cardholder name',
  VALIDATION_FAILED: 'Card validation failed. Please check your details.',
  PAYMENT_FAILED: 'Payment processing failed. Please try again.',
  NETWORK_ERROR: 'Network error. Please check your connection.',
  AUTHENTICATION_ERROR: 'Authentication required. Please sign in.',
};

/**
 * LOGGING CONFIGURATION
 * 
 * All Gatekeeper operations are logged with [Gatekeeper] prefix
 * For debugging, look for:
 * - [Gatekeeper API] - API calls
 * - [Gatekeeper Webhook] - Webhook events
 * - [Gatekeeper Service] - Service operations
 */
export const LOGGING = {
  prefix: '[Gatekeeper]',
  logLevel: 'info', // 'debug', 'info', 'warn', 'error'
  logPaymentRequests: true,
  logPaymentResponses: true,
  logWebhooks: true,
};

/**
 * RATE LIMITING
 * 
 * Recommended rate limits for Gatekeeper API:
 */
export const RATE_LIMITS = {
  // Max validation requests per minute
  validateCardPerMinute: 10,
  
  // Max charge requests per minute
  chargePerMinute: 5,
  
  // Max refund requests per minute
  refundPerMinute: 5,
};

/**
 * WEBHOOK CONFIGURATION
 * 
 * Configure in Gatekeeper dashboard:
 * Endpoint: https://yourdomain.com/api/gatekeeper/webhook
 * 
 * Events to receive:
 * - payment.succeeded
 * - payment.failed
 * - refund.completed
 */
export const WEBHOOK_CONFIG = {
  endpoint: '/api/gatekeeper/webhook',
  timeout: 30000, // milliseconds
  retryAttempts: 3,
  retryDelay: 5000, // milliseconds
};

/**
 * ENVIRONMENT SETUP CHECKLIST
 */
export const SETUP_CHECKLIST = [
  '✓ Install dependencies (npm install)',
  '✓ Configure .env with GATEKEEPER_API_KEY',
  '✓ Set GATEKEEPER_API_URL (default: http://localhost:4000)',
  '✓ Run database migration (GATEKEEPER_MIGRATION.sql)',
  '✓ Start Gatekeeper identity service',
  '✓ Start SKN backend and frontend',
  '✓ Test payment flow with test card',
  '✓ Configure production webhook URL',
  '✓ Update production environment variables',
  '✓ Deploy and monitor payment processing',
];

export default {
  GATEKEEPER_CONFIG,
  GATEKEEPER_ENDPOINTS,
  DATABASE_TABLES,
  PAYMENT_STATUSES,
  LEDGER_TYPES,
  WEBHOOK_EVENTS,
  CARD_VALIDATION,
  TEST_CARDS,
  PAYMENT_FLOW,
  ERROR_MESSAGES,
  LOGGING,
  RATE_LIMITS,
  WEBHOOK_CONFIG,
  SETUP_CHECKLIST,
};
