
-- Extend ar_stage enum with new lifecycle values (idempotent)
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Verified';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Buyer Confirmed';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Receivable Assigned';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Settlement Setup';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Financing Sent';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Awaiting Repayment';
ALTER TYPE public.ar_stage ADD VALUE IF NOT EXISTS 'Settlement Completed';

-- Settlement method enum
DO $$ BEGIN
  CREATE TYPE public.settlement_method AS ENUM ('payment_routing', 'escrow');
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- settlement_config
CREATE TABLE IF NOT EXISTS public.settlement_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ar_id uuid NOT NULL,
  settlement_method public.settlement_method NOT NULL,
  settlement_wallet text,
  repayment_account text,
  buyer_payment_instruction text,
  assignment_status text NOT NULL DEFAULT 'Pending',
  repayment_status text NOT NULL DEFAULT 'Pending',
  settlement_status text NOT NULL DEFAULT 'Setup',
  due_date date,
  routing_rules text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.settlement_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo_all_select" ON public.settlement_config FOR SELECT USING (true);
CREATE POLICY "demo_all_insert" ON public.settlement_config FOR INSERT WITH CHECK (true);
CREATE POLICY "demo_all_update" ON public.settlement_config FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_delete" ON public.settlement_config FOR DELETE USING (true);
CREATE TRIGGER settlement_config_touch BEFORE UPDATE ON public.settlement_config
  FOR EACH ROW EXECUTE FUNCTION public.touch_updated_at();
CREATE INDEX IF NOT EXISTS idx_settlement_config_ar ON public.settlement_config(ar_id);

-- buyer_confirmations
CREATE TABLE IF NOT EXISTS public.buyer_confirmations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ar_id uuid NOT NULL,
  buyer_name text NOT NULL,
  confirmation_status text NOT NULL DEFAULT 'Pending',
  confirmed_amount numeric,
  confirmed_due_date date,
  dispute_status text NOT NULL DEFAULT 'None',
  repayment_acknowledged boolean NOT NULL DEFAULT false,
  confirmed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.buyer_confirmations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo_all_select" ON public.buyer_confirmations FOR SELECT USING (true);
CREATE POLICY "demo_all_insert" ON public.buyer_confirmations FOR INSERT WITH CHECK (true);
CREATE POLICY "demo_all_update" ON public.buyer_confirmations FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_delete" ON public.buyer_confirmations FOR DELETE USING (true);
CREATE INDEX IF NOT EXISTS idx_buyer_confirmations_ar ON public.buyer_confirmations(ar_id);

-- receivable_assignments
CREATE TABLE IF NOT EXISTS public.receivable_assignments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ar_id uuid NOT NULL,
  assignment_type text NOT NULL DEFAULT 'Assignment',
  assignment_status text NOT NULL DEFAULT 'Pending',
  notice_sent boolean NOT NULL DEFAULT false,
  buyer_acknowledged boolean NOT NULL DEFAULT false,
  repayment_rights_status text NOT NULL DEFAULT 'Pending',
  assigned_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.receivable_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY "demo_all_select" ON public.receivable_assignments FOR SELECT USING (true);
CREATE POLICY "demo_all_insert" ON public.receivable_assignments FOR INSERT WITH CHECK (true);
CREATE POLICY "demo_all_update" ON public.receivable_assignments FOR UPDATE USING (true) WITH CHECK (true);
CREATE POLICY "demo_all_delete" ON public.receivable_assignments FOR DELETE USING (true);
CREATE INDEX IF NOT EXISTS idx_receivable_assignments_ar ON public.receivable_assignments(ar_id);
