export const merchantReceivables = [
  { id: "INV-10021", buyer: "Global Imports Ltd", amount: 75000, status: "Funded", due: "Jun 10, 2026" },
  { id: "INV-10022", buyer: "Nova Retail LLC", amount: 45000, status: "Under Review", due: "Jun 14, 2026" },
  { id: "INV-10023", buyer: "Apex Distribution", amount: 92000, status: "Submitted", due: "Jun 20, 2026" },
  { id: "INV-10024", buyer: "Helix Trading Co", amount: 58000, status: "Approved", due: "Jul 02, 2026" },
  { id: "INV-10025", buyer: "Vertex Wholesale", amount: 110000, status: "Funded", due: "Jul 18, 2026" },
  { id: "INV-10026", buyer: "Orion Supply Group", amount: 40000, status: "Repaid", due: "May 22, 2026" },
];

export const merchantContracts = [
  { id: "CTR-2210", type: "Pledge Agreement", invoice: "INV-10021", status: "active", signed: "May 28, 2026" },
  { id: "CTR-2211", type: "Financing Agreement", invoice: "INV-10021", status: "active", signed: "May 29, 2026" },
  { id: "CTR-2212", type: "Pledge Agreement", invoice: "INV-10024", status: "signed", signed: "Jun 02, 2026" },
  { id: "CTR-2213", type: "Pledge Agreement", invoice: "INV-10026", status: "completed", signed: "Apr 18, 2026" },
];

export const merchantRepayments = [
  { id: "FIN-771", principal: 75000, interest: 1820, total: 76820, due: "Jun 10, 2026", status: "Due" },
  { id: "FIN-772", principal: 92000, interest: 2480, total: 94480, due: "Jul 22, 2026", status: "Upcoming" },
  { id: "FIN-770", principal: 40000, interest: 950, total: 40950, due: "May 22, 2026", status: "Completed" },
  { id: "FIN-769", principal: 32000, interest: 760, total: 32760, due: "May 04, 2026", status: "Overdue" },
];

export const merchantPositions = [
  { id: "POS-771", collateral: "AR-9921", invoice: "INV-10021", financed: 67500, outstanding: 67500, interest: 1820, due: "Jun 10, 2026", status: "Active" },
  { id: "POS-772", collateral: "AR-9924", invoice: "INV-10024", financed: 80000, outstanding: 80000, interest: 2480, due: "Jul 22, 2026", status: "Active" },
  { id: "POS-770", collateral: "AR-9926", invoice: "INV-10026", financed: 40000, outstanding: 0, interest: 950, due: "May 22, 2026", status: "Closed" },
  { id: "POS-769", collateral: "AR-9925", invoice: "INV-10025", financed: 99000, outstanding: 99000, interest: 2760, due: "Jul 18, 2026", status: "Active" },
];

export const merchantEscrowAccounts = [
  { id: "ESC-3301", wallet: "0x9aF2c47bD81a0fE3c0bdA92e4c4fE0c93a3c12bD", network: "Arc Testnet · USDC", buyer: "Global Imports Ltd", invoice: "INV-10021", funding: "Funded", payment: "Awaiting Payment", release: "Pending" },
  { id: "ESC-3305", wallet: "0x1Bc8e07Fd1eA1aE7C2C97e6e89cDa8be1A8F7711", network: "Base · USDC", buyer: "Vertex Wholesale", invoice: "INV-10025", funding: "Funded", payment: "Awaiting Payment", release: "—" },
  { id: "ESC-3302", wallet: "0x7e22fC0d54B12c7e3a3aF03b8C3B1c6f6F2a4a5C", network: "Arc Testnet · USDC", buyer: "Helix Trading Co", invoice: "INV-10024", funding: "Funded", payment: "Payment Received", release: "Released" },
  { id: "ESC-3306", wallet: "0x4d31ab8e9C84cC11ce0b1A4d5C1eA7E2C9d0E812", network: "Ethereum · USDT", buyer: "Apex Distribution", invoice: "INV-10023", funding: "Smart Contract Created", payment: "—", release: "—" },
];

export const financerPipeline = [
  { merchant: "Atlas Trading", invoice: "INV-10021", amount: 75000, status: "Submitted" },
  { merchant: "Helios Logistics", invoice: "INV-10044", amount: 128000, status: "Verifying" },
  { merchant: "Nimbus Goods", invoice: "INV-10047", amount: 56000, status: "Under Review" },
  { merchant: "Stratos Retail", invoice: "INV-10048", amount: 89000, status: "Approved" },
  { merchant: "Marlin Exports", invoice: "INV-10052", amount: 210000, status: "Funded" },
];

export const financerMerchants = [
  { name: "Atlas Trading", kyc: "Verified", activeAR: 12, exposure: 1820000, risk: "Low" },
  { name: "Helios Logistics", kyc: "Verified", activeAR: 8, exposure: 940000, risk: "Medium" },
  { name: "Nimbus Goods", kyc: "Pending", activeAR: 3, exposure: 240000, risk: "Medium" },
  { name: "Stratos Retail", kyc: "Verified", activeAR: 15, exposure: 2410000, risk: "Low" },
  { name: "Marlin Exports", kyc: "Verified", activeAR: 6, exposure: 1100000, risk: "High" },
  { name: "Pinnacle Industries", kyc: "Verified", activeAR: 4, exposure: 380000, risk: "Low" },
];

export const buyerProfiles = [
  { name: "Global Imports Ltd", country: "Singapore", credit: "A-", invoices: 4, exposure: 420000, history: "Good" },
  { name: "Nova Retail LLC", country: "United States", credit: "BBB+", invoices: 6, exposure: 380000, history: "Good" },
  { name: "Apex Distribution", country: "Germany", credit: "A", invoices: 3, exposure: 290000, history: "Excellent" },
  { name: "Helix Trading Co", country: "United Arab Emirates", credit: "BBB", invoices: 5, exposure: 510000, history: "Average" },
  { name: "Vertex Wholesale", country: "Netherlands", credit: "A+", invoices: 8, exposure: 880000, history: "Excellent" },
  { name: "Orion Supply Group", country: "United Kingdom", credit: "BBB-", invoices: 2, exposure: 140000, history: "Good" },
];

export const arVerifications = [
  { id: "AR-9921", merchant: "Atlas Trading", score: 94, status: "Verified" },
  { id: "AR-9922", merchant: "Helios Logistics", score: 78, status: "Pending" },
  { id: "AR-9923", merchant: "Nimbus Goods", score: 62, status: "Flagged" },
  { id: "AR-9924", merchant: "Stratos Retail", score: 88, status: "Verified" },
  { id: "AR-9925", merchant: "Marlin Exports", score: 71, status: "Pending" },
  { id: "AR-9926", merchant: "Pinnacle Industries", score: 83, status: "Pending" },
  { id: "AR-9927", merchant: "Atlas Trading", score: 69, status: "Flagged" },
  { id: "AR-9928", merchant: "Helios Logistics", score: 86, status: "Pending" },
];

export const financingDecisions = [
  { ar: "AR-9921", requested: 75000, approved: 70000, rate: "8.5%", tenor: "60d", status: "Approved" },
  { ar: "AR-9922", requested: 128000, approved: 0, rate: "—", tenor: "—", status: "Pending" },
  { ar: "AR-9923", requested: 56000, approved: 0, rate: "—", tenor: "—", status: "Pending" },
  { ar: "AR-9924", requested: 89000, approved: 80000, rate: "9.0%", tenor: "75d", status: "Partial" },
  { ar: "AR-9925", requested: 210000, approved: 0, rate: "—", tenor: "—", status: "Rejected" },
];

export type EscrowStatus =
  | "Draft"
  | "Smart Contract Created"
  | "Waiting for Funding"
  | "Funded"
  | "Awaiting Payment"
  | "Payment Received"
  | "Released"
  | "Closed";

export interface EscrowRecord {
  id: string;
  merchant: string;
  buyer: string;
  invoice: string;
  amount: number;
  asset: string;
  network: string;
  wallet: string;
  contract: string;
  multisig: string;
  status: EscrowStatus;
  created: string;
  maturity: string;
  interestRate: string;
  ytdContribution: number;
}

export const escrows: EscrowRecord[] = [
  { id: "ESC-3301", merchant: "Atlas Trading", buyer: "Global Imports Ltd", invoice: "INV-10021", amount: 75000, asset: "USDC", network: "Arc Testnet", wallet: "0x9aF2c47bD81a0fE3c0bdA92e4c4fE0c93a3c12bD", contract: "0x9aF2c47bD…c12bD", multisig: "3-of-5", status: "Funded", created: "May 28, 2026", maturity: "Jun 18, 2026", interestRate: "8.7%", ytdContribution: 75000 },
  { id: "ESC-3302", merchant: "Stratos Retail", buyer: "Helix Trading Co", invoice: "INV-10048", amount: 80000, asset: "USDC", network: "Arc Testnet", wallet: "0x7e22fC0d54B12c7e3a3aF03b8C3B1c6f6F2a4a5C", contract: "0x7e22fC0d5…4a5C", multisig: "3-of-5", status: "Awaiting Payment", created: "May 22, 2026", maturity: "Jul 06, 2026", interestRate: "9.0%", ytdContribution: 80000 },
  { id: "ESC-3303", merchant: "Marlin Exports", buyer: "Nova Retail LLC", invoice: "INV-10052", amount: 210000, asset: "USDC", network: "Arc Testnet", wallet: "0x3c91eAa8127DF9e0d7c3a45b09F1a8C2B5D4e6F8", contract: "0x3c91eAa81…e6F8", multisig: "3-of-5", status: "Released", created: "Apr 14, 2026", maturity: "Jul 13, 2026", interestRate: "8.2%", ytdContribution: 210000 },
  { id: "ESC-3304", merchant: "Pinnacle Industries", buyer: "Orion Supply Group", invoice: "INV-10055", amount: 38000, asset: "USDC", network: "Base", wallet: "0xa12f9C8d34Eb56F7891A2bC3D4e5F60718293a4B", contract: "0xa12f9C8d3…3a4B", multisig: "3-of-5", status: "Payment Received", created: "May 05, 2026", maturity: "Jun 19, 2026", interestRate: "9.5%", ytdContribution: 38000 },
  { id: "ESC-3305", merchant: "Atlas Trading", buyer: "Vertex Wholesale", invoice: "INV-10025", amount: 99000, asset: "USDC", network: "Base", wallet: "0x1Bc8e07Fd1eA1aE7C2C97e6e89cDa8be1A8F7711", contract: "0x1Bc8e07Fd…7711", multisig: "3-of-5", status: "Funded", created: "Jun 02, 2026", maturity: "Aug 16, 2026", interestRate: "8.5%", ytdContribution: 0 },
  { id: "ESC-3306", merchant: "Helios Logistics", buyer: "Apex Distribution", invoice: "INV-10023", amount: 92000, asset: "USDT", network: "Ethereum", wallet: "0x4d31ab8e9C84cC11ce0b1A4d5C1eA7E2C9d0E812", contract: "0x4d31ab8e9…E812", multisig: "3-of-5", status: "Smart Contract Created", created: "Jun 04, 2026", maturity: "Aug 02, 2026", interestRate: "9.2%", ytdContribution: 0 },
  { id: "ESC-3307", merchant: "Nimbus Goods", buyer: "Global Imports Ltd", invoice: "INV-10047", amount: 56000, asset: "USDC", network: "Arc Testnet", wallet: "0x66dEa90Bc5e23A8F9b76aC4E1d2f3B89cF7a01Bd", contract: "0x66dEa90Bc…01Bd", multisig: "3-of-5", status: "Draft", created: "Jun 06, 2026", maturity: "—", interestRate: "—", ytdContribution: 0 },
  { id: "ESC-3300", merchant: "Atlas Trading", buyer: "Orion Supply Group", invoice: "INV-10026", amount: 40000, asset: "USDC", network: "Arc Testnet", wallet: "0xBee2D31C9f88a35aC712F9eB4C6cf8D1B2eA0021", contract: "0xBee2D31C9…0021", multisig: "3-of-5", status: "Closed", created: "Mar 02, 2026", maturity: "May 22, 2026", interestRate: "8.9%", ytdContribution: 40000 },
];

export const settlements = [
  { id: "STL-8801", merchant: "Atlas Trading", amount: 70000, asset: "USDC", network: "Arc Testnet", tx: "0x9af2…c12b", status: "Confirmed" },
  { id: "STL-8802", merchant: "Stratos Retail", amount: 80000, asset: "USDT", network: "Ethereum", tx: "0x71be…8a0f", status: "Processing" },
  { id: "STL-8803", merchant: "Helios Logistics", amount: 32000, asset: "USDC", network: "Base", tx: "0x52ad…7c91", status: "Pending" },
  { id: "STL-8804", merchant: "Marlin Exports", amount: 210000, asset: "USD", network: "Wire", tx: "—", status: "Confirmed" },
  { id: "STL-8805", merchant: "Nimbus Goods", amount: 18000, asset: "USDC", network: "Arc Testnet", tx: "—", status: "Failed" },
];

export const riskAlerts = [
  { alert: "Repayment overdue 12 days", merchant: "Pinnacle Industries", severity: "High" },
  { alert: "Shipment delay — customs hold", merchant: "Marlin Exports", severity: "Medium" },
  { alert: "Buyer credit downgrade (BBB→BB+)", merchant: "Helios Logistics", severity: "Medium" },
  { alert: "Concentration: 32% exposure to Stratos Retail", merchant: "Stratos Retail", severity: "Low" },
];

// ============================================================
// AR PIPELINE — unified lifecycle (AR + Financing + Escrow + Position)
// ============================================================

export type PipelineStage =
  | "Submitted"
  | "Under Review"
  | "Approved"
  | "Escrow Locked"
  | "Awaiting Funding"
  | "Funded"
  | "Awaiting Buyer Payment"
  | "Released"
  | "Closed";

export const pipelineStages: PipelineStage[] = [
  "Submitted",
  "Under Review",
  "Approved",
  "Escrow Locked",
  "Awaiting Funding",
  "Funded",
  "Awaiting Buyer Payment",
  "Released",
  "Closed",
];

export interface PipelineItem {
  arId: string;
  merchant: string;
  buyer: string;
  invoiceAmount: number;
  advanceAmount: number;
  collateralValue: number;
  riskScore: number;
  apr: string;
  dueDate: string;
  stage: PipelineStage;
  submittedOn: string;
  // escrow (only set once escrow created)
  escrowId?: string;
  escrowAddress?: string;
  network?: string;
  asset?: string;
  maturity?: string;
}

export const pipelineItems: PipelineItem[] = [
  { arId: "AR-9930", merchant: "Helios Logistics", buyer: "Apex Distribution", invoiceAmount: 128000, advanceAmount: 115200, collateralValue: 128000, riskScore: 86, apr: "9.2%", dueDate: "Jul 28, 2026", stage: "Submitted", submittedOn: "Jun 09, 2026" },
  { arId: "AR-9931", merchant: "Nimbus Goods", buyer: "Global Imports Ltd", invoiceAmount: 56000, advanceAmount: 50400, collateralValue: 56000, riskScore: 62, apr: "10.4%", dueDate: "Aug 02, 2026", stage: "Submitted", submittedOn: "Jun 08, 2026" },
  { arId: "AR-9929", merchant: "Atlas Trading", buyer: "Global Imports Ltd", invoiceAmount: 75000, advanceAmount: 67500, collateralValue: 75000, riskScore: 94, apr: "8.5%", dueDate: "Jul 18, 2026", stage: "Under Review", submittedOn: "Jun 07, 2026" },
  { arId: "AR-9927", merchant: "Marlin Exports", buyer: "Nova Retail LLC", invoiceAmount: 210000, advanceAmount: 178500, collateralValue: 210000, riskScore: 71, apr: "8.2%", dueDate: "Aug 12, 2026", stage: "Under Review", submittedOn: "Jun 05, 2026" },
  { arId: "AR-9926", merchant: "Pinnacle Industries", buyer: "Helix Trading Co", invoiceAmount: 64000, advanceAmount: 54400, collateralValue: 64000, riskScore: 83, apr: "10.1%", dueDate: "Jul 22, 2026", stage: "Approved", submittedOn: "Jun 02, 2026" },
  { arId: "AR-9925", merchant: "Stratos Retail", buyer: "Vertex Wholesale", invoiceAmount: 89000, advanceAmount: 80100, collateralValue: 89000, riskScore: 88, apr: "9.0%", dueDate: "Jul 02, 2026", stage: "Escrow Locked", submittedOn: "May 28, 2026", escrowId: "ESC-3305", escrowAddress: "0x1Bc8e07Fd1eA1aE7C2C97e6e89cDa8be1A8F7711", network: "Base", asset: "USDC", maturity: "Aug 16, 2026" },
  { arId: "AR-9924", merchant: "Helios Logistics", buyer: "Apex Distribution", invoiceAmount: 92000, advanceAmount: 82800, collateralValue: 92000, riskScore: 78, apr: "9.2%", dueDate: "Jul 30, 2026", stage: "Awaiting Funding", submittedOn: "May 26, 2026", escrowId: "ESC-3306", escrowAddress: "0x4d31ab8e9C84cC11ce0b1A4d5C1eA7E2C9d0E812", network: "Ethereum", asset: "USDT", maturity: "Aug 02, 2026" },
  { arId: "AR-9923", merchant: "Atlas Trading", buyer: "Global Imports Ltd", invoiceAmount: 75000, advanceAmount: 67500, collateralValue: 75000, riskScore: 92, apr: "8.7%", dueDate: "Jun 18, 2026", stage: "Funded", submittedOn: "May 20, 2026", escrowId: "ESC-3301", escrowAddress: "0x9aF2c47bD81a0fE3c0bdA92e4c4fE0c93a3c12bD", network: "Arc Testnet", asset: "USDC", maturity: "Jun 18, 2026" },
  { arId: "AR-9922", merchant: "Stratos Retail", buyer: "Helix Trading Co", invoiceAmount: 80000, advanceAmount: 72000, collateralValue: 80000, riskScore: 86, apr: "9.0%", dueDate: "Jul 06, 2026", stage: "Awaiting Buyer Payment", submittedOn: "May 15, 2026", escrowId: "ESC-3302", escrowAddress: "0x7e22fC0d54B12c7e3a3aF03b8C3B1c6f6F2a4a5C", network: "Arc Testnet", asset: "USDC", maturity: "Jul 06, 2026" },
  { arId: "AR-9920", merchant: "Pinnacle Industries", buyer: "Orion Supply Group", invoiceAmount: 38000, advanceAmount: 34200, collateralValue: 38000, riskScore: 79, apr: "9.5%", dueDate: "Jun 19, 2026", stage: "Released", submittedOn: "May 02, 2026", escrowId: "ESC-3304", escrowAddress: "0xa12f9C8d34Eb56F7891A2bC3D4e5F60718293a4B", network: "Base", asset: "USDC", maturity: "Jun 19, 2026" },
  { arId: "AR-9919", merchant: "Marlin Exports", buyer: "Nova Retail LLC", invoiceAmount: 210000, advanceAmount: 178500, collateralValue: 210000, riskScore: 91, apr: "8.2%", dueDate: "Jul 13, 2026", stage: "Closed", submittedOn: "Apr 10, 2026", escrowId: "ESC-3303", escrowAddress: "0x3c91eAa8127DF9e0d7c3a45b09F1a8C2B5D4e6F8", network: "Arc Testnet", asset: "USDC", maturity: "Jul 13, 2026" },
  { arId: "AR-9915", merchant: "Atlas Trading", buyer: "Orion Supply Group", invoiceAmount: 40000, advanceAmount: 36000, collateralValue: 40000, riskScore: 89, apr: "8.9%", dueDate: "May 22, 2026", stage: "Closed", submittedOn: "Mar 01, 2026", escrowId: "ESC-3300", escrowAddress: "0xBee2D31C9f88a35aC712F9eB4C6cf8D1B2eA0021", network: "Arc Testnet", asset: "USDC", maturity: "May 22, 2026" },
];

export function nextActionFor(stage: PipelineStage): { label: string; hint: string; actionable: boolean } {
  switch (stage) {
    case "Submitted": return { label: "Start Review", hint: "Assign to underwriting", actionable: true };
    case "Under Review": return { label: "Approve · Reject · Request Evidence", hint: "Complete underwriting decision", actionable: true };
    case "Approved": return { label: "Create Escrow", hint: "Deploy smart-contract escrow", actionable: true };
    case "Escrow Locked": return { label: "Fund Escrow", hint: "Deploy treasury capital", actionable: true };
    case "Awaiting Funding": return { label: "Fund Escrow", hint: "Treasury → escrow contract", actionable: true };
    case "Funded": return { label: "Await Buyer Payment", hint: "Buyer pays escrow on maturity", actionable: false };
    case "Awaiting Buyer Payment": return { label: "Monitor Settlement", hint: "Smart contract auto-distributes on payment", actionable: false };
    case "Released": return { label: "Close Position", hint: "Funds distributed · finalize records", actionable: true };
    case "Closed": return { label: "Position Closed", hint: "Lifecycle complete", actionable: false };
  }
}

// ============================================================
// TRANSACTIONS LOG — unified operational audit
// ============================================================

export type TxnKind = "Funding" | "Escrow Fund" | "Settlement" | "Treasury Transfer" | "Yield" | "Swap" | "Withdraw" | "Deposit";
export type TxnStatus = "Confirmed" | "Pending" | "Failed";

export interface TxnRecord {
  id: string;
  kind: TxnKind;
  description: string;
  amount: number; // signed: out negative
  asset: string;
  network: string;
  ref?: string; // AR / ESC / POS ref
  hash: string;
  timestamp: string;
  status: TxnStatus;
}

export const transactions: TxnRecord[] = [
  { id: "TX-10241", kind: "Funding", description: "Deployed capital · AR-9923 (Atlas Trading)", amount: -67500, asset: "USDC", network: "Arc Testnet", ref: "AR-9923", hash: "0x9af2c47bd81a0fe3c0bda92e4c4fe0c9", timestamp: "Jun 02, 2026 · 09:14", status: "Confirmed" },
  { id: "TX-10240", kind: "Escrow Fund", description: "Escrow funded · ESC-3301", amount: -67500, asset: "USDC", network: "Arc Testnet", ref: "ESC-3301", hash: "0x9af2c47bd81a0fe3c0bda92e4c4fe0c9", timestamp: "Jun 02, 2026 · 09:13", status: "Confirmed" },
  { id: "TX-10239", kind: "Settlement", description: "Settlement received · ESC-3303 from Nova Retail LLC", amount: 210000, asset: "USDC", network: "Arc Testnet", ref: "ESC-3303", hash: "0x3c91eaa8127df9e0d7c3a45b09f1a8c2", timestamp: "May 30, 2026 · 14:02", status: "Confirmed" },
  { id: "TX-10238", kind: "Settlement", description: "Auto-distribution · principal + interest payout", amount: 215400, asset: "USDC", network: "Arc Testnet", ref: "POS-7705", hash: "0x3c91eaa8127df9e0d7c3a45b09f1a8c2", timestamp: "May 30, 2026 · 14:02", status: "Confirmed" },
  { id: "TX-10237", kind: "Funding", description: "Deployed capital · AR-9925 (Stratos Retail)", amount: -80100, asset: "USDC", network: "Base", ref: "AR-9925", hash: "0x1bc8e07fd1ea1ae7c2c97e6e89cda8be", timestamp: "May 28, 2026 · 11:32", status: "Confirmed" },
  { id: "TX-10236", kind: "Escrow Fund", description: "Escrow funded · ESC-3305", amount: -80100, asset: "USDC", network: "Base", ref: "ESC-3305", hash: "0x1bc8e07fd1ea1ae7c2c97e6e89cda8be", timestamp: "May 28, 2026 · 11:31", status: "Confirmed" },
  { id: "TX-10235", kind: "Yield", description: "Aave v3 distribution · idle USDC", amount: 12840, asset: "USDC", network: "Arc Testnet", hash: "0x71bea0f8b12c7e3a3af03b8c3b1c6f6f", timestamp: "May 26, 2026 · 00:00", status: "Confirmed" },
  { id: "TX-10234", kind: "Swap", description: "Swap USDT → USDC · 1:0.9998", amount: -50000, asset: "USDT", network: "Ethereum", hash: "0x52ad7c9133f1a8b9c4e5d6f7081a2b3c", timestamp: "May 25, 2026 · 16:47", status: "Confirmed" },
  { id: "TX-10233", kind: "Treasury Transfer", description: "Arc Testnet → Base bridge", amount: -250000, asset: "USDC", network: "Arc Testnet", hash: "0x66dea90bc5e23a8f9b76ac4e1d2f3b89", timestamp: "May 24, 2026 · 08:12", status: "Confirmed" },
  { id: "TX-10232", kind: "Withdraw", description: "External withdrawal · cold storage", amount: -500000, asset: "USDC", network: "Arc Testnet", hash: "0xbee2d31c9f88a35ac712f9eb4c6cf8d1", timestamp: "May 22, 2026 · 10:00", status: "Confirmed" },
  { id: "TX-10231", kind: "Funding", description: "Funding attempt · AR-9926 — gas spike", amount: -54400, asset: "USDC", network: "Arc Testnet", ref: "AR-9926", hash: "0xa12f9c8d34eb56f7891a2bc3d4e5f607", timestamp: "May 20, 2026 · 18:24", status: "Failed" },
  { id: "TX-10230", kind: "Deposit", description: "Treasury top-up · wire converted to USDC", amount: 1000000, asset: "USDC", network: "Arc Testnet", hash: "0x4d31ab8e9c84cc11ce0b1a4d5c1ea7e2", timestamp: "May 18, 2026 · 09:35", status: "Confirmed" },
];
