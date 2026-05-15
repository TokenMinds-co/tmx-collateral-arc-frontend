import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { financerPipeline } from "@/lib/mock-data";
import { ShieldCheck, LineChart, AlertCircle, Clock, FileSearch } from "lucide-react";

export const Route = createFileRoute("/financer/dashboard")({
  component: FinancerDashboard,
});

function FinancerDashboard() {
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
        <KpiCard label="Active Merchants" value="38" hint="6 onboarded this month" />
        <KpiCard label="Submitted ARs" value="126" hint="22 pending verification" />
        <KpiCard label="Active Financing" value="$12.8M" hint="Across 84 invoices" />
        <KpiCard label="Outstanding Exposure" value="$8.4M" hint="Average tenor 62d" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-1 rounded-2xl border bg-card shadow-soft p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Clock className="size-4 text-primary" /> Pending Actions</h3>
          <ul className="space-y-3 text-sm">
            <ActionItem icon={<FileSearch className="size-4" />} label="ARs awaiting verification" count={8} />
            <ActionItem icon={<ShieldCheck className="size-4" />} label="Financing approvals pending" count={3} />
            <ActionItem icon={<AlertCircle className="size-4" />} label="Overdue repayments" count={2} />
          </ul>
        </div>
        <div className="lg:col-span-2">
          <h3 className="font-semibold mb-3">Recent Pipeline</h3>
          <DataTable
            data={financerPipeline}
            searchKeys={["merchant", "invoice"]}
            columns={[
              { key: "merchant", header: "Merchant" },
              { key: "invoice", header: "Invoice" },
              { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
              { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
              { key: "act", header: "", render: () => <Button size="sm" variant="outline">Review</Button> },
            ]}
          />
        </div>
      </div>
    </div>
  );
}

function ActionItem({ icon, label, count }: { icon: React.ReactNode; label: string; count: number }) {
  return (
    <li className="flex items-center justify-between rounded-lg border bg-card-muted/40 p-3">
      <div className="flex items-center gap-3 text-foreground/90">
        <div className="size-8 rounded-md bg-brand-gradient text-white grid place-items-center">{icon}</div>
        <span>{label}</span>
      </div>
      <span className="text-lg font-bold text-primary">{count}</span>
    </li>
  );
}
