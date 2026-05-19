import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { merchantRepayments } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/merchant/repayments")({
  component: RepaymentsPage,
});

function RepaymentsPage() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Settle Early" title="Early Repayment" subtitle="Repay financings ahead of maturity. Supports partial and full repayment." />
      <DataTable
        data={merchantRepayments}
        searchKeys={["id"]}
        onRowClick={(r) => open({ kind: "repayment", data: r })}
        filters={[{
          key: "status", label: "Status",
          options: ["Upcoming","Due","Overdue","Completed"].map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "id", header: "Financing ID" },
          { key: "principal", header: "Principal", render: r => `$${r.principal.toLocaleString()}`, sortValue: r => r.principal },
          { key: "interest", header: "Interest", render: r => `$${r.interest.toLocaleString()}`, sortValue: r => r.interest },
          { key: "total", header: "Total Due", render: r => `$${r.total.toLocaleString()}`, sortValue: r => r.total },
          { key: "due", header: "Due Date" },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "act", header: "", render: r => r.status !== "Completed" ? (
            <Button size="sm" variant="outline" onClick={(e) => { e.stopPropagation(); open({ kind: "repayment", data: r }); }}>Early Repayment</Button>
          ) : null },
        ]}
      />
    </div>
  );
}
