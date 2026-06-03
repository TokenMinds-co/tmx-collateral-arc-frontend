import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, SectionCard, KpiCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Copy, Check, Lock, Send, Banknote, Clock, ArrowRight } from "lucide-react";
import { useEscrowsForMerchant } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";

export const Route = createFileRoute("/merchant/escrow/")({
  component: MerchantEscrow,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function MerchantEscrow() {
  const session = getSession();
  const { data: escrows = [], isLoading } = useEscrowsForMerchant(session?.userId);
  const [copied, setCopied] = useState<string | null>(null);
  function copy(addr: string) { navigator.clipboard?.writeText(addr); setCopied(addr); setTimeout(() => setCopied(null), 1500); }

  const funded = escrows.filter(e => ["Funded","Financed"].includes(e.escrow_status)).length;
  const waiting = escrows.filter(e => ["Created","Shared"].includes(e.escrow_status)).length;
  const released = escrows.filter(e => e.escrow_status === "Released").length;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="On-chain Collateral"
        title="Escrow Accounts"
        subtitle="Smart-contract escrows assigned by your financier. Share the wallet address with your buyer so they can fund the contract."
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
        <KpiCard label="Total Escrows" value={String(escrows.length)} hint="assigned to your ARs" icon={<Lock className="size-4" />} />
        <KpiCard label="Funded" value={String(funded)} hint="buyer paid in" icon={<Banknote className="size-4" />} />
        <KpiCard label="Awaiting Buyer Funding" value={String(waiting)} hint="share wallet to buyer" icon={<Clock className="size-4" />} />
        <KpiCard label="Released" value={String(released)} hint="settled" icon={<Send className="size-4" />} />
      </div>

      <SectionCard title="Your Escrow Accounts" description="Tap any wallet address to copy it and forward to your buyer.">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : escrows.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">No escrows have been created for your receivables yet.</div>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <ul className="space-y-2 px-2 min-w-[640px]">
              {escrows.map((e: any) => (
                <li key={e.id} className="rounded-xl border bg-card p-3 sm:p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 mb-2">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-muted-foreground">{e.escrow_number}</div>
                      <div className="font-semibold text-sm">{e.ar?.buyer_name ?? "Buyer"}</div>
                      <div className="text-[11px] text-muted-foreground">{e.ar?.ar_number} · {e.stablecoin} · {e.network}</div>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={e.escrow_status} />
                      <div className="text-sm font-semibold">{fmt(Number(e.ar?.financing_amount ?? 0))}</div>
                    </div>
                  </div>
                  <button onClick={() => copy(e.wallet_address)}
                    className="w-full text-left flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 hover:bg-muted/60 transition">
                    <span className="font-mono text-[11px] truncate">{e.wallet_address}</span>
                    {copied === e.wallet_address ? <Check className="size-3.5 text-success shrink-0" /> : <Copy className="size-3.5 text-muted-foreground shrink-0" />}
                  </button>
                  {e.ar?.ar_number && (
                    <div className="mt-2 flex justify-end">
                      <Button asChild size="sm" variant="ghost" className="text-xs h-7">
                        <Link to="/merchant/escrow/$escrowId" params={{ escrowId: e.escrow_number }}>
                          View lifecycle <ArrowRight className="size-3 ml-1" />
                        </Link>
                      </Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
      </SectionCard>

      <div className="mt-6 rounded-2xl border bg-card-muted/40 p-4 sm:p-5 text-sm">
        <div className="font-medium text-foreground mb-1">How buyer funding works</div>
        <p className="text-muted-foreground text-xs leading-relaxed">
          Send your buyer the escrow wallet address and the asset/network expected (e.g. USDC on Arc Testnet). When the buyer
          transfers the invoice amount, the smart contract validates the payment and the financier is automatically
          notified to send financing to your wallet.
        </p>
      </div>
    </div>
  );
}
