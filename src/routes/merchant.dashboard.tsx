import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { merchantReceivables } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Plus, Wallet } from "lucide-react";

export const Route = createFileRoute("/merchant/dashboard")({
  component: MerchantDashboard,
});

function fmt(n: number) { return "$" + n.toLocaleString(); }

function MerchantDashboard() {
  const { open } = useDetailSheet();
  const kpis = [
    { label: "Total Receivables", value: "$420,000", hint: "Across 6 invoices", body: "Sum of all submitted, approved, funded and repaid invoices currently in your portfolio.",
      stats: [["Submitted","$120K"],["Approved","$85K"],["Funded","$215K"]], breakdown: [["Top buyer","Global Imports"],["Avg invoice","$70K"],["Avg tenor","60d"]] },
    { label: "Active Financing", value: "$280,000", hint: "2 funded receivables", body: "Outstanding principal disbursed against funded receivables.",
      stats: [["USDC","$180K"],["USDT","$100K"],["Base","$45K"]], breakdown: [["Avg APR","8.6%"],["Next due","Jun 14"],["Largest","$180K"]] },
    { label: "Pending Reviews", value: "3", hint: "Awaiting financer action", body: "Receivables currently under verification or financing decision.",
      stats: [["AR Verify","2"],["Decision","1"],["Compliance","0"]], breakdown: [["Oldest","2d"],["Avg wait","18h"],["SLA","48h"]] },
    { label: "Outstanding Repayments", value: "$91,000", hint: "2 due in 30 days", body: "Total principal + interest due across active financings within 30 days.",
      stats: [["Principal","$78K"],["Interest","$13K"],["Late fees","$0"]], breakdown: [["Next due","Jun 14"],["Auto-debit","On"],["Network","Polygon"]] },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-3xl bg-brand-gradient p-8 lg:p-10 text-white shadow-elevated mb-8 relative overflow-hidden">
        <div className="absolute -top-24 -right-24 size-72 rounded-full bg-white/20 blur-3xl" />
        <div className="absolute -bottom-32 -left-16 size-80 rounded-full bg-[#D92DFF]/40 blur-3xl" />
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:32px_32px]" />
        <div className="relative">
          <PageHeader
            tone="dark"
            eyebrow="Merchant Portal · Live"
            title="Receivables Financing Portal"
            subtitle="Submit invoice-backed receivables and manage financing settlements."
            actions={
              <>
                <Button asChild className="bg-white text-primary hover:bg-white/90 shadow-glow">
                  <Link to="/merchant/receivables"><Plus className="size-4 mr-1" /> Add Receivable</Link>
                </Button>
                <Button asChild variant="outline" className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white">
                  <Link to="/merchant/wallet"><Wallet className="size-4 mr-1" /> View Wallet</Link>
                </Button>
              </>
            }
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: k })} className="text-left">
            <KpiCard label={k.label} value={k.value} hint={k.hint} />
          </button>
        ))}
      </div>

      <h2 className="text-base font-semibold mb-3 text-foreground">Recent Receivables</h2>
      <DataTable
        data={merchantReceivables}
        searchKeys={["id", "buyer"]}
        onRowClick={(r) => open({ kind: "receivable", data: r })}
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
