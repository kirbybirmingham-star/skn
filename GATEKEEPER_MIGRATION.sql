-- Migration SQL for Gatekeeper Integration
-- This script updates the database schema for Gatekeeper payment processing
-- Note: These tables may already exist from gatekeeper-identity setup

-- Create billing_methods table if not exists
-- Stores tokenized payment cards/methods
CREATE TABLE IF NOT EXISTS public.billing_methods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    gatekeeper_method_id TEXT UNIQUE NOT NULL,
    brand TEXT, -- VISA, MASTERCARD, etc
    last4 TEXT, -- Last 4 digits
    exp_month TEXT,
    exp_year TEXT,
    is_default BOOLEAN DEFAULT false,
    environment TEXT DEFAULT 'sandbox', -- 'sandbox' or 'live'
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Create billing_ledger table if not exists
-- Tracks all billing transactions and credits/debits
CREATE TABLE IF NOT EXISTS public.billing_ledger (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    type TEXT NOT NULL CHECK (type IN ('CREDIT', 'DEBIT')), -- CREDIT or DEBIT
    amount DECIMAL(10, 2) NOT NULL,
    description TEXT,
    reference_id TEXT, -- Payment ID or Refund ID
    environment TEXT DEFAULT 'sandbox',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Create payments table if not exists
-- Stores payment transaction records
CREATE TABLE IF NOT EXISTS public.payments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
    customer_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    payment_id TEXT UNIQUE NOT NULL, -- Gatekeeper payment ID
    amount DECIMAL(10, 2) NOT NULL,
    currency TEXT DEFAULT 'XCD',
    status TEXT NOT NULL DEFAULT 'pending', -- pending, succeeded, failed
    payment_method TEXT DEFAULT 'gatekeeper', -- Method type
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Create refunds table if not exists
-- Tracks refund transactions
CREATE TABLE IF NOT EXISTS public.refunds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    payment_id TEXT NOT NULL REFERENCES public.payments(payment_id) ON DELETE CASCADE,
    refund_id TEXT UNIQUE NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending', -- pending, succeeded, failed
    reason TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);

-- Enable RLS on new tables
ALTER TABLE public.billing_methods ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.billing_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.refunds ENABLE ROW LEVEL SECURITY;

-- Create RLS Policies for billing_methods
CREATE POLICY "Users can view their own billing methods" 
ON public.billing_methods FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Users can insert their own billing methods"
ON public.billing_methods FOR INSERT
WITH CHECK (auth.uid() = customer_id);

CREATE POLICY "Users can delete their own billing methods"
ON public.billing_methods FOR DELETE
USING (auth.uid() = customer_id);

-- Create RLS Policies for payments
CREATE POLICY "Users can view their own payments"
ON public.payments FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Service role can insert payments"
ON public.payments FOR INSERT
WITH CHECK (auth.role() = 'service_role');

CREATE POLICY "Service role can update payments"
ON public.payments FOR UPDATE
USING (auth.role() = 'service_role');

-- Create RLS Policies for refunds
CREATE POLICY "Users can view their own refunds"
ON public.refunds FOR SELECT
USING (EXISTS(
    SELECT 1 FROM public.payments
    WHERE payments.payment_id = refunds.payment_id
    AND payments.customer_id = auth.uid()
));

CREATE POLICY "Service role can manage refunds"
ON public.refunds FOR ALL
USING (auth.role() = 'service_role');

-- Create RLS Policies for billing_ledger
CREATE POLICY "Users can view their own ledger"
ON public.billing_ledger FOR SELECT
USING (auth.uid() = customer_id);

CREATE POLICY "Service role can manage ledger"
ON public.billing_ledger FOR ALL
USING (auth.role() = 'service_role');

-- Add indexes for performance
CREATE INDEX IF NOT EXISTS idx_billing_methods_customer_id ON public.billing_methods(customer_id);
CREATE INDEX IF NOT EXISTS idx_billing_methods_is_default ON public.billing_methods(is_default);
CREATE INDEX IF NOT EXISTS idx_billing_ledger_customer_id ON public.billing_ledger(customer_id);
CREATE INDEX IF NOT EXISTS idx_billing_ledger_type ON public.billing_ledger(type);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON public.payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_order_id ON public.payments(order_id);
CREATE INDEX IF NOT EXISTS idx_payments_status ON public.payments(status);
CREATE INDEX IF NOT EXISTS idx_refunds_payment_id ON public.refunds(payment_id);
CREATE INDEX IF NOT EXISTS idx_refunds_status ON public.refunds(status);

-- Update profiles table to add payment-related fields if not exists
-- (These may already exist, so we use ALTER TABLE IF NOT EXISTS approach)
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='profiles' AND column_name='payment_method'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN payment_method TEXT DEFAULT 'gatekeeper';
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='profiles' AND column_name='last_payment_id'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN last_payment_id TEXT;
    END IF;
    
    IF NOT EXISTS (
        SELECT 1 FROM information_schema.columns 
        WHERE table_name='profiles' AND column_name='default_billing_method_id'
    ) THEN
        ALTER TABLE public.profiles ADD COLUMN default_billing_method_id UUID REFERENCES public.billing_methods(id) ON DELETE SET NULL;
    END IF;
END $$;

-- Migration from old PayPal data (if applicable)
-- This section migrates existing PayPal payments to the new schema
/*
INSERT INTO public.payments (order_id, customer_id, payment_id, amount, currency, status, payment_method)
SELECT 
    id as order_id,
    user_id as customer_id,
    COALESCE(payment_id, gen_random_uuid()::text) as payment_id,
    total_amount as amount,
    'XCD' as currency,
    CASE 
        WHEN status = 'completed' THEN 'succeeded'
        WHEN status = 'failed' THEN 'failed'
        ELSE 'pending'
    END as status,
    'paypal' as payment_method -- Mark as from old PayPal system
FROM public.orders
WHERE payment_status = 'completed'
AND NOT EXISTS (
    SELECT 1 FROM public.payments 
    WHERE payments.order_id = orders.id
);
*/

-- Create view for easy payment reporting
CREATE OR REPLACE VIEW public.payment_summary AS
SELECT
    p.id,
    p.customer_id,
    p.order_id,
    p.amount,
    p.currency,
    p.status,
    p.payment_method,
    p.created_at,
    COALESCE(SUM(CASE WHEN r.status = 'succeeded' THEN r.amount ELSE 0 END), 0) as refunded_amount,
    p.amount - COALESCE(SUM(CASE WHEN r.status = 'succeeded' THEN r.amount ELSE 0 END), 0) as net_amount
FROM public.payments p
LEFT JOIN public.refunds r ON p.payment_id = r.payment_id
GROUP BY p.id, p.customer_id, p.order_id, p.amount, p.currency, p.status, p.payment_method, p.created_at;

-- Grant permissions
GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_methods TO authenticated;
GRANT SELECT ON public.payments TO authenticated;
GRANT SELECT ON public.refunds TO authenticated;
GRANT SELECT ON public.billing_ledger TO authenticated;
GRANT ALL ON public.payment_summary TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_methods TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.payments TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.refunds TO service_role;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.billing_ledger TO service_role;

-- Verify schema
SELECT 
    table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
AND table_name IN ('billing_methods', 'billing_ledger', 'payments', 'refunds')
ORDER BY table_name;
