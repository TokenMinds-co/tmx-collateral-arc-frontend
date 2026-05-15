import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { financerPipeline } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { ShieldCheck, LineChart, AlertCircle, Clock, FileSearch } from "lucide-react";

export const Route = createFileRoute("/financer/dashboard")({
  component: FinancerDashboard,
});

const kpis = [
  { label: "Active Merchants", value: "38", hint: "6 onboarded this month", body: "Merchants currently active in financing pipeline across all regions." },
  { label: "Submitted ARs", value: "126", hint: "22 pending verification", body: "Total receivables submitted year-to-date, including those awaiting verification or decision." },
  { label: "Active Financing", value: "$12.8M", hint: "Across 84 invoices", body: "Outstanding financed principal across all funded invoices." },
  { label: "Outstanding Exposure", value: "$8.4M", hint: "Average tenor 62d", body: "Total at-risk exposure net of repayments and collateral." },
];

const actions = [
  { icon: <FileSearch className="size-4" />, label: "ARs awaiting verification", count: 8 },
  { icon: <ShieldCheck className="size-4" />, label: "Financing approvals pending", count: 3 },
  { icon: <AlertCircle className="size-4" />, label: "Overdue repayments", count: 2 },
];

function FinancerDashboard() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-3xl bg-brand-gradient p-8 text-white shadow-elevated mb-6">
        <PageHeader
          title="Trade Finance Operations Console"
          subtitle="Review receivables, approve financing, and manage repayment flows."
          actions={
            <>
              <Button asChild className="bg-white text-primary hover:bg-white/90">
                <Link to="/financer/ar-verification"><ShieldCheck className="size-4 mr-1" /> Review ARs</Link>
              </Button>
              <Button asChild variant="outline" className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white">
                <Link to="/financer/portfolio"><LineChart className="size-4 mr-1" /> Portfolio Monitor</Link>
              </Button>
            </>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, subtitle: k.hint, body: k.body } })} className="text-left">
            <KpiCard label={k.label} value={k.value} hint={k.hint} />
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-1 rounded-2xl border bg-card shadow-soft p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Clock className="size-4 text-primary" /> Pending Actions</h3>
          <ul className="space-y-3 text-sm">
            {actions.map(a => (
              <li key={a.label}>
                <button onClick={() => open({ kind: "action", data: a })}
                  className="w-full flex items-center justify-between rounded-lg border bg-card-muted/40 p-3 hover:bg-accent/30 transition">
                  <div className="flex items-center gap-3 text-foreground/90">
                    <div className="size-8 rounded-md bg-brand-gradient text-white grid place-items-center">{a.icon}</div>
                    <span>{a.label}</span>
                  </div>
                  <span className="text-lg font-bold text-primary">{a.count}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:col-span-2">
          <h3 className="font-semibold mb-3">Recent Pipeline</h3>
          <DataTable
            data={financerPipeline}
            searchKeys={["merchant", "invoice"]}
            onRowClick={(r) => open({ kind: "pipeline", data: r })}
            columns={[
              { key: "merchant", header: "Merchant" },
              { key: "invoice", header: "Invoice" },
              { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
              { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
              { key: "act", header: "", render: r => <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); open({ kind: "pipeline", data: r }); }}>Review</Button> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}
