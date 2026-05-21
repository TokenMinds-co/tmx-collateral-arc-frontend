import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Layers, TrendingUp, CalendarClock, CheckCircle2 } from "lucide-react";
import { usePositionList } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";
import { positionStageFor, type ARStage } from "@/lib/lifecycle";

export const Route = createFileRoute("/merchant/positions/")({
  component: Positions,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function Positions() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;
  const { data: allPositions = [], isLoading } = usePositionList();

  // Scope to this merchant's positions
  const positions = allPositions.filter((p: any) => p.accounts_receivable?.merchant_id === merchantId);

  const rows = positions.map((p: any) => {
    const ar = p.accounts_receivable;
    const principal = Number(p.principal_amount ?? 0);
    const stage = (ar?.current_stage ?? "Submitted") as ARStage;
    const lifecycle = positionStageFor(stage);
    const outstanding = ["Settled", "Closed"].includes(p.financing_status) ? 0 : principal;
    return {
      id: p.position_number,
      arNumber: ar?.ar_number ?? "—",
      buyer: ar?.buyer_name ?? "—",
      principal,
      outstanding,
      apr: Number(p.apr ?? 0),
      due: ar?.due_date ?? "—",
      lifecycle,
      status: p.financing_status,
    };
  });

  const totalFinanced = rows.reduce((s, r) => s + r.principal, 0);
  const outstanding = rows.reduce((s, r) => s + r.outstanding, 0);
  const active = rows.filter(r => r.status === "Active").length;
  const closed = rows.filter(r => ["Settled","Closed"].includes(r.status)).length;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Capital" title="Financing Positions" subtitle="Live financings advanced against your approved receivables. Synced with the financier portfolio." />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
        <KpiCard label="Total Financed" value={fmt(totalFinanced)} hint={`${rows.length} positions`} icon={<Layers className="size-4" />} />
        <KpiCard label="Outstanding" value={fmt(outstanding)} hint="principal due" icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Active" value={String(active)} hint="open" icon={<CalendarClock className="size-4" />} />
        <KpiCard label="Closed" value={String(closed)} hint="settled" icon={<CheckCircle2 className="size-4" />} />
      </div>

      <SectionCard title="Open Positions" description="Each position is anchored to a receivable. Open one to see the live lifecycle and linked escrow.">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-6">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-sm text-muted-foreground py-8 text-center">No positions yet. Once your financier sends financing, it will appear here.</div>
        ) : (
          <DataTable
            data={rows}
            searchKeys={["id", "arNumber", "buyer"]}
            onRowClick={(r) => navigate({ to: "/merchant/positions/$positionId", params: { positionId: r.id } })}
            filters={[{ key: "status", label: "Status", options: ["Active","Settled","Closed"].map(v => ({ label: v, value: v })) }]}
            columns={[
              { key: "id", header: "Position", render: r => <span className="font-mono text-xs">{r.id}</span> },
              { key: "arNumber", header: "Receivable", render: r => (
                <span className="font-mono text-xs text-primary">{r.arNumber} · {r.buyer}</span>
              ) },
              { key: "principal", header: "Financed", render: r => fmt(r.principal), sortValue: r => r.principal },
              { key: "outstanding", header: "Outstanding", render: r => fmt(r.outstanding), sortValue: r => r.outstanding },
              { key: "apr", header: "APR", render: r => `${r.apr}%` },
              { key: "due", header: "Due" },
              { key: "lifecycle", header: "Lifecycle", render: r => <StatusBadge status={r.lifecycle} /> },
              { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
              { key: "act", header: "", render: r => (
                <div className="flex justify-end" onClick={(e) => e.stopPropagation()}>
                  <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                    <Link to="/merchant/positions/$positionId" params={{ positionId: r.id }}>Open →</Link>
                  </Button>
                </div>
              ) },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
