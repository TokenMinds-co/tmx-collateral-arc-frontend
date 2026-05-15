import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { settlements } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";

export const Route = createFileRoute("/financer/settlement")({
  component: SettlementPage,
});

function SettlementPage() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Stablecoin Settlement"
        subtitle="Disburse and reconcile financing across stablecoin and fiat rails."
        actions={<Button className="bg-brand-gradient text-primary-foreground" onClick={() => open({ kind: "info", data: { title: "Disburse Funds", body: "Initiate a stablecoin or wire disbursement to an approved merchant. Configure asset, network, amount, and approval workflow before signing." } })}>Disburse</Button>}
      />
      <DataTable
        data={settlements}
        searchKeys={["id", "merchant", "tx"]}
        onRowClick={(r) => open({ kind: "settlement", data: r })}
        filters={[
          { key: "asset", label: "Asset", options: ["USD","USDC","USDT"].map(v => ({ label: v, value: v })) },
          { key: "network", label: "Network", options: ["Ethereum","Polygon","Base","Wire"].map(v => ({ label: v, value: v })) },
          { key: "status", label: "Status", options: ["Pending","Processing","Confirmed","Failed"].map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "id", header: "Settlement ID" },
          { key: "merchant", header: "Merchant" },
          { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
          { key: "asset", header: "Asset" },
          { key: "network", header: "Network" },
          { key: "tx", header: "Tx Hash", render: r => <code className="text-xs text-muted-foreground">{r.tx}</code> },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "act", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); open({ kind: "settlement", data: r }); }}>Track →</Button> },
        ]}
      />
    </div>
  );
}
