import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { escrows } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { ArrowRight } from "lucide-react";

export const Route = createFileRoute("/financer/escrow/")({
  component: Escrow,
});

function Escrow() {
  const { open } = useDetailSheet();
  const navigate = useNavigate();
  const kpis = [
    { label: "Escrow Balance", value: "$1.92M", body: "Total stablecoin and fiat held in active escrow contracts pending buyer repayment.", stats: [["USDC","68%"],["USDT","21%"],["USD","11%"]], breakdown: [["Active contracts","42"],["Avg lock","58 days"],["Networks","Polygon · Base · ETH"],["Multisig","3-of-5"]] },
    { label: "Maturing in 30d", value: "$640K", body: "Escrowed funds scheduled for release within the next 30 days, subject to buyer repayment confirmation.", stats: [["≤7d","$120K"],["8–14d","$210K"],["15–30d","$310K"]], breakdown: [["Contracts","18"],["Avg size","$36K"],["At-risk","$24K"],["Auto-release","94%"]] },
    { label: "Interest Accrued", value: "$48K", body: "Interest earned on funded receivables, accruing daily until distribution at maturity.", stats: [["Tier 1","$22K"],["Tier 2","$18K"],["Tier 3","$8K"]], breakdown: [["Wtd APR","8.7%"],["Daily accrual","$680"],["Distributed (m)","$31K"],["Pending","$48K"]] },
    { label: "Defaulted", value: "$38K", body: "Escrows where the buyer failed to repay by maturity. Insurance claims initiated; recovery process active.", stats: [["Insured","$28K"],["Recovered","$6K"],["Net loss","$4K"]], breakdown: [["Cases","1"],["Avg recovery","94%"],["Loss rate","0.03%"],["Provision","$12K"]] },
  ];
  const flow = [
    { name: "Buyer", body: "Buyer initiates payment per the original invoice terms." },
    { name: "Escrow Smart Contract", body: "Funds settle into the escrow contract on Polygon, locked until release conditions are met." },
    { name: "Principal → Financer", body: "Principal is released to the financer wallet upon confirmation." },
    { name: "Interest payout", body: "Accrued interest is distributed to the financer." },
    { name: "Merchant residual", body: "Any remaining funds (after fees and interest) are forwarded to the merchant." },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Escrow Management" subtitle="Smart-contract escrow lifecycle for funded receivables." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, value: k.value, body: k.body, stats: (k as any).stats, breakdown: (k as any).breakdown } })} className="text-left">
            <KpiCard label={k.label} value={k.value} />
          </button>
        ))}
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <h3 className="font-semibold mb-4">Settlement Flow</h3>
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {flow.map((p, i) => (
            <span key={p.name} className="flex items-center gap-2">
              <button onClick={() => open({ kind: "info", data: { title: p.name, subtitle: "Settlement step", body: p.body } })}
                className="rounded-full border bg-card-muted/60 px-3 py-1.5 text-xs font-medium hover:bg-accent transition">
                {p.name}
              </button>
              {i < flow.length - 1 && <ArrowRight className="size-4 text-muted-foreground" />}
            </span>
          ))}
        </div>
        <p className="text-xs text-muted-foreground mt-3">
          Release condition: <span className="font-medium text-foreground">Buyer repayment confirmed.</span>
        </p>
      </div>

      <DataTable
        data={escrows}
        searchKeys={["id", "merchant", "invoice"]}
        onRowClick={(r) => navigate({ to: "/financer/escrow/$escrowId", params: { escrowId: r.id } })}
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
          { key: "open", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); navigate({ to: "/financer/escrow/$escrowId", params: { escrowId: r.id } }); }}>Open →</Button> },
        ]}
      />
    </div>
  );
}
