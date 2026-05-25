// Single source of truth for the verified receivables financing lifecycle.
// The platform is no longer escrow-first: payment routing is the default
// settlement method, smart-contract escrow is optional.

export const AR_STAGES = [
  "Submitted",
  "Under Review",
  "Verified",
  "Buyer Confirmed",
  "Receivable Assigned",
  "Approved",
  "Settlement Setup",
  "Financing Sent",
  "Awaiting Repayment",
  "Settlement Completed",
  "Closed",
] as const;

export type ARStage = (typeof AR_STAGES)[number];

// Streamlined pipeline shown in UI — internal "Verified" and "Buyer Confirmed"
// stages are folded into the adjacent visible stages.
export const DISPLAY_STAGES: ARStage[] = [
  "Submitted",
  "Under Review",
  "Receivable Assigned",
  "Approved",
  "Settlement Setup",
  "Financing Sent",
  "Awaiting Repayment",
  "Settlement Completed",
  "Closed",
];

// Legacy stages kept for backwards-compat with existing seed/demo data.
export const LEGACY_STAGE_MAP: Record<string, ARStage> = {
  "Escrow Created": "Settlement Setup",
  "Escrow Shared With Buyer": "Settlement Setup",
  "Buyer Funded Escrow": "Settlement Setup",
  "Financing Sent To Merchant": "Financing Sent",
  "Awaiting Shipment Completion": "Awaiting Repayment",
  "Escrow Released": "Settlement Completed",
};

export function normalizeStage(raw: string): ARStage {
  if ((AR_STAGES as readonly string[]).includes(raw)) return raw as ARStage;
  return LEGACY_STAGE_MAP[raw] ?? "Submitted";
}

export function displayStageFor(stage: ARStage | string): ARStage {
  const s = normalizeStage(stage);
  if (s === "Verified") return "Under Review";
  if (s === "Buyer Confirmed") return "Receivable Assigned";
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
      return { label: "Review Receivable", hint: "Start verification", actionable: true };
    case "Under Review":
      return { label: "Run Verification", hint: "Match invoice to trade data", actionable: true };
    case "Verified":
      return { label: "Request Buyer Confirmation", hint: "Confirm invoice with buyer", actionable: true };
    case "Buyer Confirmed":
      return { label: "Record Receivable Assignment", hint: "Capture payment-rights clarity", actionable: true };
    case "Receivable Assigned":
      return { label: "Approve Financing", hint: "Greenlight capital deployment", actionable: true };
    case "Approved":
      return { label: "Choose Settlement Method", hint: "Payment routing or optional escrow", actionable: true };
    case "Settlement Setup":
      return { label: "Send Financing", hint: "Transfer capital to merchant", actionable: true };
    case "Financing Sent":
      return { label: "Mark Awaiting Repayment", hint: "Track buyer settlement", actionable: true };
    case "Awaiting Repayment":
      return { label: "Record Repayment", hint: "Confirm buyer payment received", actionable: true };
    case "Settlement Completed":
      return { label: "Distribute & Close", hint: "Allocate funds, archive lifecycle", actionable: true };
    case "Closed":
      return { label: "Completed", hint: "Lifecycle complete", actionable: false };
    default:
      return { label: "Open", hint: "View details", actionable: false };
  }
}


// Merchant-facing relabeling.
export function merchantStageLabel(stage: ARStage | string): string {
  const s = normalizeStage(stage);
  switch (s) {
    case "Submitted": return "Receivable Created";
    case "Under Review": return "Verification In Progress";
    case "Verified": return "Verified — Buyer Confirmation Pending";
    case "Buyer Confirmed": return "Receivable Assignment Pending";
    case "Receivable Assigned": return "Awaiting Financier Approval";
    case "Approved": return "Financing Approved";
    case "Settlement Setup": return "Settlement Setup";
    case "Financing Sent": return "Financing Received";
    case "Awaiting Repayment": return "Awaiting Buyer Repayment";
    case "Settlement Completed": return "Settlement Completed";
    case "Closed": return "Closed";
  }
}

// Financier-portfolio relabeling.
export type PositionStage =
  | "Created" | "Verification" | "Confirmed" | "Assigned" | "Approved"
  | "Settlement Pending" | "Financing Active" | "Awaiting Repayment"
  | "Settled" | "Closed";

export function positionStageFor(stage: ARStage | string): PositionStage {
  const s = normalizeStage(stage);
  switch (s) {
    case "Submitted": return "Created";
    case "Under Review": return "Verification";
    case "Verified": return "Verification";
    case "Buyer Confirmed": return "Confirmed";
    case "Receivable Assigned": return "Assigned";
    case "Approved": return "Approved";
    case "Settlement Setup": return "Settlement Pending";
    case "Financing Sent": return "Financing Active";
    case "Awaiting Repayment": return "Awaiting Repayment";
    case "Settlement Completed": return "Settled";
    case "Closed": return "Closed";
  }
}

// Visual tone tokens for kanban columns.
export const STAGE_TONE: Record<ARStage, { bar: string; chip: string }> = {
  "Submitted":            { bar: "border-sky-200/60 bg-sky-50/40",         chip: "text-sky-700" },
  "Under Review":         { bar: "border-amber-200/60 bg-amber-50/50",     chip: "text-amber-700" },
  "Verified":             { bar: "border-violet-200/60 bg-violet-50/40",   chip: "text-violet-700" },
  "Buyer Confirmed":      { bar: "border-fuchsia-200/60 bg-fuchsia-50/40", chip: "text-fuchsia-700" },
  "Receivable Assigned":  { bar: "border-indigo-200/60 bg-indigo-50/40",   chip: "text-indigo-700" },
  "Approved":             { bar: "border-cyan-200/60 bg-cyan-50/40",       chip: "text-cyan-700" },
  "Settlement Setup":     { bar: "border-blue-200/60 bg-blue-50/40",       chip: "text-blue-700" },
  "Financing Sent":       { bar: "border-emerald-200/60 bg-emerald-50/40", chip: "text-emerald-700" },
  "Awaiting Repayment":   { bar: "border-orange-200/60 bg-orange-50/40",   chip: "text-orange-700" },
  "Settlement Completed": { bar: "border-teal-200/60 bg-teal-50/40",       chip: "text-teal-700" },
  "Closed":               { bar: "border-slate-200/60 bg-slate-50/40",     chip: "text-slate-700" },
};

// Realistic-looking on-chain identifiers for the demo.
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

// Receivable fingerprint helper — combines key identifying fields.
export function receivableFingerprint(parts: {
  arNumber: string; buyer: string; amount: number; dueDate: string; merchantId: string;
}): string {
  const raw = `${parts.arNumber}|${parts.buyer}|${parts.amount}|${parts.dueDate}|${parts.merchantId}`;
  // Simple deterministic hash for display purposes only.
  let h = 0;
  for (let i = 0; i < raw.length; i++) h = ((h << 5) - h + raw.charCodeAt(i)) | 0;
  const hex = (h >>> 0).toString(16).padStart(8, "0");
  return `rcv_${hex}${Math.abs(h).toString(36).slice(0, 6)}`;
}

// Demo seeded IDs — match the seed migration.
export const DEMO_FINANCIER_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_MERCHANT_HELIOS_ID = "22222222-2222-2222-2222-222222222222";
export const DEMO_MERCHANT_NORTHWIND_ID = "33333333-3333-3333-3333-333333333333";

export type SettlementMethod = "payment_routing" | "escrow";
