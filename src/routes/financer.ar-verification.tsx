import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { arVerifications } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Check, ShieldCheck, Building2, FileSignature, Truck, Lock, Users } from "lucide-react";
import type { ReactNode } from "react";

export const Route = createFileRoute("/financer/ar-verification")({
  component: ARVerification,
});

const sections: { icon: ReactNode; title: string; items: string[]; body: string; pct: number }[] = [
  { icon: <Building2 className="size-5" />, title: "Merchant Verification", items: ["KYB complete", "Trade license verified", "Beneficial owners disclosed"], body: "Confirms the merchant entity, beneficial owners, and trade license are valid in the jurisdiction of incorporation.", pct: 100 },
  { icon: <Users className="size-5" />, title: "Buyer Verification", items: ["Buyer KYC complete", "Credit score validated", "Repayment history reviewed"], body: "Validates buyer identity, credit profile, and prior repayment behaviour with rated bureaus.", pct: 96 },
  { icon: <FileSignature className="size-5" />, title: "Invoice Verification", items: ["Invoice authentic", "PO matched", "Tax filing reconciled"], body: "Cross-references invoice content with the underlying purchase order, contract, and tax filings.", pct: 92 },
  { icon: <Truck className="size-5" />, title: "Shipment Verification", items: ["BoL & AWB valid", "Carrier confirmed", "Insurance certificate"], body: "Confirms the bill of lading, AWB, and packing list correspond to a real, in-transit shipment.", pct: 88 },
  { icon: <Lock className="size-5" />, title: "Collateral Verification", items: ["AR ownership verified", "Lien check clear", "Pledge framework signed"], body: "Confirms the merchant owns the receivable free of prior liens or assignments.", pct: 100 },
];

function ARVerification() {
  const { open } = useDetailSheet();
  const navigate = useNavigate();

  const totals = {
    verified: arVerifications.filter(a => a.status === "Verified").length,
    pending: arVerifications.filter(a => a.status === "Pending").length,
    flagged: arVerifications.filter(a => a.status === "Flagged").length,
    avg: Math.round(arVerifications.reduce((s, a) => s + a.score, 0) / arVerifications.length),
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Underwriting" title="AR Verification" subtitle="Five-pillar verification checklist for every receivable. Each pillar contributes 20 points to the verification score." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Verified" value={String(totals.verified)} hint="ready to fund" icon={<ShieldCheck className="size-4" />} />
        <KpiCard label="Pending" value={String(totals.pending)} hint="in review" />
        <KpiCard label="Flagged" value={String(totals.flagged)} hint="manual escalation" />
        <KpiCard label="Avg Score" value={`${totals.avg}/100`} hint="across pipeline" />
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {sections.map((s) => (
          <button key={s.title}
            onClick={() => open({ kind: "info", data: { title: s.title, subtitle: "Verification pillar", body: s.body } })}
            className="text-left rounded-2xl border bg-card shadow-soft p-5 hover:shadow-elevated hover:-translate-y-0.5 transition-all group">
            <div className="flex items-center justify-between mb-3">
              <div className="size-11 rounded-xl bg-brand-gradient text-white grid place-items-center">{s.icon}</div>
              <span className="text-xs text-muted-foreground font-mono">{s.pct}%</span>
            </div>
            <h3 className="font-semibold mb-2 text-foreground">{s.title}</h3>
            <ul className="space-y-1.5 text-sm">
              {s.items.map((it) => (
                <li key={it} className="flex items-center gap-2 text-foreground/80">
                  <Check className="size-3.5 text-success shrink-0" /> {it}
                </li>
              ))}
            </ul>
            <div className="mt-4 h-1 rounded-full bg-muted overflow-hidden">
              <div className="h-full bg-brand-gradient transition-all" style={{ width: `${s.pct}%` }} />
            </div>
          </button>
        ))}
      </div>

      <SectionCard title="Receivables in Review" description="Tap any row to see full evidence and analyst notes">
        <DataTable
          data={arVerifications}
          searchKeys={["id", "merchant"]}
          onRowClick={(r) => navigate({ to: "/financer/ar-verification/$arId", params: { arId: r.id } })}
          rowClassName={(r) => r.status === "Flagged" ? "bg-destructive/5" : r.status === "Pending" ? "bg-warning/5" : ""}
          filters={[{
            key: "status", label: "Status",
            options: ["Verified","Pending","Flagged"].map(v => ({ label: v, value: v })),
          }]}
          columns={[
            { key: "id", header: "AR ID" },
            { key: "merchant", header: "Merchant" },
            { key: "score", header: "Verification Score", render: r => (
              <div className="flex items-center gap-2">
                <div className="h-2 w-28 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full ${r.score >= 85 ? "bg-success" : r.score >= 70 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${r.score}%` }} />
                </div>
                <span className="text-xs text-muted-foreground font-mono">{r.score}/100</span>
              </div>
            ), sortValue: r => r.score },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          ]}
        />
      </SectionCard>
    </div>
  );
}
