import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { riskAlerts } from "@/lib/mock-data";

export const Route = createFileRoute("/financer/risk")({
  component: () => (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Risk Alerts" subtitle="Overdue repayments, shipment delays, buyer downgrades, and concentration." />
      <DataTable
        data={riskAlerts}
        searchKeys={["alert", "merchant"]}
        filters={[{
          key: "severity", label: "Severity",
          options: ["High","Medium","Low"].map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "alert", header: "Alert" },
          { key: "merchant", header: "Merchant" },
          { key: "severity", header: "Severity", render: r => <StatusBadge status={r.severity} /> },
          { key: "act", header: "", render: () => <Button size="sm" variant="outline">Take Action</Button> },
        ]}
      />
    </div>
  ),
});
