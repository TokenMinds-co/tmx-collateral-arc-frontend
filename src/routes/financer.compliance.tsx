import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { useDetailSheet } from "@/components/detail-sheet";
import { ShieldCheck, UserCheck, Globe2, Eye, Scale, AlertTriangle, FileCheck, Building2 } from "lucide-react";
import type { ReactNode } from "react";

export const Route = createFileRoute("/financer/compliance")({
  component: Compliance,
});

const sections: { icon: ReactNode; title: string; desc: string; body: string; status: string; coverage: number }[] = [
  { icon: <UserCheck className="size-5" />, title: "Merchant KYC/KYB", desc: "Identity, beneficial ownership, registration.", body: "Captures incorporation documents, ultimate beneficial owners (>25%), and verifies registry filings against trusted data providers.", status: "Active", coverage: 100 },
  { icon: <Building2 className="size-5" />, title: "Buyer Verification", desc: "Counterparty due diligence and credit screening.", body: "Validates buyer entity, credit standing, and aggregates trade-payment history from prior receivables.", status: "Active", coverage: 96 },
  { icon: <Globe2 className="size-5" />, title: "Sanctions Screening", desc: "OFAC, UN, EU, and HMT watchlist checks.", body: "Continuous screening against international sanctions, PEP, and adverse media databases.", status: "Active", coverage: 100 },
  { icon: <Eye className="size-5" />, title: "AML Monitoring", desc: "Continuous transaction monitoring and SAR triggers.", body: "Detects unusual patterns in disbursements and repayments. Auto-files suspicious activity reports per jurisdiction rules.", status: "Active", coverage: 92 },
  { icon: <Scale className="size-5" />, title: "Jurisdiction Rules", desc: "Country eligibility and lending restrictions.", body: "Enforces country eligibility, maximum exposure, and licensing rules for each financing pair.", status: "Active", coverage: 100 },
  { icon: <FileCheck className="size-5" />, title: "Audit Trail", desc: "Immutable record of every approval and override.", body: "Every credit decision, override, and document is hashed and stored with timestamp for regulator review.", status: "Active", coverage: 100 },
];

const cases = [
  { id: "CMP-441", entity: "Pinnacle Industries", type: "Sanctions hit (false positive)", severity: "Medium", opened: "2 days ago" },
  { id: "CMP-440", entity: "Marlin Exports", type: "Beneficial owner update required", severity: "Low", opened: "5 days ago" },
  { id: "CMP-438", entity: "Nimbus Goods", type: "KYB document expired", severity: "High", opened: "1 day ago" },
];

const kpis = [
  { label: "Flagged Merchants", value: "2", body: "Merchants with one or more open compliance issues blocking new financings." },
  { label: "Blocked Buyers", value: "1", body: "Buyers blocked due to sanctions or adverse media." },
  { label: "Pending Reviews", value: "5", body: "Open compliance reviews awaiting analyst sign-off." },
  { label: "Avg Review Time", value: "2.4d", body: "Average time to close a compliance case." },
];

function Compliance() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Risk & Compliance" title="Compliance Center" subtitle="Identity verification, screening, monitoring, and jurisdictional controls — all in one operations view." />

      <div className="rounded-3xl bg-mesh text-white p-6 lg:p-8 mb-8 shadow-elevated relative overflow-hidden">
        <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:24px_24px]" />
        <div className="relative grid sm:grid-cols-3 gap-6 items-center">
          <div className="sm:col-span-2">
            <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-white/70 mb-2">
              <ShieldCheck className="size-4" /> Compliance Health
            </div>
            <div className="text-4xl font-bold tracking-tight">98.2% Coverage</div>
            <p className="text-white/70 text-sm mt-2 max-w-md">All controls operational. 5 open reviews pending across the portfolio. No critical findings in the last 30 days.</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Stat tone="success" v="0" l="Critical" />
            <Stat tone="warning" v="3" l="Open" />
            <Stat tone="white" v="142" l="Resolved" />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, subtitle: k.value, body: k.body } })} className="text-left">
            <KpiCard label={k.label} value={k.value} />
          </button>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        {sections.map((s) => (
          <button key={s.title}
            onClick={() => open({ kind: "info", data: { title: s.title, subtitle: s.desc, body: s.body } })}
            className="group text-left rounded-2xl border bg-card shadow-soft p-5 hover:shadow-elevated hover:-translate-y-0.5 transition-all relative overflow-hidden">
            <div className="flex items-start justify-between">
              <div className="size-11 rounded-xl bg-brand-gradient text-white grid place-items-center shadow-soft">{s.icon}</div>
              <StatusBadge status={s.status} />
            </div>
            <h3 className="font-semibold text-foreground mt-4">{s.title}</h3>
            <p className="mt-1 text-sm text-muted-foreground">{s.desc}</p>
            <div className="mt-4">
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-muted-foreground uppercase tracking-wider">Coverage</span>
                <span className="font-semibold text-foreground">{s.coverage}%</span>
              </div>
              <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-brand-gradient" style={{ width: `${s.coverage}%` }} />
              </div>
            </div>
          </button>
        ))}
      </div>

      <SectionCard title="Open Compliance Cases" description="Active reviews requiring analyst attention">
        <div className="divide-y divide-border">
          {cases.map(c => (
            <button key={c.id} onClick={() => open({ kind: "alert", data: { alert: c.type, merchant: c.entity, severity: c.severity } })}
              className="w-full flex items-center justify-between gap-4 py-3 first:pt-0 last:pb-0 text-left hover:bg-accent/30 -mx-2 px-2 rounded-md transition">
              <div className="flex items-center gap-3 min-w-0">
                <div className="size-9 rounded-lg bg-warning/15 text-warning-foreground grid place-items-center shrink-0">
                  <AlertTriangle className="size-4" />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-foreground truncate">{c.type}</div>
                  <div className="text-xs text-muted-foreground">{c.entity} · opened {c.opened}</div>
                </div>
              </div>
              <div className="flex items-center gap-3 shrink-0">
                <span className="text-xs font-mono text-muted-foreground">{c.id}</span>
                <StatusBadge status={c.severity} />
              </div>
            </button>
          ))}
        </div>
      </SectionCard>
    </div>
  );
}

function Stat({ v, l, tone }: { v: string; l: string; tone: "success" | "warning" | "white" }) {
  const cls = tone === "success" ? "bg-success/20 text-success" : tone === "warning" ? "bg-warning/20 text-warning-foreground" : "bg-white/10 text-white";
  return (
    <div className={`rounded-xl ${cls} p-3 text-center backdrop-blur`}>
      <div className="text-2xl font-bold">{v}</div>
      <div className="text-[10px] uppercase tracking-wider opacity-80">{l}</div>
    </div>
  );
}
