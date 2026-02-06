-- Cart Tracking Tables
-- Ensures all item data is saved to database when added to any cart

-- 1. Cart Sessions Table
-- Tracks each shopping cart session
CREATE TABLE IF NOT EXISTS public.cart_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL,
  items_count INTEGER DEFAULT 0,
  total_amount_cents INTEGER DEFAULT 0,
  currency TEXT DEFAULT 'XCD',
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Cart Items Table (NEW)
-- Tracks individual items added/removed from carts
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cart_session_id UUID REFERENCES public.cart_sessions(id) ON DELETE CASCADE,
  customer_id TEXT NOT NULL,
  product_id UUID NOT NULL,
  product_name TEXT NOT NULL,
  product_image TEXT,
  quantity INTEGER NOT NULL DEFAULT 1,
  price_cents INTEGER,
  currency TEXT DEFAULT 'XCD',
  variant_id UUID,
  variant_name TEXT,
  vendor_id UUID REFERENCES public.vendors(id) ON DELETE SET NULL,
  action TEXT NOT NULL, -- 'added' or 'removed'
  source TEXT, -- 'product_page', 'search', 'recommendation', etc.
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Indexes for fast queries
CREATE INDEX IF NOT EXISTS idx_cart_sessions_customer_id ON public.cart_sessions(customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_sessions_created_at ON public.cart_sessions(created_at);
CREATE INDEX IF NOT EXISTS idx_cart_items_cart_session_id ON public.cart_items(cart_session_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_customer_id ON public.cart_items(customer_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_product_id ON public.cart_items(product_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_vendor_id ON public.cart_items(vendor_id);
CREATE INDEX IF NOT EXISTS idx_cart_items_created_at ON public.cart_items(created_at);

-- 4. Analytics View
-- Summarizes cart activity
CREATE OR REPLACE VIEW public.cart_analytics AS
SELECT 
  ci.customer_id,
  COUNT(DISTINCT ci.cart_session_id) as total_sessions,
  COUNT(CASE WHEN ci.action = 'added' THEN 1 END) as items_added,
  COUNT(CASE WHEN ci.action = 'removed' THEN 1 END) as items_removed,
  COUNT(DISTINCT ci.product_id) as unique_products,
  COUNT(DISTINCT ci.vendor_id) as unique_vendors,
  SUM(CASE WHEN ci.action = 'added' THEN ci.quantity ELSE 0 END) as total_quantity_added,
  MAX(ci.created_at) as last_cart_activity
FROM public.cart_items ci
GROUP BY ci.customer_id;

-- Sample: Get all items added to a specific customer's cart
-- SELECT * FROM cart_items WHERE customer_id = 'user123' AND action = 'added' ORDER BY created_at DESC;

-- Sample: Get cart abandonment metrics
-- SELECT 
--   ci.customer_id,
--   COUNT(DISTINCT ci.cart_session_id) as carts_created,
--   COUNT(DISTINCT o.id) as orders_completed,
--   COUNT(DISTINCT ci.cart_session_id) - COUNT(DISTINCT o.id) as carts_abandoned
-- FROM cart_items ci
-- LEFT JOIN orders o ON ci.customer_id = o.user_id
-- GROUP BY ci.customer_id;

-- ============================================================================
-- KYC/KYB Verification Tables
-- Marketplace persists verification results from Gatekeeper (modular service)
-- Gatekeeper handles verification logic, marketplace stores the data
-- ============================================================================

-- 5. Customer KYC Verifications
-- Stores KYC verification status for marketplace customers
CREATE TABLE IF NOT EXISTS public.customer_kyc_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id TEXT NOT NULL UNIQUE,
  gatekeeper_verification_id TEXT,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  state TEXT,
  postal_code TEXT,
  country TEXT,
  document_type TEXT, -- 'passport', 'national_id', 'driver_license'
  document_number TEXT,
  document_image_url TEXT,
  selfie_image_url TEXT,
  verification_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  rejection_reason TEXT,
  gatekeeper_response JSONB DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Vendor KYB Verifications  
-- Stores KYB verification status for marketplace vendors
CREATE TABLE IF NOT EXISTS public.vendor_kyb_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  vendor_id UUID NOT NULL UNIQUE REFERENCES public.vendors(id) ON DELETE CASCADE,
  gatekeeper_verification_id TEXT,
  business_name TEXT NOT NULL,
  business_registration_number TEXT,
  business_type TEXT, -- 'sole_proprietor', 'llc', 'corporation', 'partnership'
  ein_tax_id TEXT,
  business_address TEXT,
  business_city TEXT,
  business_state TEXT,
  business_postal_code TEXT,
  business_country TEXT,
  authorized_representative_name TEXT,
  authorized_representative_title TEXT,
  authorized_representative_email TEXT,
  beneficial_owners JSONB DEFAULT '[]'::jsonb, -- Array of owner objects
  company_registration_document_url TEXT,
  ownership_verification_document_url TEXT,
  beneficial_ownership_declaration_url TEXT,
  verification_status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
  rejection_reason TEXT,
  gatekeeper_response JSONB DEFAULT '{}'::jsonb,
  submitted_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  verified_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Indexes for verification lookups
CREATE INDEX IF NOT EXISTS idx_customer_kyc_customer_id ON public.customer_kyc_verifications(customer_id);
CREATE INDEX IF NOT EXISTS idx_customer_kyc_status ON public.customer_kyc_verifications(verification_status);
CREATE INDEX IF NOT EXISTS idx_customer_kyc_created_at ON public.customer_kyc_verifications(submitted_at);
CREATE INDEX IF NOT EXISTS idx_vendor_kyb_vendor_id ON public.vendor_kyb_verifications(vendor_id);
CREATE INDEX IF NOT EXISTS idx_vendor_kyb_status ON public.vendor_kyb_verifications(verification_status);
CREATE INDEX IF NOT EXISTS idx_vendor_kyb_created_at ON public.vendor_kyb_verifications(submitted_at);

-- 8. Helper function to get customer KYC status
CREATE OR REPLACE FUNCTION public.get_customer_kyc_status(p_customer_id TEXT)
RETURNS TABLE (
  is_verified BOOLEAN,
  verification_status TEXT,
  verified_at TIMESTAMP WITH TIME ZONE
) LANGUAGE SQL STABLE AS $$
  SELECT 
    (verification_status = 'approved') as is_verified,
    verification_status,
    verified_at
  FROM public.customer_kyc_verifications
  WHERE customer_id = p_customer_id
  LIMIT 1;
$$;

-- 9. Helper function to get vendor KYB status
CREATE OR REPLACE FUNCTION public.get_vendor_kyb_status(p_vendor_id UUID)
RETURNS TABLE (
  is_verified BOOLEAN,
  verification_status TEXT,
  verified_at TIMESTAMP WITH TIME ZONE
) LANGUAGE SQL STABLE AS $$
  SELECT 
    (verification_status = 'approved') as is_verified,
    verification_status,
    verified_at
  FROM public.vendor_kyb_verifications
  WHERE vendor_id = p_vendor_id
  LIMIT 1;
$$;
