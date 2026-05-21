import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { arVerifications } from "@/lib/mock-data";
import { useARList } from "@/lib/ar-queries";
import { useDetailSheet } from "@/components/detail-sheet";
import { ShieldCheck, LineChart, AlertCircle, Clock, FileSearch, Users, Wallet, Activity, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/financer/dashboard")({
  component: FinancerDashboard,
});

const kpis = [
  { label: "Active Merchants", value: "38", hint: "6 onboarded this month", body: "Currently active merchants in the financing pipeline.", icon: <Users className="size-4" />, trend: { value: "12%", positive: true },
    stats: [["Tier 1", "12"], ["Tier 2", "18"], ["Tier 3", "8"]], breakdown: [["Onboarded MTD", "6"], ["Pending KYB", "2"], ["Avg AR / merchant", "3.3"]] },
  { label: "Submitted ARs", value: "126", hint: "22 pending verification", body: "Total receivables submitted year-to-date.", icon: <FileSearch className="size-4" />, trend: { value: "8%", positive: true },
    stats: [["Verified", "94"], ["Pending", "22"], ["Rejected", "10"]], breakdown: [["Avg invoice", "$148K"], ["Avg tenor", "62d"], ["Median score", "84/100"]] },
  { label: "Active Financing", value: "$12.8M", hint: "Across 84 invoices", body: "Outstanding financed principal across the portfolio.", icon: <Wallet className="size-4" />, trend: { value: "4.2%", positive: true },
    stats: [["USDC", "$7.4M"], ["USDT", "$3.9M"], ["USD", "$1.5M"]], breakdown: [["Avg APR", "9.2%"], ["Weighted tenor", "58d"], ["Largest exposure", "$1.8M"]] },
  { label: "Outstanding Exposure", value: "$8.4M", hint: "Avg tenor 62d", body: "Net at-risk exposure across funded receivables.", icon: <Activity className="size-4" />, trend: { value: "1.1%", positive: false },
    stats: [["Current", "$7.1M"], ["1-30d", "$0.9M"], ["30d+", "$0.4M"]], breakdown: [["Concentration", "Top 3 = 38%"], ["Coverage", "1.42x"], ["Reserved", "$420K"]] },
];

const actions = [
  { icon: <FileSearch className="size-4" />, label: "ARs in collateral review", count: arVerifications.length, to: "/financer/ar-verification" as const },
  { icon: <ShieldCheck className="size-4" />, label: "Approved collateral awaiting funding", count: 3, to: "/financer/financing" as const },
  { icon: <AlertCircle className="size-4" />, label: "Escrows awaiting buyer payment", count: 2, to: "/financer/escrow" as const },
];

function FinancerDashboard() {
  const { open } = useDetailSheet();
  const navigate = useNavigate();
  const { data: ars = [] } = useARList();
  const pipelineRows = ars.slice(0, 8).map(a => ({
    arId: a.ar_number,
    merchant: a.buyer_name,
    invoice: a.ar_number,
    amount: Number(a.financing_amount),
    status: a.current_stage,
  }));
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-3xl bg-hero p-8 lg:p-10 text-white shadow-elevated mb-8 relative overflow-hidden">
        <div className="absolute inset-0 opacity-30 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:32px_32px]" />
        <div className="relative">
          <PageHeader
            tone="dark"
            eyebrow="Operations Console · Live"
            title="Trade Finance Dashboard"
            subtitle="Review receivables, approve financing, and manage repayment flows in real time."
            actions={
              <>
                <Button asChild className="bg-white text-primary hover:bg-white/90 font-semibold shadow-glow">
                  <Link to="/financer/ar-verification"><ShieldCheck className="size-4 mr-1" /> Review ARs</Link>
                </Button>
                <Button asChild variant="outline" className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white">
                  <Link to="/financer/portfolio"><LineChart className="size-4 mr-1" /> Portfolio</Link>
                </Button>
              </>
            }
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-6 max-w-3xl">
            {[
              ["Today's volume", "$1.42M"],
              ["Approvals", "9 / 12"],
              ["Avg decision", "14 min"],
              ["SLA hit-rate", "98.4%"],
            ].map(([l, v]) => (
              <div key={l} className="rounded-xl bg-white/10 backdrop-blur-sm ring-1 ring-white/15 px-3 py-2.5">
                <div className="text-[10px] uppercase tracking-wider text-white/60">{l}</div>
                <div className="text-base font-semibold text-white mt-0.5">{v}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: k })} className="text-left">
            <KpiCard label={k.label} value={k.value} hint={k.hint} icon={k.icon} trend={k.trend} />
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <SectionCard title="Pending Actions" description="Tap to jump to the queue" className="lg:col-span-1">
          <ul className="space-y-2.5 text-sm">
            {actions.map(a => (
              <li key={a.label}>
                <button
                  onClick={() => navigate({ to: a.to })}
                  className="w-full flex items-center justify-between rounded-xl border bg-card p-3 hover:border-primary/40 hover:shadow-soft transition group"
                >
                  <div className="flex items-center gap-3 text-foreground/90">
                    <div className="size-9 rounded-lg bg-brand-gradient text-white grid place-items-center shadow-soft">{a.icon}</div>
                    <span className="font-medium text-left">{a.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-lg font-bold text-primary">{a.count}</span>
                    <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl bg-brand-gradient/5 border border-primary/15 p-3 flex items-center gap-2 text-xs text-foreground/80">
            <Clock className="size-3.5 text-primary" />
            Average review time today: <span className="font-semibold text-foreground">14 min</span>
          </div>
        </SectionCard>

        <div className="lg:col-span-2">
          <SectionCard title="Recent Pipeline" description="Latest submissions awaiting next step"
            action={<Button asChild size="sm" variant="outline"><Link to="/financer/ar-verification">View all</Link></Button>}
          >
            <DataTable
              data={financerPipeline}
              searchKeys={["merchant", "invoice"]}
              onRowClick={(r) => navigate({ to: "/financer/pipeline/$arId", params: { arId: pipelineArIds[financerPipeline.indexOf(r)] ?? "AR-9922" } })}
              columns={[
                { key: "merchant", header: "Merchant" },
                { key: "invoice", header: "Invoice" },
                { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
                { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
                { key: "act", header: "", render: r => {
                  const arId = pipelineArIds[financerPipeline.indexOf(r)] ?? "AR-9922";
                  return (
                    <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); navigate({ to: "/financer/pipeline/$arId", params: { arId } }); }}>
                      Open AR <ArrowRight className="size-3 ml-1" />
                    </Button>
                  );
                }},
              ]}
            />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
