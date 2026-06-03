import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, KpiCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { settlements } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Globe, ShieldCheck, Building2, Scale, Users } from "lucide-react";

export const Route = createFileRoute("/financer/settlement/")({
  component: SettlementPage,
});

const kpis = [
  { label: "Volume Settled (24h)", value: "$1.42M", body: "Total disbursement and repayment volume processed in the last 24 hours across stablecoin and wire rails.", stats: [["USDC","$890K"],["USDT","$320K"],["USD","$210K"]], breakdown: [["Transactions","48"],["Avg size","$29.6K"],["Success rate","98.2%"],["Avg confirm","42s"]] },
  { label: "In Flight", value: "$92K", body: "Disbursements currently broadcast but not yet finalized on-chain or by correspondent banks.", stats: [["Arc Testnet","$48K"],["Base","$26K"],["Wire","$18K"]], breakdown: [["Pending tx","6"],["Avg wait","18s"],["Stuck >5m","0"],["Reorg risk","Low"]] },
  { label: "Failed (7d)", value: "1", body: "Settlements that reverted or were rejected by the destination. Auto-retry queues active for transient failures.", stats: [["Reverted","1"],["Rejected","0"],["Stalled","0"]], breakdown: [["Failure rate","0.4%"],["Auto-recovered","0"],["Manual review","1"],["MTTR","12 min"]] },
  { label: "Avg Settlement", value: "42 sec", body: "Median time from disbursement instruction to on-chain finality (or wire confirmation for fiat).", stats: [["Arc Testnet","2.1s"],["Base","4.8s"],["Wire","3.2h"]], breakdown: [["P50","42s"],["P95","6.4 min"],["Slowest rail","SWIFT"],["Fastest rail","Base"]] },
];

const railHealth = [
  { name: "Arc Testnet PoS", asset: "USDC", status: "Healthy", gas: "0.0021 MATIC", latency: "2.1s", icon: Globe },
  { name: "Base", asset: "USDC", status: "Healthy", gas: "0.00009 ETH", latency: "4.8s", icon: Globe },
  { name: "Ethereum", asset: "USDT", status: "Congested", gas: "0.0042 ETH", latency: "18s", icon: Globe },
  { name: "SWIFT Wire", asset: "USD", status: "Healthy", gas: "—", latency: "~3h", icon: Building2 },
];

const compliance = [
  { icon: ShieldCheck, label: "AML / Chainalysis", desc: "All wallets risk-scored before disbursement", value: "Avg 4/100", tone: "text-success" },
  { icon: Users, label: "Travel Rule (TRP)", desc: "VASP-to-VASP packets sent on >$1K transfers", value: "100% coverage", tone: "text-success" },
  { icon: Scale, label: "Sanctions", desc: "OFAC, UN, EU, HMT, MAS lists screened in real time", value: "0 hits (30d)", tone: "text-success" },
  { icon: Globe, label: "Jurisdictions", desc: "MAS · FinCEN · BaFin · FCA · ADGM coverage", value: "9 active", tone: "text-foreground" },
];

function SettlementPage() {
  const { open } = useDetailSheet();
  const navigate = useNavigate();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Stablecoin Settlement"
        subtitle="Disburse and reconcile financing across stablecoin and fiat rails."
        actions={<Button className="bg-brand-gradient text-primary-foreground" onClick={() => open({ kind: "info", data: { title: "Disburse Funds", body: "Initiate a stablecoin or wire disbursement to an approved merchant. Configure asset, network, amount, and approval workflow before signing.", stats: [["USDC","Arc Testnet · Base"],["USDT","Ethereum"],["USD","SWIFT Wire"]], breakdown: [["Daily limit","$5M"],["Approvers","3-of-5"],["Avg time","42s"],["Fee","0.09%"]] } })}>Disburse</Button>}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        {kpis.map(k => (
          <button key={k.label} onClick={() => open({ kind: "info", data: { title: k.label, value: k.value, body: k.body, stats: k.stats, breakdown: k.breakdown } })} className="text-left">
            <KpiCard label={k.label} value={k.value} />
          </button>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2 mb-6">
        <div className="rounded-2xl border bg-card shadow-soft p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><Globe className="size-4 text-primary" /> Rail Health</h3>
          <ul className="space-y-3">
            {railHealth.map(r => (
              <li key={r.name} className="flex items-center justify-between gap-3 py-2 border-b border-border/60 last:border-0">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">
                    <r.icon className="size-4 text-primary" />
                  </div>
                  <div className="min-w-0">
                    <div className="font-medium text-sm">{r.name}</div>
                    <div className="text-[11px] text-muted-foreground">{r.asset} · gas {r.gas} · {r.latency}</div>
                  </div>
                </div>
                <StatusBadge status={r.status} />
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-2xl border bg-card shadow-soft p-6">
          <h3 className="font-semibold mb-4 flex items-center gap-2"><ShieldCheck className="size-4 text-primary" /> Compliance Coverage</h3>
          <ul className="space-y-3">
            {compliance.map(c => (
              <li key={c.label} className="flex items-start gap-3 py-2 border-b border-border/60 last:border-0">
                <div className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">
                  <c.icon className="size-4 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <div className="font-medium text-sm">{c.label}</div>
                    <span className={"text-xs font-semibold " + c.tone}>{c.value}</span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">{c.desc}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <DataTable
        data={settlements}
        searchKeys={["id", "merchant", "tx"]}
        onRowClick={(r) => navigate({ to: "/financer/settlement/$settlementId", params: { settlementId: r.id } })}
        filters={[
          { key: "asset", label: "Asset", options: ["USD","USDC","USDT"].map(v => ({ label: v, value: v })) },
          { key: "network", label: "Network", options: ["Ethereum","Arc Testnet","Base","Wire"].map(v => ({ label: v, value: v })) },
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
          { key: "act", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); navigate({ to: "/financer/settlement/$settlementId", params: { settlementId: r.id } }); }}>Track →</Button> },
        ]}
      />
    </div>
  );
}
