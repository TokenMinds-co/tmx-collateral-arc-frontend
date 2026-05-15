import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { financerMerchants } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/financer/merchants")({
  component: MerchantsPage,
});

const enriched = financerMerchants.map((m, i) => ({
  ...m,
  country: ["Singapore","United Kingdom","Germany","United States","UAE","Netherlands"][i % 6],
  facility: Math.round(m.exposure / 0.7),
  utilization: Math.min(95, Math.round((m.exposure / (m.exposure / 0.7)) * 100)),
  onboarded: ["Mar 2025","Jan 2025","Aug 2024","Nov 2024","Feb 2025","Jul 2024"][i % 6],
  apr: ["8.2%","8.7%","9.1%","8.5%","9.4%","8.9%"][i % 6],
}));

function MerchantsPage() {
  const { open } = useDetailSheet();
  const totalExposure = enriched.reduce((s, m) => s + m.exposure, 0);
  const totalAR = enriched.reduce((s, m) => s + m.activeAR, 0);

  const kpis = [
    { label: "Onboarded Merchants", value: String(enriched.length), body: "Total merchants with an active credit relationship.", stats: [["Tier 1","12"],["Tier 2","18"],["Tier 3","8"]], breakdown: [["New (Q)","6"],["Churn (12m)","2"],["Avg tenure","14 mo"],["Tier upgrades","3"]] },
    { label: "Total Exposure", value: `$${(totalExposure/1_000_000).toFixed(2)}M`, body: "Aggregate outstanding principal across all merchants.", stats: [["APAC","42%"],["EMEA","36%"],["AMER","22%"]], breakdown: [["Top 5 share","58%"],["HHI","0.09"],["Wtd APR","8.7%"],["Insured","78%"]] },
    { label: "Active AR", value: String(totalAR), body: "Open receivables currently funded or under review.", stats: [["Funded","32"],["Approved","8"],["Review","8"]], breakdown: [["Avg invoice","$84K"],["Avg tenor","62d"],["Median score","87"],["Flagged","2"]] },
    { label: "KYC Pending", value: String(enriched.filter(m => m.kyc === "Pending").length), body: "Merchants awaiting verification before facility activation.", stats: [["KYB","1"],["UBO","0"],["License","0"]], breakdown: [["Avg time","4.2d"],["SLA","5d"],["Auto-cleared","68%"],["Escalated","0"]] },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Merchant Pipeline" subtitle="Onboarded merchants, KYC status, facility utilization and active exposure." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, value: k.value, body: k.body, stats: k.stats, breakdown: k.breakdown } })} className="text-left">
            <KpiCard label={k.label} value={k.value} />
          </button>
        ))}
      </div>

      <DataTable
        data={enriched}
        searchKeys={["name","country"]}
        onRowClick={(r) => open({ kind: "merchant", data: r })}
        filters={[
          { key: "kyc", label: "KYC", options: ["Verified","Pending"].map(v => ({ label: v, value: v })) },
          { key: "risk", label: "Risk", options: ["Low","Medium","High"].map(v => ({ label: v, value: v })) },
          { key: "country", label: "Country", options: ["Singapore","United Kingdom","Germany","United States","UAE","Netherlands"].map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "name", header: "Merchant", render: r => (
            <div>
              <div className="font-medium text-foreground">{r.name}</div>
              <div className="text-[11px] text-muted-foreground">{r.country} · onboarded {r.onboarded}</div>
            </div>
          ) },
          { key: "kyc", header: "KYC", render: r => <StatusBadge status={r.kyc} /> },
          { key: "activeAR", header: "Active AR", sortValue: r => r.activeAR },
          { key: "exposure", header: "Exposure", render: r => `$${r.exposure.toLocaleString()}`, sortValue: r => r.exposure },
          { key: "util", header: "Utilization", render: r => (
            <div className="flex items-center gap-2 min-w-[110px]">
              <div className="h-1.5 w-16 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-brand-gradient" style={{ width: `${r.utilization}%` }} />
              </div>
              <span className="text-xs text-muted-foreground">{r.utilization}%</span>
            </div>
          ), sortValue: r => r.utilization },
          { key: "apr", header: "Avg APR" },
          { key: "risk", header: "Risk", render: r => <StatusBadge status={r.risk} /> },
          { key: "open", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); open({ kind: "merchant", data: r }); }}>Open →</Button> },
        ]}
      />
    </div>
  );
}
