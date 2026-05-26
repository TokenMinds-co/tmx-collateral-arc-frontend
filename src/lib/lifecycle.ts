// Single source of truth for the verified receivables financing lifecycle.
// Workflow: financier reviews → approves (auto-creates payment route) →
// sends notice to buyer → buyer acknowledges via buyer link → financing sent →
// repayment monitored → settlement distributed → closed.

export const AR_STAGES = [
  "Submitted",
  "Under Review",
  "Details Requested",
  "Rejected",
  // legacy verification/confirmation/assignment stages — folded into Under Review for display
  "Verified",
  "Buyer Confirmed",
  "Receivable Assigned",
  "Approved",
  "Payment Route Ready",
  "Notice Sent",
  "Buyer Acknowledged",
  "Buyer Dispute",
  // legacy settlement setup — folded into Payment Route Ready
  "Settlement Setup",
  "Financing Sent",
  "Awaiting Repayment",
  "Payment Overdue",
  "Settlement Completed",
  "Settlement Failed",
  "Closed",
] as const;

export type ARStage = (typeof AR_STAGES)[number];

// Stages shown in the linear progress stepper (exception branches not included).
export const DISPLAY_STAGES: ARStage[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Payment Route Ready",
  "Buyer Acknowledged",
  "Financing Sent",
  "Awaiting Repayment",
  "Settlement Completed",
  "Closed",
];

// Legacy stages from prior versions kept for backwards-compat with seed data.
export const LEGACY_STAGE_MAP: Record<string, ARStage> = {
  "Escrow Created": "Payment Route Ready",
  "Escrow Shared With Buyer": "Notice Sent",
  "Buyer Funded Escrow": "Buyer Acknowledged",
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
  if (s === "Verified" || s === "Buyer Confirmed" || s === "Receivable Assigned") return "Under Review";
  if (s === "Settlement Setup") return "Payment Route Ready";
  if (s === "Buyer Dispute") return "Payment Route Ready";
  if (s === "Notice Sent") return "Payment Route Ready";
  if (s === "Details Requested") return "Under Review";
  if (s === "Rejected") return "Under Review";
  if (s === "Payment Overdue") return "Awaiting Repayment";
  if (s === "Settlement Failed") return "Awaiting Repayment";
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
      return { label: "Start Review", hint: "Open this receivable for underwriting", actionable: true };
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned":
      return { label: "Review Receivable", hint: "Review invoice, verification, and financing terms before deciding.", actionable: true };
    case "Details Requested":
      return { label: "Awaiting Merchant Response", hint: "Merchant has been asked for additional details.", actionable: false };
    case "Rejected":
      return { label: "Rejected", hint: "This receivable was declined.", actionable: false };
    case "Approved":
    case "Settlement Setup":
    case "Payment Route Ready":
      return { label: "Send Buyer Instructions", hint: "Send the notice of assignment and repayment instructions to the buyer.", actionable: true };
    case "Notice Sent":
      return { label: "Await Buyer Acknowledgement", hint: "Waiting for the buyer to acknowledge or raise a dispute.", actionable: false };
    case "Buyer Acknowledged":
      return { label: "Send Financing", hint: "The buyer confirmed. Financing can now be sent to the merchant.", actionable: true };
    case "Buyer Dispute":
      return { label: "Review Dispute", hint: "Resolve the buyer dispute before sending financing.", actionable: true };
    case "Financing Sent":
    case "Awaiting Repayment":
      return { label: "Await Repayment", hint: "Capital sent. Monitoring buyer repayment.", actionable: false };
    case "Payment Overdue":
      return { label: "Repayment Overdue", hint: "Buyer payment is past due.", actionable: true };
    case "Settlement Completed":
      return { label: "Close Receivable", hint: "Repayment received and settlement complete.", actionable: true };
    case "Settlement Failed":
      return { label: "Settlement Failed", hint: "Settlement did not complete — review manually.", actionable: true };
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
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned": return "Under Financier Review";
    case "Details Requested": return "Additional Details Requested";
    case "Rejected": return "Rejected";
    case "Approved":
    case "Settlement Setup": return "Approved";
    case "Payment Route Ready": return "Payment Route Created";
    case "Notice Sent": return "Buyer Notified";
    case "Buyer Acknowledged": return "Buyer Acknowledged";
    case "Buyer Dispute": return "Buyer Dispute Raised";
    case "Financing Sent": return "Financing Received";
    case "Awaiting Repayment": return "Awaiting Buyer Repayment";
    case "Payment Overdue": return "Buyer Payment Overdue";
    case "Settlement Completed": return "Settlement Completed";
    case "Settlement Failed": return "Settlement Failed";
    case "Closed": return "Closed";
  }
}

export type PositionStage =
  | "Created" | "Review" | "Approved" | "Route Ready" | "Notice Sent"
  | "Acknowledged" | "Dispute" | "Financing Active" | "Awaiting Repayment"
  | "Settled" | "Closed" | "Rejected";

export function positionStageFor(stage: ARStage | string): PositionStage {
  const s = normalizeStage(stage);
  switch (s) {
    case "Submitted": return "Created";
    case "Under Review":
    case "Verified":
    case "Buyer Confirmed":
    case "Receivable Assigned":
    case "Details Requested": return "Review";
    case "Rejected": return "Rejected";
    case "Approved":
    case "Settlement Setup": return "Approved";
    case "Payment Route Ready": return "Route Ready";
    case "Notice Sent": return "Notice Sent";
    case "Buyer Acknowledged": return "Acknowledged";
    case "Buyer Dispute": return "Dispute";
    case "Financing Sent": return "Financing Active";
    case "Awaiting Repayment":
    case "Payment Overdue": return "Awaiting Repayment";
    case "Settlement Completed":
    case "Settlement Failed": return "Settled";
    case "Closed": return "Closed";
  }
}

// Visual tone tokens for kanban columns / chips.
export const STAGE_TONE: Record<ARStage, { bar: string; chip: string }> = {
  "Submitted":            { bar: "border-sky-200/60 bg-sky-50/40",         chip: "text-sky-700" },
  "Under Review":         { bar: "border-amber-200/60 bg-amber-50/50",     chip: "text-amber-700" },
  "Details Requested":    { bar: "border-amber-200/60 bg-amber-50/40",     chip: "text-amber-700" },
  "Rejected":             { bar: "border-rose-200/60 bg-rose-50/40",       chip: "text-rose-700" },
  "Verified":             { bar: "border-amber-200/60 bg-amber-50/40",     chip: "text-amber-700" },
  "Buyer Confirmed":      { bar: "border-amber-200/60 bg-amber-50/40",     chip: "text-amber-700" },
  "Receivable Assigned":  { bar: "border-amber-200/60 bg-amber-50/40",     chip: "text-amber-700" },
  "Approved":             { bar: "border-cyan-200/60 bg-cyan-50/40",       chip: "text-cyan-700" },
  "Payment Route Ready":  { bar: "border-blue-200/60 bg-blue-50/40",       chip: "text-blue-700" },
  "Notice Sent":          { bar: "border-violet-200/60 bg-violet-50/40",   chip: "text-violet-700" },
  "Buyer Acknowledged":   { bar: "border-indigo-200/60 bg-indigo-50/40",   chip: "text-indigo-700" },
  "Buyer Dispute":        { bar: "border-rose-200/60 bg-rose-50/40",       chip: "text-rose-700" },
  "Settlement Setup":     { bar: "border-blue-200/60 bg-blue-50/40",       chip: "text-blue-700" },
  "Financing Sent":       { bar: "border-emerald-200/60 bg-emerald-50/40", chip: "text-emerald-700" },
  "Awaiting Repayment":   { bar: "border-orange-200/60 bg-orange-50/40",   chip: "text-orange-700" },
  "Payment Overdue":      { bar: "border-rose-200/60 bg-rose-50/40",       chip: "text-rose-700" },
  "Settlement Completed": { bar: "border-teal-200/60 bg-teal-50/40",       chip: "text-teal-700" },
  "Settlement Failed":    { bar: "border-rose-200/60 bg-rose-50/40",       chip: "text-rose-700" },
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

export function receivableFingerprint(parts: {
  arNumber: string; buyer: string; amount: number; dueDate: string; merchantId: string;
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

export type SettlementMethod = "payment_routing" | "escrow";
