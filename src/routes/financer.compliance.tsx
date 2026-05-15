import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, KpiCard } from "@/components/portal-shell";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/financer/compliance")({
  component: Compliance,
});

const sections = [
  { title: "Merchant KYC/KYB", desc: "Identity, beneficial ownership, and corporate registration.", body: "Captures incorporation documents, ultimate beneficial owners (>25%), and verifies registry filings against trusted data providers." },
  { title: "Buyer Verification", desc: "Counterparty due diligence and credit screening.", body: "Validates buyer entity, credit standing, and aggregates trade-payment history from prior receivables." },
  { title: "Sanctions Screening", desc: "OFAC, UN, EU, and HMT watchlist checks.", body: "Continuous screening against international sanctions, PEP, and adverse media databases." },
  { title: "AML Monitoring", desc: "Continuous transaction monitoring and SAR triggers.", body: "Detects unusual patterns in disbursements and repayments. Auto-files suspicious activity reports per jurisdiction rules." },
  { title: "Jurisdiction Rules", desc: "Country-specific eligibility and lending restrictions.", body: "Enforces country eligibility, maximum exposure, and licensing rules for each financing pair." },
];

const kpis = [
  { label: "Flagged Merchants", value: "2", body: "Merchants with one or more open compliance issues blocking new financings." },
  { label: "Blocked Buyers", value: "1", body: "Buyers blocked due to sanctions or adverse media. Remove only after CCO approval." },
  { label: "Pending Compliance Reviews", value: "5", body: "Open compliance reviews awaiting analyst sign-off." },
];

function Compliance() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Compliance" subtitle="Identity, screening, and jurisdictional controls." />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, subtitle: k.value, body: k.body } })} className="text-left">
            <KpiCard label={k.label} value={k.value} />
          </button>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {sections.map((s) => (
          <button key={s.title}
            onClick={() => open({ kind: "info", data: { title: s.title, subtitle: s.desc, body: s.body } })}
            className="text-left rounded-2xl border bg-card shadow-soft p-5 hover:bg-accent/30 transition">
            <h3 className="font-semibold text-foreground">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
          </button>
        ))}
      </div>
    </div>
  );
}
