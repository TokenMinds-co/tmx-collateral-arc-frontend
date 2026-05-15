import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { arVerifications } from "@/lib/mock-data";
import { Check } from "lucide-react";

export const Route = createFileRoute("/financer/ar-verification")({
  component: ARVerification,
});

const sections = [
  { title: "Merchant Verification", items: ["KYB complete", "Trade license verified"] },
  { title: "Buyer Verification", items: ["Buyer KYC complete", "Credit score validated"] },
  { title: "Invoice Verification", items: ["Invoice authentic", "PO matched"] },
  { title: "Shipment Verification", items: ["Logistics verified", "Shipment docs valid"] },
  { title: "Collateral Verification", items: ["AR ownership verified", "Lien check clear"] },
];

function ARVerification() {
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="AR Verification" subtitle="Five-pillar verification checklist for every receivable." />

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
        {sections.map((s) => (
          <div key={s.title} className="rounded-2xl border bg-card shadow-soft p-5">
            <h3 className="font-semibold mb-3 text-foreground">{s.title}</h3>
            <ul className="space-y-2 text-sm">
              {s.items.map((it) => (
                <li key={it} className="flex items-center gap-2 text-foreground/80">
                  <Check className="size-4 text-success" /> {it}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <DataTable
        data={arVerifications}
        searchKeys={["id", "merchant"]}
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
