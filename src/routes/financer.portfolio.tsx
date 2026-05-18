import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { financerMerchants, buyerProfiles, riskAlerts } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { TrendingDown, Layers, Activity } from "lucide-react";
import { positions } from "./financer.portfolio.$positionId";

export const Route = createFileRoute("/financer/portfolio")({
  component: Portfolio,
});

const kpis = [
  { label: "Financed Volume", value: "$12.8M", hint: "YTD",
    body: "Cumulative principal financed across all approved receivables this year. Volume is up 24% vs same period last year, driven by the APAC merchant cohort.",
    stats: [["USDC","61%"],["USDT","22%"],["Wire/USD","17%"]],
    breakdown: [["YTD volume","$12.8M"],["Avg deal size","$84K"],["Active facilities","38"],["YoY growth","+24%"]] },
  { label: "Overdue Financing", value: "$420K", hint: "3.3% of book",
    body: "Principal past due across the portfolio. Watchlist reviewed weekly. 78% covered by trade-credit insurance (Coface, Atradius).",
    stats: [["1–30d","$210K"],["31–60d","$140K"],["60d+","$70K"]],
    breakdown: [["Insured portion","78%"],["Net at-risk","$92K"],["Recovery rate (12m)","94%"],["Provision","$28K"]] },
  { label: "Avg Tenor", value: "62 days",
    body: "Volume-weighted average financing tenor across the live book. Tenors concentrated in the 45–75 day range matching standard B2B trade terms.",
    stats: [["<30d","8%"],["30–60d","41%"],["60–90d","51%"]],
    breakdown: [["Median tenor","58 days"],["Max tenor","120 days"],["Min tenor","21 days"],["Weighted APR","8.7%"]] },
  { label: "Active Merchants", value: "38",
    body: "Merchants with at least one active or funded receivable. Six new merchants onboarded this quarter; two graduated to higher facility tiers.",
    stats: [["Tier 1","12"],["Tier 2","18"],["Tier 3","8"]],
    breakdown: [["New this Q","6"],["Avg facility","$340K"],["Top exposure","$2.41M"],["Concentration HHI","0.09"]] },
];

function Portfolio() {
  const { open } = useDetailSheet();
  const maxM = Math.max(...financerMerchants.map(m => m.exposure));
  const maxB = Math.max(...buyerProfiles.map(b => b.exposure));

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Portfolio & Risk" subtitle="Funded positions, collateral exposure, repayment tracking, and concentration risk — single institutional view." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, value: k.value, subtitle: k.hint || k.value, hint: k.hint, body: k.body, stats: k.stats, breakdown: k.breakdown } })} className="text-left">
            <KpiCard label={k.label} value={k.value} hint={k.hint} />
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        <ChartCard title="Exposure by Merchant">
          {financerMerchants.map(m => (
            <button key={m.name} onClick={() => open({ kind: "merchant", data: m })} className="block w-full text-left">
              <Bar label={m.name} value={m.exposure} max={maxM} />
            </button>
          ))}
        </ChartCard>
        <ChartCard title="Exposure by Buyer">
          {buyerProfiles.map(b => (
            <button key={b.name} onClick={() => open({ kind: "buyer", data: b })} className="block w-full text-left">
              <Bar label={b.name} value={b.exposure} max={maxB} />
            </button>
          ))}
        </ChartCard>
      </div>

      <ChartCard title="Repayment Health">
        <div className="grid grid-cols-3 gap-4 text-center">
          <button onClick={() => open({ kind: "info", data: { title: "On-time Repayments", value: "88%", hint: "of book", body: "Repayments completed on or before the due date. The 88% on-time rate exceeds the 82% portfolio benchmark and reflects strong buyer credit screening.", stats: [["Tier 1 mer.","94%"],["Tier 2","88%"],["Tier 3","79%"]], breakdown: [["Volume on-time","$11.3M"],["Avg days early","2.1"],["Auto-debits","61%"],["Trend (90d)","+3.2 pts"]] } })}>
            <Health label="On Time" pct={88} tone="bg-success" />
          </button>
          <button onClick={() => open({ kind: "info", data: { title: "Late Repayments", value: "9%", hint: "of book", body: "Repayments completed within 30 days past due. Most lateness is buyer-side AP cycle drift; under 2% triggered grace fees.", stats: [["1–7d","4%"],["8–14d","3%"],["15–30d","2%"]], breakdown: [["Volume late","$1.15M"],["Avg days late","9.4"],["Cured w/o action","72%"],["Trend (90d)","-1.1 pts"]] } })}>
            <Health label="Late (<30d)" pct={9} tone="bg-warning" />
          </button>
          <button onClick={() => open({ kind: "info", data: { title: "Overdue Repayments", value: "3%", hint: "of book", body: "Repayments more than 30 days past due. Routed to collections; 78% of overdue principal is insured by trade-credit policies.", stats: [["31–60d","1.6%"],["61–90d","0.9%"],["90d+","0.5%"]], breakdown: [["Overdue principal","$420K"],["Insured","$328K"],["Net at-risk","$92K"],["Provision","$28K"]] } })}>
            <Health label="Overdue" pct={3} tone="bg-destructive" />
          </button>
        </div>
      </ChartCard>

      <div className="mt-8">
        <SectionCard title="Funded Positions" description="All live financed collateral with risk, escrow and repayment state.">
          <DataTable
            data={positions}
            searchKeys={["id", "merchant", "buyer"]}
            filters={[
              { key: "repayment", label: "Repayment", options: ["On Track","Late","Overdue","Completed"].map(v => ({ label: v, value: v })) },
              { key: "escrow", label: "Escrow", options: ["Locked","Released","Completed"].map(v => ({ label: v, value: v })) },
            ]}
            columns={[
              { key: "id", header: "Position" },
              { key: "merchant", header: "Merchant" },
              { key: "buyer", header: "Buyer" },
              { key: "collateral", header: "Collateral", render: r => `$${r.collateral.toLocaleString()}`, sortValue: r => r.collateral },
              { key: "funded", header: "Funded", render: r => `$${r.funded.toLocaleString()}`, sortValue: r => r.funded },
              { key: "outstanding", header: "Outstanding", render: r => `$${r.outstanding.toLocaleString()}`, sortValue: r => r.outstanding },
              { key: "risk", header: "Risk", render: r => (
                <div className="flex items-center gap-2">
                  <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden"><div className={`h-full ${r.risk >= 80 ? "bg-success" : r.risk >= 65 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${r.risk}%` }} /></div>
                  <span className="text-xs font-mono text-muted-foreground">{r.risk}</span>
                </div>
              ), sortValue: r => r.risk },
              { key: "escrow", header: "Escrow", render: r => <StatusBadge status={r.escrow} /> },
              { key: "repayment", header: "Repayment", render: r => <StatusBadge status={r.repayment} /> },
              { key: "yield", header: "Yield" },
              { key: "tenor", header: "Tenor" },
              { key: "maturity", header: "Maturity" },
            ]}
          />
        </SectionCard>
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <RiskTile icon={<Layers className="size-4" />} title="Collateral Concentration" value="38%" hint="Top 3 merchants" tone="warning"
          desc="Exposure to top 3 merchants. HHI 0.09 — within institutional band (<0.15)." />
        <RiskTile icon={<Activity className="size-4" />} title="Funding Exposure" value="$8.4M" hint="Net at-risk" tone="default"
          desc="Total deployed principal across all active positions; 1.42x collateral coverage." />
        <RiskTile icon={<TrendingDown className="size-4" />} title="Liquidation Risk" value="$92K" hint="Net of insurance" tone="destructive"
          desc="Positions where outstanding > 90% of collateral value after haircut." />
      </div>

      <div className="mt-8">
        <SectionCard title="Risk Alerts" description="Overdue repayments, buyer downgrades, and concentration triggers — routed for analyst action."
          action={<Button size="sm" variant="outline" onClick={() => open({ kind: "info", data: { title: "Risk policy", body: "Triggers reviewed daily. Auto-escalation at severity High >24h." } })}>Risk policy</Button>}>
          <DataTable
            data={riskAlerts}
            searchKeys={["alert", "merchant"]}
            onRowClick={(r) => open({ kind: "alert", data: r })}
            filters={[{ key: "severity", label: "Severity", options: ["High","Medium","Low"].map(v => ({ label: v, value: v })) }]}
            columns={[
              { key: "alert", header: "Alert" },
              { key: "merchant", header: "Counterparty" },
              { key: "severity", header: "Severity", render: r => <StatusBadge status={r.severity} /> },
              { key: "act", header: "", render: r => <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); open({ kind: "alert", data: r }); }}>Take Action</Button> },
            ]}
          />
        </SectionCard>
      </div>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card shadow-soft p-6">
      <h3 className="font-semibold mb-4">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = (value / max) * 100;
  return (
    <div className="hover:bg-accent/30 -mx-2 px-2 py-1 rounded-md transition">
      <div className="flex justify-between text-xs mb-1">
        <span className="text-foreground/80">{label}</span>
        <span className="text-muted-foreground">${(value/1000).toFixed(0)}K</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-brand-gradient" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Health({ label, pct, tone }: { label: string; pct: number; tone: string }) {
  return (
    <div className="rounded-xl border p-4 bg-card-muted/40 hover:bg-accent/30 transition">
      <div className={`mx-auto size-16 rounded-full ${tone} grid place-items-center text-white font-bold`}>{pct}%</div>
      <div className="mt-2 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

type Position = {
  id: string; merchant: string; buyer: string; collateral: number; funded: number; outstanding: number;
  risk: number; escrow: "Locked" | "Released" | "Completed"; repayment: "On Track" | "Late" | "Overdue" | "Completed";
  yield: string; tenor: string; maturity: string;
};

const positions: Position[] = [
  { id: "POS-7701", merchant: "Atlas Trading", buyer: "Global Imports Ltd", collateral: 75000, funded: 67500, outstanding: 67500, risk: 92, escrow: "Released", repayment: "On Track", yield: "8.5%", tenor: "60d", maturity: "Jun 10, 2026" },
  { id: "POS-7702", merchant: "Stratos Retail", buyer: "Vertex Wholesale", collateral: 89000, funded: 80100, outstanding: 56000, risk: 86, escrow: "Locked", repayment: "On Track", yield: "9.0%", tenor: "75d", maturity: "Jul 02, 2026" },
  { id: "POS-7703", merchant: "Helios Logistics", buyer: "Apex Distribution", collateral: 128000, funded: 115200, outstanding: 115200, risk: 78, escrow: "Locked", repayment: "Late", yield: "9.2%", tenor: "60d", maturity: "Jun 18, 2026" },
  { id: "POS-7704", merchant: "Pinnacle Industries", buyer: "Helix Trading Co", collateral: 64000, funded: 54400, outstanding: 54400, risk: 58, escrow: "Locked", repayment: "Overdue", yield: "10.1%", tenor: "45d", maturity: "May 24, 2026" },
  { id: "POS-7705", merchant: "Marlin Exports", buyer: "Nova Retail LLC", collateral: 210000, funded: 178500, outstanding: 0, risk: 94, escrow: "Completed", repayment: "Completed", yield: "8.2%", tenor: "90d", maturity: "Apr 30, 2026" },
];

function RiskTile({ icon, title, value, hint, desc, tone }: { icon: React.ReactNode; title: string; value: string; hint: string; desc: string; tone: "default" | "warning" | "destructive" }) {
  const toneCls = tone === "warning" ? "border-warning/30 bg-warning/5" : tone === "destructive" ? "border-destructive/30 bg-destructive/5" : "bg-card";
  return (
    <div className={`rounded-2xl border ${toneCls} p-5 shadow-soft`}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground font-semibold">
        <span className="size-7 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
        {title}
      </div>
      <div className="mt-3 text-2xl font-bold tracking-tight text-foreground">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>
      <p className="text-xs text-foreground/70 mt-3 leading-relaxed">{desc}</p>
    </div>
  );
}

