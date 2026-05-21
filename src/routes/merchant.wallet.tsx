import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { ArrowDownLeft, ArrowUpRight, Wallet as WalletIcon, Copy, Check, ExternalLink } from "lucide-react";
import { useState } from "react";
import { useWallet, useTransactionsForMerchant } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function WalletPage() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;
  const { data: wallet, isLoading: wLoading } = useWallet(merchantId ?? "");
  const { data: txs = [], isLoading: txLoading } = useTransactionsForMerchant(merchantId);
  const [copied, setCopied] = useState(false);

  function copy(addr: string) {
    navigator.clipboard?.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("Address copied");
  }

  const inbound = txs.filter(t => t.tx_type === "Financing Sent to Merchant");
  const totalReceived = inbound.reduce((s, t) => s + Number(t.amount), 0);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Settlement · Treasury"
        title="Wallet"
        subtitle="Stablecoin wallet receiving financing from the financier. All movements are on-chain and traceable."
      />

      {/* Primary wallet card */}
      <div className="rounded-2xl bg-brand-gradient text-white p-5 sm:p-7 mb-6 shadow-elevated relative overflow-hidden">
        <div className="absolute -top-24 -right-24 size-60 rounded-full bg-white/15 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider opacity-80 font-semibold">Available Balance</div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight mt-1">
              {wLoading ? "…" : fmt(Number(wallet?.balance ?? 0))}
            </div>
            <div className="text-xs mt-1 opacity-80">{wallet?.stablecoin ?? "USDC"} · {wallet?.network ?? "Polygon"}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider opacity-80 font-semibold">Wallet Address</div>
            {wallet?.wallet_address ? (
              <button onClick={() => copy(wallet.wallet_address)}
                className="mt-1 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 rounded-lg px-3 py-2 font-mono text-xs">
                <span className="truncate max-w-[280px]">{wallet.wallet_address}</span>
                {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
              </button>
            ) : <div className="text-xs opacity-70 mt-1">No wallet provisioned</div>}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Financing Received" value={fmt(totalReceived)} hint={`${inbound.length} transfers`} icon={<ArrowDownLeft className="size-4" />} />
        <KpiCard label="Total Movements" value={String(txs.length)} hint="lifetime" icon={<WalletIcon className="size-4" />} />
        <KpiCard label="Inbound" value={String(inbound.length)} hint="from financier" icon={<ArrowDownLeft className="size-4" />} />
        <KpiCard label="Outbound" value="0" hint="auto-routed via escrow" icon={<ArrowUpRight className="size-4" />} />
      </div>

      <SectionCard title="Transactions" description="All on-chain transactions linked to your receivables. Incoming financing arrives here.">
        {txLoading ? (
          <div className="text-sm text-muted-foreground py-4">Loading…</div>
        ) : txs.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 text-center">
            No transactions yet. They'll appear here as soon as the financier sends financing or the escrow settles.
          </div>
        ) : (
          <div className="-mx-2 overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground border-b">
                  <th className="px-2 py-2">Type</th>
                  <th className="px-2 py-2">Reference</th>
                  <th className="px-2 py-2 text-right">Amount</th>
                  <th className="px-2 py-2">Network</th>
                  <th className="px-2 py-2">Hash</th>
                  <th className="px-2 py-2">Status</th>
                </tr>
              </thead>
              <tbody>
                {txs.map((t: any) => {
                  const inboundRow = t.tx_type === "Financing Sent to Merchant";
                  const openDetail = () => navigate({ to: "/merchant/transactions/$txId", params: { txId: t.tx_number } });
                  return (
                    <tr key={t.id} onClick={openDetail} className="border-b last:border-0 hover:bg-muted/40 cursor-pointer transition">
                      <td className="px-2 py-2.5">
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                          <span className={`size-6 rounded-md grid place-items-center ${inboundRow ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                            {inboundRow ? <ArrowDownLeft className="size-3" /> : <ArrowUpRight className="size-3" />}
                          </span>
                          {t.tx_type}
                        </span>
                      </td>
                      <td className="px-2 py-2.5 text-xs">
                        <div className="font-mono text-[11px]">{t.tx_number}</div>
                        <div className="text-muted-foreground">{t.ar?.ar_number ?? "—"}</div>
                      </td>
                      <td className={`px-2 py-2.5 text-right font-semibold ${inboundRow ? "text-success" : ""}`}>
                        {inboundRow ? "+" : ""}{fmt(Number(t.amount))}
                      </td>
                      <td className="px-2 py-2.5 text-xs">{t.network ?? "—"}</td>
                      <td className="px-2 py-2.5">
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] text-muted-foreground">
                          {t.tx_hash.slice(0, 8)}…{t.tx_hash.slice(-4)}
                        </span>
                      </td>
                      <td className="px-2 py-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <StatusBadge status={t.status} />
                          <ExternalLink className="size-3 text-muted-foreground" />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>
    </div>
  );
}
