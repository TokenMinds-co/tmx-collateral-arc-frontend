
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Details Requested';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Rejected';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Payment Route Ready';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Notice Sent';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Buyer Acknowledged';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Buyer Dispute';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Payment Overdue';
ALTER TYPE ar_stage ADD VALUE IF NOT EXISTS 'Settlement Failed';

ALTER TABLE public.settlement_config
  ADD COLUMN IF NOT EXISTS notice_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS buyer_acknowledged_at timestamptz,
  ADD COLUMN IF NOT EXISTS buyer_dispute_reason text,
  ADD COLUMN IF NOT EXISTS notice_of_assignment text,
  ADD COLUMN IF NOT EXISTS buyer_email text;
