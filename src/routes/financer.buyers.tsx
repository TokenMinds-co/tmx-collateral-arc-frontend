import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { buyerProfiles } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/financer/buyers")({
  component: BuyersPage,
});

function BuyersPage() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Buyer Profiles" subtitle="Counterparty credit quality and repayment history." />
      <DataTable
        data={buyerProfiles}
        searchKeys={["name", "country"]}
        onRowClick={(r) => open({ kind: "buyer", data: r })}
        filters={[
          { key: "history", label: "Repayment History", options: ["Excellent","Good","Average"].map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "name", header: "Buyer" },
          { key: "country", header: "Country" },
          { key: "credit", header: "Credit Score" },
          { key: "invoices", header: "Active Invoices", sortValue: r => r.invoices },
          { key: "exposure", header: "Exposure", render: r => `$${r.exposure.toLocaleString()}`, sortValue: r => r.exposure },
          { key: "history", header: "History", render: r => <StatusBadge status={r.history} /> },
          { key: "open", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); open({ kind: "buyer", data: r }); }}>Open →</Button> },
        ]}
      />
    </div>
  );
}
