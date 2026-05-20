import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { transactions, type TxnKind } from "@/lib/mock-data";
import { ArrowDownLeft, ArrowUpRight, Activity, AlertTriangle, CheckCircle2, Copy } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financer/transactions/")({
  component: TransactionsPage,
});

const KINDS: TxnKind[] = ["Funding", "Escrow Fund", "Settlement", "Treasury Transfer", "Yield", "Swap", "Withdraw", "Deposit"];

function TransactionsPage() {
  const navigate = useNavigate();
  const [rows] = useState(transactions);

  const totals = useMemo(() => {
    const inflow = rows.filter(r => r.amount > 0 && r.status === "Confirmed").reduce((s, r) => s + r.amount, 0);
    const outflow = rows.filter(r => r.amount < 0 && r.status === "Confirmed").reduce((s, r) => s + Math.abs(r.amount), 0);
    const failed = rows.filter(r => r.status === "Failed").length;
    return { count: rows.length, inflow, outflow, failed };
  }, [rows]);

  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <PageHeader
        eyebrow="Audit · Treasury"
        title="Transactions"
        subtitle="Unified log of all on-chain movements — funding, escrow flows, settlements, swaps, yield, withdrawals, and treasury transfers."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Total Transactions" value={String(totals.count)} hint="last 30 days" icon={<Activity className="size-4" />} />
        <KpiCard label="Inflow" value={`$${(totals.inflow / 1000).toFixed(0)}K`} hint="confirmed" icon={<ArrowDownLeft className="size-4" />} trend={{ value: "12.4%", positive: true }} />
        <KpiCard label="Outflow" value={`$${(totals.outflow / 1000).toFixed(0)}K`} hint="confirmed" icon={<ArrowUpRight className="size-4" />} />
        <KpiCard label="Failed" value={String(totals.failed)} hint="requires retry" icon={<AlertTriangle className="size-4" />} />
      </div>

      <SectionCard title="Transaction Log" description="Click any row to open full transaction details.">
        <DataTable
          data={rows}
          onRowClick={(r) => navigate({ to: "/financer/transactions/$txId", params: { txId: r.id } })}
          searchKeys={["id", "description", "ref", "hash"]}
          filters={[
            { key: "kind", label: "Kind", options: KINDS.map(v => ({ label: v, value: v })) },
            { key: "status", label: "Status", options: ["Confirmed", "Pending", "Failed"].map(v => ({ label: v, value: v })) },
            { key: "asset", label: "Asset", options: ["USDC", "USDT"].map(v => ({ label: v, value: v })) },
          ]}
          columns={[
            { key: "kind", header: "Kind", render: r => (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                {r.amount < 0
                  ? <span className="size-6 rounded-md bg-destructive/10 text-destructive grid place-items-center"><ArrowUpRight className="size-3" /></span>
                  : <span className="size-6 rounded-md bg-success/15 text-success grid place-items-center"><ArrowDownLeft className="size-3" /></span>}
                {r.kind}
              </span>
            ) },
            { key: "description", header: "Description", render: r => (
              <div>
                <div className="text-foreground text-sm">{r.description}</div>
                {r.ref && <div className="text-[11px] text-muted-foreground font-mono">{r.ref}</div>}
              </div>
            ) },
            { key: "amount", header: "Amount", render: r => (
              <div className={`font-semibold text-sm ${r.amount > 0 ? "text-success" : "text-foreground"}`}>
                {r.amount < 0 ? "-" : "+"}${Math.abs(r.amount).toLocaleString()} <span className="text-[10px] text-muted-foreground font-normal">{r.asset}</span>
              </div>
            ), sortValue: r => r.amount },
            { key: "network", header: "Network", render: r => <span className="text-xs">{r.network}</span> },
            { key: "hash", header: "Hash", render: r => (
              <button onClick={(e) => { e.stopPropagation(); copy(r.hash); }} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground">
                {r.hash.slice(0, 8)}…{r.hash.slice(-4)} <Copy className="size-3" />
              </button>
            ) },
            { key: "timestamp", header: "Timestamp", render: r => <span className="text-xs text-muted-foreground">{r.timestamp}</span> },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          ]}
        />
      </SectionCard>
    </div>
  );
}
