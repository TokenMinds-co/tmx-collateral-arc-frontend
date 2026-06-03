
-- Lifecycle stage enum
CREATE TYPE public.ar_stage AS ENUM (
  'Submitted',
  'Under Review',
  'Approved',
  'Escrow Created',
  'Escrow Shared With Buyer',
  'Buyer Funded Escrow',
  'Financing Sent To Merchant',
  'Awaiting Shipment Completion',
  'Escrow Released',
  'Closed'
);

-- Users (mock - role-based)
CREATE TABLE public.app_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  role TEXT NOT NULL CHECK (role IN ('merchant','financier')),
  company_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  wallet_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Wallets
CREATE TABLE public.wallets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  stablecoin TEXT NOT NULL DEFAULT 'USDC',
  network TEXT NOT NULL DEFAULT 'Arc Testnet',
  balance NUMERIC(20,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Accounts Receivable
CREATE TABLE public.accounts_receivable (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ar_number TEXT NOT NULL UNIQUE,
  merchant_id UUID NOT NULL REFERENCES public.app_users(id) ON DELETE CASCADE,
  buyer_name TEXT NOT NULL,
  buyer_wallet TEXT,
  invoice_amount NUMERIC(20,2) NOT NULL,
  financing_amount NUMERIC(20,2) NOT NULL,
  current_stage public.ar_stage NOT NULL DEFAULT 'Submitted',
  due_date DATE NOT NULL,
  risk_score INTEGER NOT NULL DEFAULT 70,
  apr NUMERIC(5,2) NOT NULL DEFAULT 9.5,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Escrows
CREATE TABLE public.escrows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  escrow_number TEXT NOT NULL UNIQUE,
  ar_id UUID NOT NULL REFERENCES public.accounts_receivable(id) ON DELETE CASCADE,
  wallet_address TEXT NOT NULL,
  stablecoin TEXT NOT NULL DEFAULT 'USDC',
  network TEXT NOT NULL DEFAULT 'Arc Testnet',
  escrow_status TEXT NOT NULL DEFAULT 'Created',
  buyer_funded_amount NUMERIC(20,2) NOT NULL DEFAULT 0,
  financed_amount NUMERIC(20,2) NOT NULL DEFAULT 0,
  maturity_date DATE,
  shared_with_buyer_at TIMESTAMPTZ,
  buyer_funded_at TIMESTAMPTZ,
  released_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Financing positions
CREATE TABLE public.financing_positions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  position_number TEXT NOT NULL UNIQUE,
  ar_id UUID NOT NULL REFERENCES public.accounts_receivable(id) ON DELETE CASCADE,
  financier_id UUID NOT NULL REFERENCES public.app_users(id),
  principal_amount NUMERIC(20,2) NOT NULL,
  apr NUMERIC(5,2) NOT NULL,
  financing_status TEXT NOT NULL DEFAULT 'Active',
  sent_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

-- Transactions
CREATE TABLE public.transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tx_number TEXT NOT NULL UNIQUE,
  tx_hash TEXT NOT NULL,
  ar_id UUID REFERENCES public.accounts_receivable(id) ON DELETE SET NULL,
  escrow_id UUID REFERENCES public.escrows(id) ON DELETE SET NULL,
  tx_type TEXT NOT NULL,
  amount NUMERIC(20,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'Confirmed',
  block_number TEXT,
  network TEXT,
  from_address TEXT,
  to_address TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Stage events (audit)
CREATE TABLE public.stage_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ar_id UUID NOT NULL REFERENCES public.accounts_receivable(id) ON DELETE CASCADE,
  from_stage public.ar_stage,
  to_stage public.ar_stage NOT NULL,
  actor_role TEXT,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- updated_at trigger for AR
CREATE OR REPLACE FUNCTION public.touch_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

CREATE TRIGGER ar_touch_updated_at BEFORE UPDATE ON public.accounts_receivable
FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();

-- Enable RLS with permissive (demo-grade) policies — mock auth in this prototype
ALTER TABLE public.app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.accounts_receivable ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.escrows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.financing_positions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stage_events ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY[
    'app_users','wallets','accounts_receivable','escrows',
    'financing_positions','transactions','stage_events'
  ]) LOOP
    EXECUTE format('CREATE POLICY "demo_all_select" ON public.%I FOR SELECT USING (true);', t);
    EXECUTE format('CREATE POLICY "demo_all_insert" ON public.%I FOR INSERT WITH CHECK (true);', t);
    EXECUTE format('CREATE POLICY "demo_all_update" ON public.%I FOR UPDATE USING (true) WITH CHECK (true);', t);
    EXECUTE format('CREATE POLICY "demo_all_delete" ON public.%I FOR DELETE USING (true);', t);
  END LOOP;
END $$;

CREATE INDEX idx_ar_stage ON public.accounts_receivable(current_stage);
CREATE INDEX idx_ar_merchant ON public.accounts_receivable(merchant_id);
CREATE INDEX idx_escrow_ar ON public.escrows(ar_id);
CREATE INDEX idx_tx_ar ON public.transactions(ar_id);
CREATE INDEX idx_events_ar ON public.stage_events(ar_id);
