import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, SectionCard, KpiCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { merchantEscrowAccounts } from "@/lib/mock-data";
import { Copy, Check, Lock, Send, Banknote, Clock } from "lucide-react";

export const Route = createFileRoute("/merchant/escrow")({
  component: MerchantEscrow,
});

function MerchantEscrow() {
  const [copied, setCopied] = useState<string | null>(null);
  function copy(addr: string) { navigator.clipboard?.writeText(addr); setCopied(addr); setTimeout(() => setCopied(null), 1500); }

  const funded = merchantEscrowAccounts.filter(e => e.funding === "Funded").length;
  const waiting = merchantEscrowAccounts.filter(e => e.funding === "Waiting for Funding").length;
  const released = merchantEscrowAccounts.filter(e => e.release === "Released").length;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="On-chain Collateral"
        title="Escrow Accounts"
        subtitle="Smart-contract escrows assigned by your financier. Share the wallet address with your buyer so they can fund the contract."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Active Escrows" value={String(merchantEscrowAccounts.length)} hint="assigned by financier" icon={<Lock className="size-4" />} />
        <KpiCard label="Funded" value={String(funded)} hint="ready for buyer payment" icon={<Banknote className="size-4" />} />
        <KpiCard label="Awaiting Funding" value={String(waiting)} hint="contract deployed" icon={<Clock className="size-4" />} />
        <KpiCard label="Released" value={String(released)} hint="settled this period" icon={<Send className="size-4" />} />
      </div>

      <SectionCard title="Your Escrow Accounts" description="Each row maps to a financed invoice. Copy the wallet address and send it to the buyer.">
        <DataTable
          data={merchantEscrowAccounts}
          searchKeys={["id", "buyer", "invoice", "wallet"]}
          filters={[{
            key: "funding", label: "Funding",
            options: ["Smart Contract Created", "Waiting for Funding", "Funded"].map(v => ({ label: v, value: v })),
          }]}
          columns={[
            { key: "id", header: "Escrow ID" },
            { key: "invoice", header: "Invoice" },
            { key: "buyer", header: "Buyer Assigned" },
            { key: "wallet", header: "Wallet Address", render: r => (
              <button onClick={() => copy(r.wallet)} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-foreground hover:text-primary">
                {r.wallet.slice(0, 10)}…{r.wallet.slice(-6)}
                {copied === r.wallet ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
              </button>
            ) },
            { key: "network", header: "Network", render: r => <span className="text-xs">{r.network}</span> },
            { key: "funding", header: "Funding", render: r => <StatusBadge status={r.funding} /> },
            { key: "payment", header: "Payment", render: r => <StatusBadge status={r.payment} /> },
            { key: "release", header: "Release", render: r => <StatusBadge status={r.release} /> },
            { key: "act", header: "", render: r => (
              <div className="flex justify-end gap-1">
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => copy(r.wallet)}>
                  {copied === r.wallet ? <><Check className="size-3 mr-1" /> Copied</> : <><Copy className="size-3 mr-1" /> Copy Address</>}
                </Button>
              </div>
            ) },
          ]}
        />
      </SectionCard>

      <div className="mt-6 rounded-2xl border bg-card-muted/40 p-5 text-sm">
        <div className="font-medium text-foreground mb-1">How buyer funding works</div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Send your buyer the escrow wallet address and the asset/network expected (e.g. USDC on Polygon).
          When the buyer transfers the invoice amount to that address, the smart contract validates the payment,
          releases the principal and interest to the financier, and forwards your residual share to your wallet automatically.
        </p>
      </div>
    </div>
  );
}
