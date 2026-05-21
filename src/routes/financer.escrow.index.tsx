import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Copy, Check, Activity, Coins, Clock, CalendarClock, Send, ExternalLink } from "lucide-react";
import { useEscrowList } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/escrow/")({
  component: EscrowList,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function EscrowList() {
  const navigate = useNavigate();
  const { data: rows = [], isLoading } = useEscrowList();
  const [copied, setCopied] = useState<string | null>(null);

  function copy(addr: string) { navigator.clipboard?.writeText(addr); setCopied(addr); setTimeout(() => setCopied(null), 1500); }

  const active = rows.filter((r: any) => !["Released","Closed"].includes(r.escrow_status)).length;
  const waitingFunding = rows.filter((r: any) => ["Created","Shared"].includes(r.escrow_status)).length;
  const awaitingPayment = rows.filter((r: any) => ["Funded","Financed"].includes(r.escrow_status)).length;
  const released = rows.filter((r: any) => r.escrow_status === "Released").reduce((s: number, r: any) => s + Number(r.buyer_funded_amount ?? 0), 0);
  const totalLocked = rows.reduce((s: number, r: any) => s + Number(r.buyer_funded_amount ?? 0), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto">
      <PageHeader
        eyebrow="On-chain Monitoring"
        title="Escrow Management"
        subtitle="Read-only view of all escrows. Lifecycle actions happen in the AR Pipeline detail page."
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-5 mb-6">
        <KpiCard label="Total Locked" value={fmt(totalLocked)} hint="across all escrows" icon={<Coins className="size-4" />} />
        <KpiCard label="Active" value={String(active)} hint="not yet settled" icon={<Activity className="size-4" />} />
        <KpiCard label="Awaiting Buyer Funding" value={String(waitingFunding)} hint="Created / Shared" icon={<Clock className="size-4" />} />
        <KpiCard label="Funded / Financed" value={String(awaitingPayment)} hint="capital in flight" icon={<CalendarClock className="size-4" />} />
        <KpiCard label="Released" value={fmt(released)} hint="settled lifetime" icon={<Send className="size-4" />} />
      </div>

      <SectionCard title="Escrow Accounts" description="Tap any row to view full lifecycle details.">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : (
          <DataTable
            data={rows}
            searchKeys={["escrow_number", "wallet_address"]}
            onRowClick={(r: any) => navigate({ to: "/financer/escrow/$escrowId", params: { escrowId: r.escrow_number } })}
            filters={[{
              key: "escrow_status", label: "Status",
              options: ["Created","Shared","Funded","Financed","Released","Closed"].map(v => ({ label: v, value: v })),
            }]}
            columns={[
              { key: "escrow_number", header: "Escrow ID" },
              { key: "ar", header: "AR · Buyer", render: (r: any) => (
                <div className="text-xs">
                  <div className="font-mono">{r.accounts_receivable?.ar_number ?? "—"}</div>
                  <div className="text-muted-foreground">{r.accounts_receivable?.buyer_name ?? "—"}</div>
                </div>
              ) },
              { key: "buyer_funded_amount", header: "Buyer Funded", render: (r: any) => fmt(Number(r.buyer_funded_amount ?? 0)), sortValue: (r: any) => Number(r.buyer_funded_amount ?? 0) },
              { key: "financed_amount", header: "Financed", render: (r: any) => fmt(Number(r.financed_amount ?? 0)) },
              { key: "wallet_address", header: "Wallet", render: (r: any) => (
                <button onClick={(e) => { e.stopPropagation(); copy(r.wallet_address); }} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground">
                  {r.wallet_address.slice(0, 6)}…{r.wallet_address.slice(-4)}
                  {copied === r.wallet_address ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
                </button>
              ) },
              { key: "network", header: "Network", render: (r: any) => <span className="text-xs">{r.network} · {r.stablecoin}</span> },
              { key: "escrow_status", header: "Status", render: (r: any) => <StatusBadge status={r.escrow_status} /> },
              { key: "act", header: "", render: (r: any) => (
                <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                  {r.accounts_receivable?.ar_number && (
                    <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"
                      onClick={() => navigate({ to: "/financer/pipeline/$arId", params: { arId: r.accounts_receivable.ar_number } })}>
                      Pipeline <ExternalLink className="size-3 ml-1" />
                    </Button>
                  )}
                </div>
              ) },
            ]}
          />
        )}
      </SectionCard>
    </div>
  );
}
