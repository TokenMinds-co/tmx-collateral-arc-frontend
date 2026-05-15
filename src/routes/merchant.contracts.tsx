import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { merchantContracts } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/merchant/contracts")({
  component: ContractsPage,
});

function ContractsPage() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Contracts" subtitle="Pledge and financing agreements signed across your receivables." />
      <DataTable
        data={merchantContracts}
        searchKeys={["id", "invoice"]}
        onRowClick={(r) => open({ kind: "contract", data: r })}
        filters={[
          { key: "type", label: "Type", options: ["Pledge Agreement","Financing Agreement"].map(v => ({ label: v, value: v })) },
          { key: "status", label: "Status", options: ["pending","signed","active","completed"].map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "id", header: "Contract ID" },
          { key: "type", header: "Type" },
          { key: "invoice", header: "Invoice" },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "signed", header: "Signed Date" },
        ]}
      />
    </div>
  );
}
