import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { ArrowDownLeft, ArrowUpRight, Activity, AlertTriangle, Copy } from "lucide-react";
import { toast } from "sonner";
import { useTransactionList } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/transactions/")({
  component: TransactionsPage,
});

function TransactionsPage() {
  const navigate = useNavigate();
  const { data: rows = [], isLoading } = useTransactionList();

  const totals = useMemo(() => {
    const inflow = rows.filter(r => r.tx_type === "Escrow Released" || r.tx_type === "Escrow Funded by Buyer")
      .reduce((s, r) => s + Number(r.amount), 0);
    const outflow = rows.filter(r => r.tx_type === "Financing Sent to Merchant")
      .reduce((s, r) => s + Number(r.amount), 0);
    const failed = rows.filter(r => r.status === "Failed").length;
    return { count: rows.length, inflow, outflow, failed };
  }, [rows]);

  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto">
      <PageHeader
        eyebrow="Audit · Treasury"
        title="Transactions"
        subtitle="Unified on-chain log: escrow funding, financing disbursements, and settlement releases."
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Total" value={String(totals.count)} hint="on-chain" icon={<Activity className="size-4" />} />
        <KpiCard label="Inflow" value={`$${(totals.inflow / 1000).toFixed(0)}K`} hint="buyer + release" icon={<ArrowDownLeft className="size-4" />} />
        <KpiCard label="Disbursed" value={`$${(totals.outflow / 1000).toFixed(0)}K`} hint="to merchants" icon={<ArrowUpRight className="size-4" />} />
        <KpiCard label="Failed" value={String(totals.failed)} hint="requires retry" icon={<AlertTriangle className="size-4" />} />
      </div>

      <SectionCard title="Transaction Log" description="Click any row to open full transaction details.">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : (
          <DataTable
            data={rows}
            onRowClick={(r) => navigate({ to: "/financer/transactions/$txId", params: { txId: r.tx_number } })}
            searchKeys={["tx_number", "tx_type", "tx_hash"]}
            filters={[
              { key: "tx_type", label: "Type", options: Array.from(new Set(rows.map(r => r.tx_type))).map(v => ({ label: v, value: v })) },
              { key: "status", label: "Status", options: ["Confirmed", "Pending", "Failed"].map(v => ({ label: v, value: v })) },
            ]}
            columns={[
              { key: "tx_type", header: "Type", render: r => {
                const inb = r.tx_type !== "Financing Sent to Merchant";
                return (
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <span className={`size-6 rounded-md grid place-items-center ${inb ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>
                      {inb ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                    </span>
                    {r.tx_type}
                  </span>
                );
              } },
              { key: "tx_number", header: "Tx" },
              { key: "amount", header: "Amount", render: r => (
                <div className="font-semibold text-sm">${Number(r.amount).toLocaleString()}</div>
              ), sortValue: r => Number(r.amount) },
              { key: "network", header: "Network", render: r => <span className="text-xs">{r.network ?? "—"}</span> },
              { key: "tx_hash", header: "Hash", render: r => (
                <button onClick={(e) => { e.stopPropagation(); copy(r.tx_hash); }} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground">
                  {r.tx_hash.slice(0, 8)}…{r.tx_hash.slice(-4)} <Copy className="size-3" />
                </button>
              ) },
              { key: "created_at", header: "Timestamp", render: r => <span className="text-xs text-muted-foreground">{new Date(r.created_at).toLocaleString()}</span> },
              { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
