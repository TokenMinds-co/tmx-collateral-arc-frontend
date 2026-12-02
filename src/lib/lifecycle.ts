// Single source of truth for the verified receivables financing lifecycle.

export const AR_STAGES = [
  "Submitted",
  "Buyer Not Verified",
  "Review Pending",
  "Under Review",
  "Details Requested",
  "Rejected",
  "Verified",
  "Buyer Confirmed",
  "Receivable Assigned",
  "Approved",
  "Payment Route Ready",
  "Notice Sent",
  "Buyer Acknowledged",
  "Buyer Dispute",
  "Settlement Setup",
  "Financing Sent",
  "Awaiting Repayment",
  "Payment Overdue",
  "Settlement Completed",
  "Settlement Failed",
  "Closed",
] as const;

export type ARStage = (typeof AR_STAGES)[number];

// Simplified pipeline:
// Submitted (Buyer Confirmation Required) → Review & Approve Financing
// → Payment Route Ready → Financing Sent → Settlement Completed → Closed
export const DISPLAY_STAGES: ARStage[] = [
  "Submitted",
  "Rejected",
  "Review Pending",
  "Payment Route Ready",
  "Financing Sent",
  "Settlement Completed",
  "Closed",
];

// Human-friendly column / chip label per display stage.
export function stageLabel(s: ARStage | string): string {
  if (s === "Submitted") return "Submitted · Buyer Confirmation Required";
  if (s === "Review Pending") return "Review & Approve Financing";
  if (s === "Approved") return "Review & Approve Financing";
  return s as string;
}

export const LEGACY_STAGE_MAP: Record<string, ARStage> = {
  "Escrow Created": "Payment Route Ready",
  "Escrow Shared With Buyer": "Payment Route Ready",
  "Buyer Funded Escrow": "Payment Route Ready",
  "Financing Sent To Merchant": "Financing Sent",
  "Awaiting Shipment Completion": "Financing Sent",
  "Escrow Released": "Settlement Completed",
};

export function normalizeStage(raw: string): ARStage {
  if ((AR_STAGES as readonly string[]).includes(raw)) return raw as ARStage;
  // Prisma enum keys use underscores (e.g. "Buyer_Confirmed") — try space form
  const withSpaces = raw.replace(/_/g, " ");
  if ((AR_STAGES as readonly string[]).includes(withSpaces)) return withSpaces as ARStage;
  return LEGACY_STAGE_MAP[raw] ?? LEGACY_STAGE_MAP[withSpaces] ?? "Submitted";
}

export function displayStageFor(stage: ARStage | string): ARStage {
  const s = normalizeStage(stage);
  if (s === "Buyer Not Verified") return "Submitted";
  if (
    s === "Under Review" ||
    s === "Verified" ||
    s === "Buyer Confirmed" ||
    s === "Receivable Assigned" ||
    s === "Details Requested" ||
    s === "Approved"
  )
    return "Review Pending";
  if (s === "Settlement Setup") return "Payment Route Ready";
  if (s === "Notice Sent" || s === "Buyer Acknowledged" || s === "Buyer Dispute")
    return "Payment Route Ready";
  if (s === "Awaiting Repayment" || s === "Payment Overdue") return "Financing Sent";
  if (s === "Settlement Failed") return "Financing Sent";
  return s;
}

export interface NextAction {
  label: string;
  hint: string;
  actionable: boolean;
}

export function nextActionFor(stage: ARStage | string): NextAction {
  const s = normalizeStage(stage as string);
  switch (s) {
    case "Submitted":
      return {
        label: "Start Buyer Verification",
        hint: "Run external verification on buyer, invoice, shipment and documents.",
        actionable: true,
      };
    case "Buyer Not Verified":
      return {
        label: "Buyer Not Verified",
        hint: "Buyer verification is incomplete. Request details or retry verification.",
        actionable: true,
      };
    case "Review Pending":
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned":
      return {
        label: "Review Receivable",
        hint: "Review invoice, verification and financing terms before deciding.",
        actionable: true,
      };
    case "Details Requested":
      return {
        label: "Awaiting Merchant Response",
        hint: "Merchant has been asked for additional details.",
        actionable: false,
      };
    case "Rejected":
      return { label: "Rejected", hint: "This receivable was declined.", actionable: false };
    case "Approved":
    case "Payment Route Ready":
    case "Settlement Setup":
      return {
        label: "Send Buyer Instructions",
        hint: "Send the notice of assignment and repayment instructions to the buyer.",
        actionable: true,
      };
    case "Notice Sent":
      return {
        label: "Await Buyer Acknowledgement",
        hint: "Waiting for the buyer to acknowledge or raise a dispute.",
        actionable: false,
      };
    case "Buyer Acknowledged":
      return {
        label: "Send Financing",
        hint: "Buyer acknowledged. Send financing to the merchant.",
        actionable: true,
      };
    case "Buyer Dispute":
      return {
        label: "Review Dispute",
        hint: "Resolve the buyer dispute before sending financing.",
        actionable: true,
      };
    case "Financing Sent":
    case "Awaiting Repayment":
      return {
        label: "Monitor Repayment",
        hint: "Financing sent. Monitoring buyer repayment.",
        actionable: false,
      };
    case "Payment Overdue":
      return { label: "Repayment Overdue", hint: "Buyer payment is past due.", actionable: true };
    case "Settlement Completed":
      return {
        label: "Review Settlement",
        hint: "Buyer repayment received. Review and close the case.",
        actionable: true,
      };
    case "Settlement Failed":
      return {
        label: "Settlement Failed",
        hint: "Settlement did not complete — review manually.",
        actionable: true,
      };
    case "Closed":
      return { label: "Case Closed", hint: "Receivable completed.", actionable: false };
    default:
      return { label: "Open", hint: "View details", actionable: false };
  }
}

export function merchantStageLabel(stage: ARStage | string): string {
  const s = normalizeStage(stage);
  switch (s) {
    case "Submitted":
      return "Receivable Created";
    case "Buyer Not Verified":
      return "Buyer Verification Incomplete";
    case "Review Pending":
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned":
      return "Under Financier Review";
    case "Details Requested":
      return "Additional Details Requested";
    case "Rejected":
      return "Rejected";
    case "Approved":
    case "Settlement Setup":
      return "Approved";
    case "Payment Route Ready":
      return "Payment Route Created";
    case "Notice Sent":
      return "Buyer Notified";
    case "Buyer Acknowledged":
      return "Buyer Acknowledged";
    case "Buyer Dispute":
      return "Buyer Dispute Raised";
    case "Financing Sent":
      return "Financing Received";
    case "Awaiting Repayment":
      return "Awaiting Buyer Repayment";
    case "Payment Overdue":
      return "Buyer Payment Overdue";
    case "Settlement Completed":
      return "Settlement Completed";
    case "Settlement Failed":
      return "Settlement Failed";
    case "Closed":
      return "Closed";
  }
}

export type PositionStage =
  | "Created"
  | "Verification"
  | "Review"
  | "Approved"
  | "Route Ready"
  | "Acknowledged"
  | "Dispute"
  | "Financing Active"
  | "Settled"
  | "Closed"
  | "Rejected";

export function positionStageFor(stage: ARStage | string): PositionStage {
  const s = normalizeStage(stage);
  switch (s) {
    case "Submitted":
      return "Created";
    case "Buyer Not Verified":
      return "Verification";
    case "Review Pending":
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned":
    case "Details Requested":
      return "Review";
    case "Rejected":
      return "Rejected";
    case "Approved":
    case "Settlement Setup":
      return "Approved";
    case "Payment Route Ready":
    case "Notice Sent":
      return "Route Ready";
    case "Buyer Acknowledged":
      return "Acknowledged";
    case "Buyer Dispute":
      return "Dispute";
    case "Financing Sent":
    case "Awaiting Repayment":
    case "Payment Overdue":
      return "Financing Active";
    case "Settlement Completed":
    case "Settlement Failed":
      return "Settled";
    case "Closed":
      return "Closed";
  }
}

export const STAGE_TONE: Record<ARStage, { bar: string; chip: string }> = {
  Submitted: { bar: "border-sky-200/60 bg-sky-50/40", chip: "text-sky-700" },
  "Buyer Not Verified": { bar: "border-rose-200/60 bg-rose-50/40", chip: "text-rose-700" },
  "Review Pending": { bar: "border-amber-200/60 bg-amber-50/50", chip: "text-amber-700" },
  "Under Review": { bar: "border-amber-200/60 bg-amber-50/50", chip: "text-amber-700" },
  "Details Requested": { bar: "border-amber-200/60 bg-amber-50/40", chip: "text-amber-700" },
  Rejected: { bar: "border-rose-200/60 bg-rose-50/40", chip: "text-rose-700" },
  Verified: { bar: "border-amber-200/60 bg-amber-50/40", chip: "text-amber-700" },
  "Buyer Confirmed": { bar: "border-amber-200/60 bg-amber-50/40", chip: "text-amber-700" },
  "Receivable Assigned": { bar: "border-amber-200/60 bg-amber-50/40", chip: "text-amber-700" },
  Approved: { bar: "border-cyan-200/60 bg-cyan-50/40", chip: "text-cyan-700" },
  "Payment Route Ready": { bar: "border-blue-200/60 bg-blue-50/40", chip: "text-blue-700" },
  "Notice Sent": { bar: "border-violet-200/60 bg-violet-50/40", chip: "text-violet-700" },
  "Buyer Acknowledged": { bar: "border-indigo-200/60 bg-indigo-50/40", chip: "text-indigo-700" },
  "Buyer Dispute": { bar: "border-rose-200/60 bg-rose-50/40", chip: "text-rose-700" },
  "Settlement Setup": { bar: "border-blue-200/60 bg-blue-50/40", chip: "text-blue-700" },
  "Financing Sent": { bar: "border-emerald-200/60 bg-emerald-50/40", chip: "text-emerald-700" },
  "Awaiting Repayment": { bar: "border-orange-200/60 bg-orange-50/40", chip: "text-orange-700" },
  "Payment Overdue": { bar: "border-rose-200/60 bg-rose-50/40", chip: "text-rose-700" },
  "Settlement Completed": { bar: "border-teal-200/60 bg-teal-50/40", chip: "text-teal-700" },
  "Settlement Failed": { bar: "border-rose-200/60 bg-rose-50/40", chip: "text-rose-700" },
  Closed: { bar: "border-slate-200/60 bg-slate-50/40", chip: "text-slate-700" },
};

const HEX = "0123456789abcdef";
export function fakeWalletAddress(): string {
  return "0x" + Array.from({ length: 40 }, () => HEX[Math.floor(Math.random() * 16)]).join("");
}
export function fakeTxHash(): string {
  return "0x" + Array.from({ length: 64 }, () => HEX[Math.floor(Math.random() * 16)]).join("");
}
export function fakeBlockNumber(): string {
  return String(52_000_000 + Math.floor(Math.random() * 1_000_000));
}
export function nextNumber(prefix: string): string {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

export function receivableFingerprint(parts: {
  arNumber: string;
  buyer: string;
  amount: number;
  dueDate: string;
  merchantId: string;
}): string {
  const raw = `${parts.arNumber}|${parts.buyer}|${parts.amount}|${parts.dueDate}|${parts.merchantId}`;
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = ((h << 5) - h + raw.charCodeAt(i)) | 0;
  const hex = (h >>> 0).toString(16).padStart(8, "0");
  return `rcv_${hex}${Math.abs(h).toString(36).slice(0, 6)}`;
}

export const DEMO_FINANCIER_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_MERCHANT_HELIOS_ID = "22222222-2222-2222-2222-222222222222";
export const DEMO_MERCHANT_NORTHWIND_ID = "33333333-3333-3333-3333-333333333333";
export const DEMO_INVESTOR_ID = "44444444-4444-4444-4444-444444444444";

export type SettlementMethod = "payment_routing" | "escrow";

// ---------- Pool pricing ----------
// The seller picks a pool when submitting an invoice. The fee has two parts:
//   investor yield = amount paid upfront x pool yearly rate x term days / 365
//   platform fee   = invoice amount x PLATFORM_FEE_PCT
// The backend is the source of truth (src/ar/fee-math.ts); this copy is only
// for showing the numbers before the invoice is saved. Keep the two in sync.

/** Share of the invoice the seller is paid upfront. */
export const ADVANCE_RATE = 0.8;
/** The financer's own fee, in % of the invoice amount. */
export const PLATFORM_FEE_PCT = 1;

const round2 = (n: number) => Math.round(n * 100) / 100;

export interface FeeQuote {
  investorYield: number;
  platformFee: number;
  totalFee: number;
  /** What the seller still receives when the buyer pays. */
  sellerRemainder: number;
}

export function quoteFee(input: {
  invoiceAmount: number;
  financingAmount: number;
  apyPct: number;
  termDays: number;
}): FeeQuote {
  const investorYield = round2(
    (input.financingAmount * (input.apyPct / 100) * input.termDays) / 365,
  );
  const platformFee = round2((input.invoiceAmount * PLATFORM_FEE_PCT) / 100);
  const totalFee = round2(investorYield + platformFee);
  return {
    investorYield,
    platformFee,
    totalFee,
    sellerRemainder: round2(input.invoiceAmount - input.financingAmount - totalFee),
  };
}

/** The amount paid upfront for an invoice. */
export function advanceFor(invoiceAmount: number): number {
  return round2(invoiceAmount * ADVANCE_RATE);
}
