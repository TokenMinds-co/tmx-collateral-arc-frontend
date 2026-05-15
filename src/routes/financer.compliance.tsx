import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, KpiCard } from "@/components/portal-shell";

export const Route = createFileRoute("/financer/compliance")({
  component: Compliance,
});

const sections = [
  { title: "Merchant KYC/KYB", desc: "Identity, beneficial ownership, and corporate registration." },
  { title: "Buyer Verification", desc: "Counterparty due diligence and credit screening." },
  { title: "Sanctions Screening", desc: "OFAC, UN, EU, and HMT watchlist checks." },
  { title: "AML Monitoring", desc: "Continuous transaction monitoring and SAR triggers." },
  { title: "Jurisdiction Rules", desc: "Country-specific eligibility and lending restrictions." },
];

function Compliance() {
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Compliance" subtitle="Identity, screening, and jurisdictional controls." />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <KpiCard label="Flagged Merchants" value="2" />
        <KpiCard label="Blocked Buyers" value="1" />
        <KpiCard label="Pending Compliance Reviews" value="5" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <div key={s.title} className="rounded-2xl border bg-card shadow-soft p-5">
            <h3 className="font-semibold text-foreground">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
