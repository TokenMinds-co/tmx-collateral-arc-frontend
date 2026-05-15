import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { merchantReceivables } from "@/lib/mock-data";
import { Plus, Wallet } from "lucide-react";

export const Route = createFileRoute("/merchant/dashboard")({
  component: MerchantDashboard,
});

function fmt(n: number) { return "$" + n.toLocaleString(); }

function MerchantDashboard() {
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-3xl bg-brand-gradient p-8 text-white shadow-elevated mb-6">
        <PageHeader
          title="Receivables Financing Portal"
          subtitle="Submit invoice-backed receivables and manage financing settlements."
          actions={
            <>
              <Button asChild className="bg-white text-primary hover:bg-white/90">
                <Link to="/merchant/receivables"><Plus className="size-4 mr-1" /> Add Receivable</Link>
              </Button>
              <Button asChild variant="outline" className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white">
                <Link to="/merchant/wallet"><Wallet className="size-4 mr-1" /> View Wallet</Link>
              </Button>
            </>
          }
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Total Receivables" value="$420,000" hint="Across 6 invoices" />
        <KpiCard label="Active Financing" value="$280,000" hint="2 funded receivables" />
        <KpiCard label="Pending Reviews" value="3" hint="Awaiting financer action" />
        <KpiCard label="Outstanding Repayments" value="$91,000" hint="2 due in 30 days" />
      </div>

      <h2 className="text-base font-semibold mb-3 text-foreground">Recent Receivables</h2>
      <DataTable
        data={merchantReceivables}
        searchKeys={["id", "buyer"]}
        filters={[{
          key: "status", label: "Status",
          options: ["Submitted","Under Review","Approved","Funded","Repaid"].map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "id", header: "Invoice ID" },
          { key: "buyer", header: "Buyer" },
          { key: "amount", header: "Amount", render: r => fmt(r.amount), sortValue: r => r.amount },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "due", header: "Due Date" },
        ]}
      />
    </div>
  );
}
