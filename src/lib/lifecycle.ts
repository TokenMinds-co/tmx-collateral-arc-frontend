// Single source of truth for the AR financing lifecycle.
// 10 stages in correct trade-finance order: escrow created BEFORE financing,
// financing sent AFTER buyer funds escrow, release/close only after shipment.

export const AR_STAGES = [
  "Submitted",
  "Under Review",
  "Approved",
  "Escrow Created",
  "Escrow Shared With Buyer",
  "Buyer Funded Escrow",
  "Financing Sent To Merchant",
  "Awaiting Shipment Completion",
  "Escrow Released",
  "Closed",
] as const;

export type ARStage = (typeof AR_STAGES)[number];

// Stage → primary financier CTA. `actionable: false` = read-only wait state.
export interface NextAction {
  label: string;
  hint: string;
  actionable: boolean;
}

export function nextActionFor(stage: ARStage): NextAction {
  switch (stage) {
    case "Submitted":
      return { label: "Review AR", hint: "Start underwriting", actionable: true };
    case "Under Review":
      return { label: "Approve / Reject", hint: "Decide on financing", actionable: true };
    case "Approved":
      return { label: "Create Escrow", hint: "Deploy escrow contract", actionable: true };
    case "Escrow Created":
      return { label: "Share Escrow With Buyer", hint: "Send payment instructions", actionable: true };
    case "Escrow Shared With Buyer":
      return { label: "Await Buyer Funding", hint: "Waiting on buyer payment", actionable: false };
    case "Buyer Funded Escrow":
      return { label: "Send Financing", hint: "Transfer capital to merchant", actionable: true };
    case "Financing Sent To Merchant":
      return { label: "Await Shipment", hint: "Merchant fulfilling order", actionable: false };
    case "Awaiting Shipment Completion":
      return { label: "Release Escrow", hint: "Finalize settlement", actionable: true };
    case "Escrow Released":
      return { label: "Close Position", hint: "Archive lifecycle", actionable: true };
    case "Closed":
      return { label: "Completed", hint: "Lifecycle complete", actionable: false };
  }
}

// Merchant-facing relabeling (financier stage → merchant view).
export function merchantStageLabel(stage: ARStage): string {
  switch (stage) {
    case "Escrow Shared With Buyer": return "Buyer Funding Pending";
    case "Buyer Funded Escrow": return "Financing Incoming";
    case "Financing Sent To Merchant": return "Financing Received";
    case "Escrow Released": return "Settlement Completed";
    default: return stage;
  }
}

// Financier-portfolio relabeling (financier AR stage → position view).
export type PositionStage =
  | "Created" | "Escrow Pending" | "Buyer Funded" | "Financing Active"
  | "Awaiting Shipment Completion" | "Released" | "Closed";

export function positionStageFor(stage: ARStage): PositionStage {
  switch (stage) {
    case "Submitted":
    case "Under Review":
    case "Approved":
      return "Created";
    case "Escrow Created":
    case "Escrow Shared With Buyer":
      return "Escrow Pending";
    case "Buyer Funded Escrow":
      return "Buyer Funded";
    case "Financing Sent To Merchant":
      return "Financing Active";
    case "Awaiting Shipment Completion":
      return "Awaiting Shipment Completion";
    case "Escrow Released":
      return "Released";
    case "Closed":
      return "Closed";
  }
}

// Visual tone tokens for kanban columns.
export const STAGE_TONE: Record<ARStage, { bar: string; chip: string }> = {
  "Submitted":                   { bar: "border-sky-200/60 bg-sky-50/40",         chip: "text-sky-700" },
  "Under Review":                { bar: "border-amber-200/60 bg-amber-50/50",     chip: "text-amber-700" },
  "Approved":                    { bar: "border-violet-200/60 bg-violet-50/40",   chip: "text-violet-700" },
  "Escrow Created":              { bar: "border-fuchsia-200/60 bg-fuchsia-50/40", chip: "text-fuchsia-700" },
  "Escrow Shared With Buyer":    { bar: "border-indigo-200/60 bg-indigo-50/40",   chip: "text-indigo-700" },
  "Buyer Funded Escrow":         { bar: "border-cyan-200/60 bg-cyan-50/40",       chip: "text-cyan-700" },
  "Financing Sent To Merchant":  { bar: "border-emerald-200/60 bg-emerald-50/40", chip: "text-emerald-700" },
  "Awaiting Shipment Completion":{ bar: "border-orange-200/60 bg-orange-50/40",   chip: "text-orange-700" },
  "Escrow Released":             { bar: "border-teal-200/60 bg-teal-50/40",       chip: "text-teal-700" },
  "Closed":                      { bar: "border-slate-200/60 bg-slate-50/40",     chip: "text-slate-700" },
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

// Demo seeded IDs — match the seed migration.
export const DEMO_FINANCIER_ID = "11111111-1111-1111-1111-111111111111";
export const DEMO_MERCHANT_HELIOS_ID = "22222222-2222-2222-2222-222222222222";
export const DEMO_MERCHANT_NORTHWIND_ID = "33333333-3333-3333-3333-333333333333";
