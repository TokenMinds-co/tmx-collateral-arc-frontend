import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowDownLeft, ArrowUpRight, Landmark, Wallet as WalletIcon } from "lucide-react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { FactRow, shortHash } from "@/components/investor-ui";
import { CopyButton } from "@/components/money-methods";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { useTransactionsForMerchant, useWallet } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/wallet")({
  component: FinancerWallet,
});

// Plain names for what moves through the financer's wallet.
const TX_LABELS: Record<string, string> = {
  "Platform Fee": "Platform fee received",
  "Financier Settlement": "Invoice repaid to you",
  "Financing Sent to Merchant": "Invoice funded from this wallet",
};

// The financer's own USDC wallet. It receives the platform fee of every closed
// invoice, and it can fund an invoice directly instead of a pool. Investor
// money is not held here: it sits in the pools.
//
// Every number comes from live data, so the page is empty after a demo reset.
function FinancerWallet() {
  const financerId = useSession()?.userId ?? "";
  const { data: wallet, isLoading } = useWallet(financerId);
  // The endpoint returns every transaction to or from this user's wallet.
  const { data: txs = [], isLoading: txLoading } = useTransactionsForMerchant(
    financerId || undefined,
  );

  const address = wallet?.wallet_address ?? "";
  const isIn = (to: string | null) => !!address && to === address;
  const received = txs.filter((t) => isIn(t.to_address));
  const sent = txs.filter((t) => t.from_address === address);
  const sum = (rows: typeof txs) => rows.reduce((s, t) => s + Number(t.amount), 0);
  const fees = sum(received.filter((t) => t.tx_type === "Platform Fee"));

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Wallet"
        subtitle="Your own USDC wallet. It receives the platform fee of every invoice you close."
        actions={
          <Button asChild variant="outline">
            <Link to="/financer/pools">
              <Landmark className="size-4 mr-1.5" /> Investor pools
            </Link>
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard
          label="USDC balance"
          value={isLoading ? "…" : formatUsd(Number(wallet?.balance ?? 0), 2)}
          hint={wallet?.network ?? "Arc Testnet"}
          icon={<WalletIcon className="size-4" />}
        />
        <KpiCard
          label="Platform fees earned"
          value={formatUsd(fees, 2)}
          hint="From closed invoices"
          icon={<ArrowDownLeft className="size-4" />}
        />
        <KpiCard
          label="Received"
          value={formatUsd(sum(received), 2)}
          hint={`${received.length} payment${received.length === 1 ? "" : "s"} in`}
          icon={<ArrowDownLeft className="size-4" />}
        />
        <KpiCard
          label="Paid out"
          value={formatUsd(sum(sent), 2)}
          hint={`${sent.length} payment${sent.length === 1 ? "" : "s"} out`}
          icon={<ArrowUpRight className="size-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionCard title="Activity" description="Money in and out of this wallet.">
            {txLoading ? (
              <div className="text-sm text-muted-foreground py-4">Loading…</div>
            ) : (
              <DataTable
                data={txs}
                searchKeys={["tx_number", "tx_type"]}
                empty="No activity yet. Platform fees appear here when you close an invoice."
                columns={[
                  {
                    key: "tx_type",
                    header: "What",
                    render: (t) => TX_LABELS[t.tx_type] ?? t.tx_type,
                  },
                  {
                    key: "invoice",
                    header: "Invoice",
                    render: (t) => (
                      <span className="font-mono text-xs">{t.ar?.ar_number ?? "—"}</span>
                    ),
                  },
                  {
                    key: "amount",
                    header: "Amount",
                    render: (t) => (
                      <span className={isIn(t.to_address) ? "font-semibold text-success" : ""}>
                        {isIn(t.to_address) ? "+" : "−"} {formatUsd(t.amount, 2)}
                      </span>
                    ),
                    sortValue: (t) => Number(t.amount),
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

        <div className="space-y-6">
          <SectionCard title="Wallet details">
            <dl className="text-sm divide-y">
              <FactRow
                k="Address"
                v={shortHash(address)}
                mono
                action={address ? <CopyButton value={address} label="Copy wallet address" /> : null}
              />
              <FactRow k="Network" v={wallet?.network ?? "Arc Testnet"} />
              <FactRow k="Asset" v={wallet?.stablecoin ?? "USDC"} />
            </dl>
          </SectionCard>

          <SectionCard title="What this wallet is for">
            <ul className="space-y-2 text-sm text-muted-foreground list-disc pl-4">
              <li>It receives your platform fee each time an invoice is closed.</li>
              <li>You can fund an invoice from it directly, instead of from a pool.</li>
              <li>Investor money is not held here. It sits in the investor pools.</li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
