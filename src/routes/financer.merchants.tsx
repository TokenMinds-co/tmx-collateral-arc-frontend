import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { financerMerchants } from "@/lib/mock-data";

export const Route = createFileRoute("/financer/merchants")({
  component: () => (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Merchant Pipeline" subtitle="Onboarded merchants, KYC status, and active exposure." />
      <DataTable
        data={financerMerchants}
        searchKeys={["name"]}
        filters={[
          { key: "kyc", label: "KYC", options: ["Verified","Pending"].map(v => ({ label: v, value: v })) },
          { key: "risk", label: "Risk", options: ["Low","Medium","High"].map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "name", header: "Merchant" },
          { key: "kyc", header: "KYC Status", render: r => <StatusBadge status={r.kyc} /> },
          { key: "activeAR", header: "Active AR", sortValue: r => r.activeAR },
          { key: "exposure", header: "Exposure", render: r => `$${r.exposure.toLocaleString()}`, sortValue: r => r.exposure },
          { key: "risk", header: "Risk", render: r => <StatusBadge status={r.risk} /> },
          { key: "open", header: "", render: () => <Button size="sm" variant="ghost">Open →</Button> },
        ]}
      />
    </div>
  ),
});
