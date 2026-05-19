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
  { id: "ESC-3301", wallet: "0x9aF2c47bD81a0fE3c0bdA92e4c4fE0c93a3c12bD", network: "Polygon · USDC", buyer: "Global Imports Ltd", invoice: "INV-10021", funding: "Funded", payment: "Awaiting Payment", release: "Pending" },
  { id: "ESC-3305", wallet: "0x1Bc8e07Fd1eA1aE7C2C97e6e89cDa8be1A8F7711", network: "Base · USDC", buyer: "Vertex Wholesale", invoice: "INV-10025", funding: "Waiting for Funding", payment: "—", release: "—" },
  { id: "ESC-3302", wallet: "0x7e22fC0d54B12c7e3a3aF03b8C3B1c6f6F2a4a5C", network: "Polygon · USDC", buyer: "Helix Trading Co", invoice: "INV-10024", funding: "Funded", payment: "Payment Received", release: "Released" },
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
  { id: "ESC-3301", merchant: "Atlas Trading", buyer: "Global Imports Ltd", invoice: "INV-10021", amount: 75000, asset: "USDC", network: "Polygon", wallet: "0x9aF2c47bD81a0fE3c0bdA92e4c4fE0c93a3c12bD", contract: "0x9aF2c47bD…c12bD", multisig: "3-of-5", status: "Funded", created: "May 28, 2026", maturity: "Jun 18, 2026", interestRate: "8.7%", ytdContribution: 75000 },
  { id: "ESC-3302", merchant: "Stratos Retail", buyer: "Helix Trading Co", invoice: "INV-10048", amount: 80000, asset: "USDC", network: "Polygon", wallet: "0x7e22fC0d54B12c7e3a3aF03b8C3B1c6f6F2a4a5C", contract: "0x7e22fC0d5…4a5C", multisig: "3-of-5", status: "Awaiting Payment", created: "May 22, 2026", maturity: "Jul 06, 2026", interestRate: "9.0%", ytdContribution: 80000 },
  { id: "ESC-3303", merchant: "Marlin Exports", buyer: "Nova Retail LLC", invoice: "INV-10052", amount: 210000, asset: "USDC", network: "Polygon", wallet: "0x3c91eAa8127DF9e0d7c3a45b09F1a8C2B5D4e6F8", contract: "0x3c91eAa81…e6F8", multisig: "3-of-5", status: "Released", created: "Apr 14, 2026", maturity: "Jul 13, 2026", interestRate: "8.2%", ytdContribution: 210000 },
  { id: "ESC-3304", merchant: "Pinnacle Industries", buyer: "Orion Supply Group", invoice: "INV-10055", amount: 38000, asset: "USDC", network: "Base", wallet: "0xa12f9C8d34Eb56F7891A2bC3D4e5F60718293a4B", contract: "0xa12f9C8d3…3a4B", multisig: "3-of-5", status: "Payment Received", created: "May 05, 2026", maturity: "Jun 19, 2026", interestRate: "9.5%", ytdContribution: 38000 },
  { id: "ESC-3305", merchant: "Atlas Trading", buyer: "Vertex Wholesale", invoice: "INV-10025", amount: 99000, asset: "USDC", network: "Base", wallet: "0x1Bc8e07Fd1eA1aE7C2C97e6e89cDa8be1A8F7711", contract: "0x1Bc8e07Fd…7711", multisig: "3-of-5", status: "Waiting for Funding", created: "Jun 02, 2026", maturity: "Aug 16, 2026", interestRate: "8.5%", ytdContribution: 0 },
  { id: "ESC-3306", merchant: "Helios Logistics", buyer: "Apex Distribution", invoice: "INV-10023", amount: 92000, asset: "USDT", network: "Ethereum", wallet: "0x4d31ab8e9C84cC11ce0b1A4d5C1eA7E2C9d0E812", contract: "0x4d31ab8e9…E812", multisig: "3-of-5", status: "Smart Contract Created", created: "Jun 04, 2026", maturity: "Aug 02, 2026", interestRate: "9.2%", ytdContribution: 0 },
  { id: "ESC-3307", merchant: "Nimbus Goods", buyer: "Global Imports Ltd", invoice: "INV-10047", amount: 56000, asset: "USDC", network: "Polygon", wallet: "0x66dEa90Bc5e23A8F9b76aC4E1d2f3B89cF7a01Bd", contract: "0x66dEa90Bc…01Bd", multisig: "3-of-5", status: "Draft", created: "Jun 06, 2026", maturity: "—", interestRate: "—", ytdContribution: 0 },
  { id: "ESC-3300", merchant: "Atlas Trading", buyer: "Orion Supply Group", invoice: "INV-10026", amount: 40000, asset: "USDC", network: "Polygon", wallet: "0xBee2D31C9f88a35aC712F9eB4C6cf8D1B2eA0021", contract: "0xBee2D31C9…0021", multisig: "3-of-5", status: "Closed", created: "Mar 02, 2026", maturity: "May 22, 2026", interestRate: "8.9%", ytdContribution: 40000 },
];

export const settlements = [
  { id: "STL-8801", merchant: "Atlas Trading", amount: 70000, asset: "USDC", network: "Polygon", tx: "0x9af2…c12b", status: "Confirmed" },
  { id: "STL-8802", merchant: "Stratos Retail", amount: 80000, asset: "USDT", network: "Ethereum", tx: "0x71be…8a0f", status: "Processing" },
  { id: "STL-8803", merchant: "Helios Logistics", amount: 32000, asset: "USDC", network: "Base", tx: "0x52ad…7c91", status: "Pending" },
  { id: "STL-8804", merchant: "Marlin Exports", amount: 210000, asset: "USD", network: "Wire", tx: "—", status: "Confirmed" },
  { id: "STL-8805", merchant: "Nimbus Goods", amount: 18000, asset: "USDC", network: "Polygon", tx: "—", status: "Failed" },
];

export const riskAlerts = [
  { alert: "Repayment overdue 12 days", merchant: "Pinnacle Industries", severity: "High" },
  { alert: "Shipment delay — customs hold", merchant: "Marlin Exports", severity: "Medium" },
  { alert: "Buyer credit downgrade (BBB→BB+)", merchant: "Helios Logistics", severity: "Medium" },
  { alert: "Concentration: 32% exposure to Stratos Retail", merchant: "Stratos Retail", severity: "Low" },
];
