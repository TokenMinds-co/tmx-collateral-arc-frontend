import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { escrows } from "@/lib/mock-data";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/financer/escrow")({
  component: Escrow,
});

function Escrow() {
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Escrow Management" subtitle="Smart-contract escrow lifecycle for funded receivables." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Escrow Balance" value="$1.92M" />
        <KpiCard label="Maturing in 30d" value="$640K" />
        <KpiCard label="Interest Accrued" value="$48K" />
        <KpiCard label="Defaulted" value="$38K" />
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <h3 className="font-semibold mb-4">Settlement Flow</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <Pill>Buyer</Pill><ArrowRight className="size-4 text-muted-foreground" />
          <Pill>Escrow Smart Contract</Pill><ArrowRight className="size-4 text-muted-foreground" />
          <Pill>Principal → Financer</Pill><ArrowRight className="size-4 text-muted-foreground" />
          <Pill>Interest payout</Pill><ArrowRight className="size-4 text-muted-foreground" />
          <Pill>Merchant residual</Pill>
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Release condition: <span className="font-medium text-foreground">Buyer repayment confirmed.</span>
        </p>
      </div>

      <DataTable
        data={escrows}
        searchKeys={["id", "merchant", "invoice"]}
        filters={[{
          key: "status", label: "Status",
          options: ["Funded","Locked","Released","Defaulted"].map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "id", header: "Escrow ID" },
          { key: "merchant", header: "Merchant" },
          { key: "invoice", header: "Invoice" },
          { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "open", header: "", render: () => <Button size="sm" variant="ghost">Open →</Button> },
        ]}
      />
    </div>
  );
}

function Pill({ children }: { children: React.ReactNode }) {
  return <span className="rounded-full border bg-card-muted/60 px-3 py-1.5 text-xs font-medium">{children}</span>;
}
