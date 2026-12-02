// How the merchant (seller) sees transactions.
//
// The API returns every transaction on the merchant's invoices. Some of them
// are the invoice being settled between the buyer, the pool and the financer.
// Those never touch the merchant's wallet, so the merchant does not see them:
// the merchant sees the upfront payment and the remaining amount, nothing else.

const NOT_MERCHANT_MONEY = [
  "buyer_repayment",
  "Buyer Repayment Received",
  "Pool Repayment",
  "Financier Settlement",
  "Platform Fee",
];

// Paid into the merchant's wallet. Everything else listed is money going out.
const MONEY_IN = [
  "Financing Sent to Merchant",
  "Merchant Residual Payout",
  "Escrow Released",
  "Settlement Distribution",
];

// Plain names, with a short note where the amount needs explaining.
const LABELS: Record<string, { label: string; note?: string }> = {
  "Financing Sent to Merchant": {
    label: "Upfront payment",
    note: "Paid when the invoice was financed",
  },
  "Merchant Residual Payout": {
    label: "Remaining invoice amount",
    note: "Invoice less the upfront payment and fees",
  },
};

/** Keep only the transactions that move the merchant's own money. */
export function merchantTransactions<T extends { tx_type: string }>(txs: T[]): T[] {
  return txs.filter((t) => !NOT_MERCHANT_MONEY.includes(t.tx_type));
}

export function isMoneyIn(txType: string): boolean {
  return MONEY_IN.includes(txType);
}

export function merchantTxLabel(txType: string): string {
  return LABELS[txType]?.label ?? txType;
}

export function merchantTxNote(txType: string): string | undefined {
  return LABELS[txType]?.note;
}
