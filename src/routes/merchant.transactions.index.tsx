import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { useTransactionsForMerchant } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";

export const Route = createFileRoute("/merchant/transactions/")({
  component: MerchantTxList,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function MerchantTxList() {
  const navigate = useNavigate();
  const session = getSession();
  const { data: txs = [], isLoading } = useTransactionsForMerchant(session?.userId);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Audit · On-chain"
        title="Transactions"
        subtitle="Every on-chain transaction linked to your receivables. Tap a row for full lifecycle detail."
      />
      <SectionCard title="All Transactions">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : (
          <DataTable
            data={txs}
            searchKeys={["tx_number", "tx_type", "tx_hash"]}
            onRowClick={(t: any) => navigate({ to: "/merchant/transactions/$txId", params: { txId: t.tx_number } })}
            columns={[
              { key: "tx_type", header: "Type", render: (t: any) => {
                const inbound = t.tx_type === "Financing Sent to Merchant";
                return (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span className={`size-6 rounded-md grid place-items-center ${inbound ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                      {inbound ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                    </span>
                    {t.tx_type}
                  </span>
                );
              } },
              { key: "ref", header: "Reference", render: (t: any) => (
                <div className="text-xs"><div className="font-mono">{t.tx_number}</div><div className="text-muted-foreground">{t.ar?.ar_number ?? "—"}</div></div>
              ) },
              { key: "amount", header: "Amount", render: (t: any) => {
                const inbound = t.tx_type === "Financing Sent to Merchant";
                return <span className={inbound ? "text-success font-semibold" : "font-semibold"}>{inbound ? "+" : ""}{fmt(Number(t.amount))}</span>;
              }, sortValue: (t: any) => Number(t.amount) },
              { key: "network", header: "Network", render: (t: any) => <span className="text-xs">{t.network ?? "—"}</span> },
              { key: "hash", header: "Hash", render: (t: any) => <span className="font-mono text-[11px] text-muted-foreground">{t.tx_hash.slice(0, 8)}…{t.tx_hash.slice(-4)}</span> },
              { key: "status", header: "Status", render: (t: any) => <StatusBadge status={t.status} /> },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
