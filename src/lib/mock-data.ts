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

export const escrows = [
  { id: "ESC-3301", merchant: "Atlas Trading", invoice: "INV-10021", amount: 75000, status: "Funded" },
  { id: "ESC-3302", merchant: "Stratos Retail", invoice: "INV-10048", amount: 80000, status: "Locked" },
  { id: "ESC-3303", merchant: "Marlin Exports", invoice: "INV-10052", amount: 210000, status: "Released" },
  { id: "ESC-3304", merchant: "Pinnacle Industries", invoice: "INV-10055", amount: 38000, status: "Defaulted" },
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
