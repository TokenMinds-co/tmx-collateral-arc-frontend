import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowRight, Banknote, Send, Wallet } from "lucide-react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { payoutLabel, usePayoutSetup, useTransactionsForMerchant } from "@/lib/ar-queries";
import {
  isMoneyIn,
  merchantTransactions,
  merchantTxLabel,
  merchantTxNote,
} from "@/lib/merchant-tx";

export const Route = createFileRoute("/merchant/wallet")({
  component: PaymentsPage,
});

/** Where a payment went: a bank account ("Bank ****1234") or a wallet address. */
function paidTo(address: string | null): string {
  if (!address) return "—";
  if (address.startsWith("Bank")) return address.replace("****", "•••• ");
  return address.length > 14 ? `${address.slice(0, 6)}…${address.slice(-4)}` : address;
}

// What the seller has been paid. The seller has no wallet on the platform:
// money goes to the bank account or to the wallet they connected under
// Bank & Payouts, so this page lists payments and holds no balance.
function PaymentsPage() {
  const navigate = useNavigate();
  const merchantId = useSession()?.userId ?? "";
  const { data: allTxs = [], isLoading } = useTransactionsForMerchant(merchantId || undefined);
  const { data: setup } = usePayoutSetup(merchantId);

  // Only the seller's own money: upfront payments and remaining amounts.
  const txs = merchantTransactions(allTxs);
  const received = txs.filter((t) => isMoneyIn(t.tx_type));
  const sum = (type: string) =>
    txs.filter((t) => t.tx_type === type).reduce((s, t) => s + Number(t.amount), 0);
  const totalReceived = received.reduce((s, t) => s + Number(t.amount), 0);
  const upfront = sum("Financing Sent to Merchant");
  const remaining = sum("Merchant Residual Payout");
  const label = payoutLabel(setup);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Payments"
        subtitle="What you have been paid for your invoices."
        actions={
          <Button asChild variant="outline">
            <Link to="/merchant/payouts">
              <Send className="size-4 mr-1.5" /> Payout method
            </Link>
          </Button>
        }
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard
          label="Total received"
          value={formatUsd(totalReceived, 2)}
          hint={`${received.length} payment${received.length === 1 ? "" : "s"}`}
          icon={<ArrowDownLeft className="size-4" />}
        />
        <KpiCard
          label="Upfront payments"
          value={formatUsd(upfront, 2)}
          hint="Paid when an invoice is financed"
          icon={<Banknote className="size-4" />}
        />
        <KpiCard
          label="Remaining amounts"
          value={formatUsd(remaining, 2)}
          hint="Paid when the buyer pays"
          icon={<Banknote className="size-4" />}
        />
        <KpiCard
          label="You are paid to"
          value={
            setup?.method === "bank"
              ? "Bank account"
              : setup?.method === "wallet"
                ? "Crypto wallet"
                : "Not set up"
          }
          hint={label ?? "Set a payout method"}
          icon={<Wallet className="size-4" />}
        />
      </div>

      {setup && !setup.method && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3.5 shadow-soft">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">No payout method yet.</span> Connect a
            bank account or your own wallet so you can be paid.
          </p>
          <Button asChild size="sm" className="bg-brand-gradient text-white">
            <Link to="/merchant/payouts">
              Set up payouts <ArrowRight className="size-3.5 ml-1.5" />
            </Link>
          </Button>
        </div>
      )}

      <SectionCard
        title="Payments received"
        description="Each invoice pays you twice: an upfront amount, then the remaining amount after your buyer pays."
      >
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : (
          <DataTable
            data={txs}
            searchKeys={["tx_number", "tx_type"]}
            empty="No payments yet. They appear here when an invoice is financed."
            onRowClick={(t) =>
              navigate({ to: "/merchant/transactions/$txId", params: { txId: t.tx_number } })
            }
            columns={[
              {
                key: "tx_type",
                header: "Payment",
                render: (t) => (
                  <div>
                    <div className="font-medium">{merchantTxLabel(t.tx_type)}</div>
                    {merchantTxNote(t.tx_type) && (
                      <div className="text-[11px] text-muted-foreground">
                        {merchantTxNote(t.tx_type)}
                      </div>
                    )}
                  </div>
                ),
              },
              {
                key: "invoice",
                header: "Invoice",
                render: (t) => <span className="font-mono text-xs">{t.ar?.ar_number ?? "—"}</span>,
              },
              {
                key: "amount",
                header: "Amount",
                render: (t) => (
                  <span className={isMoneyIn(t.tx_type) ? "font-semibold text-success" : ""}>
                    {isMoneyIn(t.tx_type) ? "+" : "−"} {formatUsd(t.amount, 2)}
                  </span>
                ),
                sortValue: (t) => Number(t.amount),
              },
              {
                key: "to_address",
                header: "Paid to",
                render: (t) => <span className="text-xs">{paidTo(t.to_address)}</span>,
              },
              {
                key: "created_at",
                header: "Date",
                render: (t) => new Date(t.created_at).toLocaleString(),
                sortValue: (t) => t.created_at,
              },
              {
                key: "status",
                header: "Status",
                render: (t) => <StatusBadge status={t.status} />,
              },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
