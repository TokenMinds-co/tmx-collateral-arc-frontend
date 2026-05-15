import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { arVerifications } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Check } from "lucide-react";

export const Route = createFileRoute("/financer/ar-verification")({
  component: ARVerification,
});

const sections = [
  { title: "Merchant Verification", items: ["KYB complete", "Trade license verified"], body: "Confirms the merchant entity, beneficial owners, and trade license are valid in the jurisdiction of incorporation." },
  { title: "Buyer Verification", items: ["Buyer KYC complete", "Credit score validated"], body: "Validates buyer identity, credit profile, and prior repayment behaviour with rated bureaus." },
  { title: "Invoice Verification", items: ["Invoice authentic", "PO matched"], body: "Cross-references invoice content with the underlying purchase order, contract, and tax filings." },
  { title: "Shipment Verification", items: ["Logistics verified", "Shipment docs valid"], body: "Confirms the bill of lading, AWB, and packing list correspond to a real, in-transit shipment." },
  { title: "Collateral Verification", items: ["AR ownership verified", "Lien check clear"], body: "Confirms the merchant owns the receivable free of prior liens or assignments." },
];

function ARVerification() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="AR Verification" subtitle="Five-pillar verification checklist for every receivable." />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {sections.map((s) => (
          <button key={s.title}
            onClick={() => open({ kind: "info", data: { title: s.title, subtitle: "Verification pillar", body: s.body } })}
            className="text-left rounded-2xl border bg-card shadow-soft p-5 hover:bg-accent/30 transition">
            <h3 className="font-semibold mb-3 text-foreground">{s.title}</h3>
            <ul className="space-y-2 text-sm">
              {s.items.map((it) => (
                <li key={it} className="flex items-center gap-2 text-foreground/80">
                  <Check className="size-4 text-success" /> {it}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>

      <DataTable
        data={arVerifications}
        searchKeys={["id", "merchant"]}
        onRowClick={(r) => open({ kind: "ar", data: r })}
        filters={[{
          key: "status", label: "Status",
          options: ["Verified","Pending","Flagged"].map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "id", header: "AR ID" },
          { key: "merchant", header: "Merchant" },
          { key: "score", header: "Verification Score", render: r => (
            <div className="flex items-center gap-2">
              <div className="h-2 w-24 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-brand-gradient" style={{ width: `${r.score}%` }} />
              </div>
              <span className="text-xs text-muted-foreground">{r.score}/100</span>
            </div>
          ), sortValue: r => r.score },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
        ]}
      />
    </div>
  );
}
