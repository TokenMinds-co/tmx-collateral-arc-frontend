import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { useDetailSheet } from "@/components/detail-sheet";
import { ArrowDownToLine, Repeat } from "lucide-react";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

const balances = [
  { asset: "USD", amount: 10000, network: "Wire / ACH", color: "from-emerald-400 to-emerald-600", body: "Fiat balance held with our settlement partner. Withdraw via wire or ACH within 1-2 business days." },
  { asset: "USDC", amount: 45000, network: "Polygon", color: "from-sky-400 to-sky-600", body: "USD Coin held on Polygon. Instant settlement, ~$0.01 gas per transfer." },
  { asset: "USDT", amount: 28000, network: "Ethereum", color: "from-teal-400 to-teal-600", body: "Tether held on Ethereum mainnet. ~30s confirmation, gas variable with network load." },
];

function WalletPage() {
  const { open } = useDetailSheet();
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Wallet" subtitle="Balances across fiat and stablecoin rails." />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {balances.map(b => (
          <div key={b.asset} className="rounded-2xl bg-card border shadow-soft overflow-hidden">
            <div className={`h-2 bg-gradient-to-r ${b.color}`} />
            <button onClick={() => open({ kind: "info", data: { title: `${b.asset} Wallet`, subtitle: `$${b.amount.toLocaleString()} on ${b.network}`, body: b.body } })}
              className="w-full text-left p-5 hover:bg-accent/20 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wide text-muted-foreground font-medium">{b.asset}</span>
                <span className="text-[11px] text-muted-foreground">{b.network}</span>
              </div>
              <div className="mt-2 text-3xl font-bold">${b.amount.toLocaleString()}</div>
            </button>
            <div className="px-5 pb-5 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1"
                onClick={() => open({ kind: "info", data: { title: `Withdraw ${b.asset}`, subtitle: b.network, body: "Initiate a withdrawal to your linked bank account or external wallet. Subject to compliance review and daily limits." } })}>
                <ArrowDownToLine className="size-4 mr-1" /> Withdraw
              </Button>
              <Button size="sm" className="flex-1 bg-brand-gradient text-primary-foreground"
                onClick={() => open({ kind: "info", data: { title: `Repay using ${b.asset}`, subtitle: b.network, body: "Apply this balance to an outstanding financing. The smart-contract escrow allocates principal first, then interest, then any residual." } })}>
                <Repeat className="size-4 mr-1" /> Repay
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl bg-card border shadow-soft p-6">
        <h3 className="font-semibold mb-1">Settlement Rails</h3>
        <p className="text-sm text-muted-foreground">
          Disbursements arrive into your wallet within minutes on stablecoin rails (USDC/USDT) or 1–2 business days for USD wires.
        </p>
      </div>
    </div>
  );
}
