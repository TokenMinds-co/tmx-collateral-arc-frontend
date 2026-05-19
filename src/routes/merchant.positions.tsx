import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { merchantPositions } from "@/lib/mock-data";
import { Layers, TrendingUp, CalendarClock, CheckCircle2 } from "lucide-react";

export const Route = createFileRoute("/merchant/positions")({
  component: Positions,
});

function Positions() {
  const navigate = useNavigate();
  const totalFinanced = merchantPositions.reduce((s, r) => s + r.financed, 0);
  const outstanding = merchantPositions.reduce((s, r) => s + r.outstanding, 0);
  const active = merchantPositions.filter(r => r.status === "Active").length;
  const closed = merchantPositions.filter(r => r.status === "Closed").length;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Capital" title="Financing Positions" subtitle="All financings advanced against your approved collateral." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Total Financed" value={`$${totalFinanced.toLocaleString()}`} hint={`${merchantPositions.length} positions`} icon={<Layers className="size-4" />} />
        <KpiCard label="Outstanding" value={`$${outstanding.toLocaleString()}`} hint="principal due" icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Active" value={String(active)} hint="open positions" icon={<CalendarClock className="size-4" />} />
        <KpiCard label="Closed" value={String(closed)} hint="repaid in full" icon={<CheckCircle2 className="size-4" />} />
      </div>

      <SectionCard title="Open Positions" description="View collateral, outstanding balance, and trigger early repayment.">
        <DataTable
          data={merchantPositions}
          searchKeys={["id", "collateral", "invoice"]}
          filters={[{ key: "status", label: "Status", options: ["Active", "Closed"].map(v => ({ label: v, value: v })) }]}
          columns={[
            { key: "id", header: "Position ID" },
            { key: "collateral", header: "Collateral ID" },
            { key: "financed", header: "Financed", render: r => `$${r.financed.toLocaleString()}`, sortValue: r => r.financed },
            { key: "outstanding", header: "Outstanding", render: r => `$${r.outstanding.toLocaleString()}`, sortValue: r => r.outstanding },
            { key: "interest", header: "Interest", render: r => `$${r.interest.toLocaleString()}` },
            { key: "due", header: "Due Date" },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            { key: "act", header: "", render: r => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs">View Position</Button>
                {r.status === "Active" && (
                  <Button size="sm" className="bg-brand-gradient text-primary-foreground h-7 px-2 text-xs" onClick={() => navigate({ to: "/merchant/repayments" })}>Early Repayment</Button>
                )}
              </div>
            ) },
          ]}
        />
      </SectionCard>
    </div>
  );
}
