import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { useDetailSheet } from "@/components/detail-sheet";
import { ArrowDownToLine, Repeat, ArrowUpRight, ArrowDownLeft, ExternalLink, Wallet as WalletIcon, Zap, Globe } from "lucide-react";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

const balances = [
  { asset: "USD", amount: 10000, network: "Wire / ACH", color: "from-emerald-400 to-emerald-600", body: "Fiat balance held with our settlement partner. Withdraw via wire or ACH within 1-2 business days.", gas: "—", time: "1-2 days" },
  { asset: "USDC", amount: 45000, network: "Polygon", color: "from-sky-400 to-sky-600", body: "USD Coin held on Polygon. Instant settlement, ~$0.01 gas per transfer.", gas: "$0.01", time: "~3s" },
  { asset: "USDT", amount: 28000, network: "Ethereum", color: "from-teal-400 to-teal-600", body: "Tether on Ethereum mainnet. ~30s confirmation, gas variable with network load.", gas: "$2.40", time: "~30s" },
];

const transactions = [
  { id: "TX-9921", type: "Inbound", desc: "Disbursement · INV-10025", amount: 110000, asset: "USDC", network: "Polygon", date: "Jun 02, 2026 · 09:14", status: "Confirmed" },
  { id: "TX-9920", type: "Outbound", desc: "Repayment · FIN-770", amount: -40950, asset: "USDC", network: "Polygon", date: "May 22, 2026 · 14:02", status: "Confirmed" },
  { id: "TX-9918", type: "Inbound", desc: "Disbursement · INV-10021", amount: 75000, asset: "USDC", network: "Polygon", date: "May 30, 2026 · 11:32", status: "Confirmed" },
  { id: "TX-9917", type: "Outbound", desc: "Withdraw to bank", amount: -25000, asset: "USD", network: "Wire", date: "May 27, 2026 · 16:18", status: "Pending" },
  { id: "TX-9914", type: "Inbound", desc: "Disbursement · INV-10026", amount: 40000, asset: "USDT", network: "Ethereum", date: "Apr 18, 2026 · 08:55", status: "Confirmed" },
];

const networks = [
  { name: "Polygon", asset: "USDC", status: "Operational", gas: "0.0021 MATIC", time: "~3s" },
  { name: "Ethereum", asset: "USDT", status: "Operational", gas: "12 gwei", time: "~30s" },
  { name: "Base", asset: "USDC", status: "Operational", gas: "0.0001 ETH", time: "~2s" },
  { name: "Wire/ACH", asset: "USD", status: "Operational", gas: "—", time: "1-2 days" },
];

function fmt(n: number) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString(); }

function WalletPage() {
  const { open } = useDetailSheet();
  const total = balances.reduce((s, b) => s + b.amount, 0);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Treasury" title="Wallet" subtitle="Balances, network status, and transaction history across fiat and stablecoin rails." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Total Liquidity" value={fmt(total)} hint="Across 3 assets" icon={<WalletIcon className="size-4" />} trend={{ value: "8.2%", positive: true }} />
        <KpiCard label="Inbound (30d)" value="$225K" hint="3 disbursements" icon={<ArrowDownLeft className="size-4" />} trend={{ value: "12%", positive: true }} />
        <KpiCard label="Outbound (30d)" value="$66K" hint="Repayments + withdrawals" icon={<ArrowUpRight className="size-4" />} />
        <KpiCard label="Avg Settlement" value="~3s" hint="On Polygon rails" icon={<Zap className="size-4" />} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {balances.map(b => (
          <div key={b.asset} className="rounded-2xl bg-card border shadow-soft overflow-hidden hover:shadow-elevated transition-shadow">
            <div className={`h-1.5 bg-gradient-to-r ${b.color}`} />
            <button onClick={() => open({ kind: "info", data: { title: `${b.asset} Wallet`, subtitle: `${fmt(b.amount)} on ${b.network}`, body: b.body } })}
              className="w-full text-left p-5 hover:bg-accent/20 transition">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{b.asset}</span>
                <span className="text-[11px] text-muted-foreground flex items-center gap-1"><Globe className="size-3" /> {b.network}</span>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight">{fmt(b.amount)}</div>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                <span>Gas {b.gas}</span>
                <span>·</span>
                <span>Settle {b.time}</span>
              </div>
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

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2">
          <SectionCard title="Recent Transactions" description="Last 30 days of wallet activity">
            <div className="divide-y divide-border">
              {transactions.map(t => (
                <button key={t.id} onClick={() => open({ kind: "info", data: { title: `${t.id} · ${t.desc}`, subtitle: `${t.network} · ${t.asset}`, body: `Amount: ${fmt(t.amount)} · ${t.date} · Status: ${t.status}` } })}
                  className="w-full flex items-center gap-3 py-3 first:pt-0 last:pb-0 text-left hover:bg-accent/30 -mx-2 px-2 rounded-md transition">
                  <div className={`size-9 rounded-lg grid place-items-center shrink-0 ${t.amount > 0 ? "bg-success/15 text-success" : "bg-destructive/10 text-destructive"}`}>
                    {t.amount > 0 ? <ArrowDownLeft className="size-4" /> : <ArrowUpRight className="size-4" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-medium text-foreground text-sm truncate">{t.desc}</div>
                    <div className="text-xs text-muted-foreground">{t.date} · {t.network}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className={`text-sm font-semibold ${t.amount > 0 ? "text-success" : "text-foreground"}`}>{fmt(t.amount)} <span className="text-[10px] text-muted-foreground">{t.asset}</span></div>
                    <StatusBadge status={t.status} />
                  </div>
                </button>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Network Status">
            <ul className="space-y-3 text-sm">
              {networks.map(n => (
                <li key={n.name} className="flex items-center justify-between gap-2">
                  <div>
                    <div className="font-medium text-foreground">{n.name}</div>
                    <div className="text-[11px] text-muted-foreground">{n.asset} · gas {n.gas}</div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="size-2 rounded-full bg-success animate-pulse" />
                    <span className="text-xs text-muted-foreground">{n.time}</span>
                  </div>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Linked Accounts">
            <ul className="space-y-2 text-sm">
              <li className="flex justify-between"><span className="text-foreground/90">Bank · DBS Singapore</span><span className="text-muted-foreground font-mono">··3421</span></li>
              <li className="flex justify-between"><span className="text-foreground/90">USDC Wallet</span><span className="text-muted-foreground font-mono">0x4f2a…91cd</span></li>
              <li className="flex justify-between"><span className="text-foreground/90">USDT Wallet</span><span className="text-muted-foreground font-mono">0x71be…8a0f</span></li>
            </ul>
            <Button size="sm" variant="outline" className="w-full mt-3">Manage Accounts</Button>
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Settlement Rails" description="How disbursements arrive">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <RailCard title="Stablecoin (USDC)" detail="Polygon · ~3 seconds · ~$0.01 gas" />
          <RailCard title="Stablecoin (USDT)" detail="Ethereum · ~30 seconds · variable gas" />
          <RailCard title="Wire / ACH (USD)" detail="Settlement partner · 1–2 business days" />
        </div>
      </SectionCard>
    </div>
  );
}

function RailCard({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-xl border bg-card-muted/40 p-4">
      <div className="font-semibold text-foreground flex items-center gap-2"><ExternalLink className="size-3.5 text-primary" /> {title}</div>
      <div className="text-xs text-muted-foreground mt-1">{detail}</div>
    </div>
  );
}
