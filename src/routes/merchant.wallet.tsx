import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useDetailSheet } from "@/components/detail-sheet";
import { merchantRepayments } from "@/lib/mock-data";
import { ArrowDownToLine, Repeat, ArrowUpRight, ArrowDownLeft, ExternalLink, Wallet as WalletIcon, Zap, Globe, CheckCircle2, Loader2, AlertTriangle } from "lucide-react";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

const balances = [
  { asset: "USDC", amount: 45000, network: "Polygon", color: "from-sky-400 to-sky-600", body: "USDC on Polygon. Instant settlement, ~$0.01 gas per transfer.", gas: "$0.01", time: "~3s" },
  { asset: "USDT", amount: 28000, network: "Ethereum", color: "from-teal-400 to-teal-600", body: "USDT on Ethereum mainnet. ~30s confirmation, gas variable.", gas: "$2.40", time: "~30s" },
  { asset: "USDC", amount: 18500, network: "Base", color: "from-indigo-400 to-indigo-600", body: "USDC on Base. Sub-3s settlement with minimal gas overhead.", gas: "$0.001", time: "~2s" },
];

const transactions = [
  { id: "TX-9921", type: "Inbound", desc: "Disbursement · INV-10025", amount: 110000, asset: "USDC", network: "Polygon", date: "Jun 02, 2026 · 09:14", status: "Confirmed" },
  { id: "TX-9920", type: "Outbound", desc: "Repayment · FIN-770", amount: -40950, asset: "USDC", network: "Polygon", date: "May 22, 2026 · 14:02", status: "Confirmed" },
  { id: "TX-9918", type: "Inbound", desc: "Disbursement · INV-10021", amount: 75000, asset: "USDC", network: "Polygon", date: "May 30, 2026 · 11:32", status: "Confirmed" },
  { id: "TX-9917", type: "Outbound", desc: "Swap USDT → USDC", amount: -25000, asset: "USDT", network: "Ethereum", date: "May 27, 2026 · 16:18", status: "Confirmed" },
  { id: "TX-9914", type: "Inbound", desc: "Disbursement · INV-10026", amount: 40000, asset: "USDT", network: "Ethereum", date: "Apr 18, 2026 · 08:55", status: "Confirmed" },
];

const networks = [
  { name: "Polygon", asset: "USDC", status: "Operational", gas: "0.0021 MATIC", time: "~3s" },
  { name: "Ethereum", asset: "USDT", status: "Operational", gas: "12 gwei", time: "~30s" },
  { name: "Base", asset: "USDC", status: "Operational", gas: "0.0001 ETH", time: "~2s" },
];

const linkedAccounts = [
  { kind: "Wallet", label: "USDC Wallet (Polygon)", ref: "0x4f2a…91cd" },
  { kind: "Wallet", label: "USDT Wallet (Ethereum)", ref: "0x71be…8a0f" },
  { kind: "Wallet", label: "USDC Wallet (Base)", ref: "0x9c1d…4e22" },
];

function fmt(n: number) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString(); }

type FlowStage = "form" | "review" | "processing" | "done";

function WalletPage() {
  const { open } = useDetailSheet();
  const total = balances.reduce((s, b) => s + b.amount, 0);

  // Withdraw state
  const [wOpen, setWOpen] = useState(false);
  const [wAsset, setWAsset] = useState(balances[1]);
  const [wAmount, setWAmount] = useState("10000");
  const [wDest, setWDest] = useState(linkedAccounts[0].label);
  const [wStage, setWStage] = useState<FlowStage>("form");

  // Repay state
  const [rOpen, setROpen] = useState(false);
  const [rAsset, setRAsset] = useState(balances[1]);
  const [rFin, setRFin] = useState(merchantRepayments.find(x => x.status !== "Completed")?.id ?? merchantRepayments[0].id);
  const [rStage, setRStage] = useState<FlowStage>("form");
  const finObj = merchantRepayments.find(x => x.id === rFin)!;

  function startWithdraw(asset: typeof balances[number]) { setWAsset(asset); setWAmount(String(Math.min(asset.amount, 10000))); setWStage("form"); setWOpen(true); }
  function startRepay(asset: typeof balances[number]) { setRAsset(asset); setRStage("form"); setROpen(true); }

  function advance(stage: FlowStage, setter: (s: FlowStage) => void) {
    setter(stage);
    if (stage === "processing") setTimeout(() => setter("done"), 1400);
  }

  const wAmtNum = parseFloat(wAmount.replace(/[^0-9.]/g, "")) || 0;
  const wFee = 0.5;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Treasury"
        title="Wallet"
        subtitle="MPC treasury wallet: receive, send, fund escrow, withdraw, transfer, and earn yield on idle balances."
        actions={
          <>
            <Button size="sm" className="bg-brand-gradient text-primary-foreground"><ArrowDownLeft className="size-4 mr-1" /> Add Balance</Button>
            <Button size="sm" variant="outline" onClick={() => startWithdraw(balances[0])}><ArrowUpRight className="size-4 mr-1" /> Withdraw</Button>
            <Button size="sm" variant="outline"><Repeat className="size-4 mr-1" /> Transfer</Button>
            <Button size="sm" variant="outline"><Zap className="size-4 mr-1" /> Fund Escrow</Button>
            <Button size="sm" variant="outline"><Globe className="size-4 mr-1" /> Yield</Button>
          </>
        }
      />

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
                <span>Gas {b.gas}</span><span>·</span><span>Settle {b.time}</span>
              </div>
            </button>
            <div className="px-5 pb-5 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => startWithdraw(b)}>
                <ArrowDownToLine className="size-4 mr-1" /> Withdraw
              </Button>
              <Button size="sm" className="flex-1 bg-brand-gradient text-primary-foreground" onClick={() => startRepay(b)}>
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
              {linkedAccounts.map(a => (
                <li key={a.label} className="flex justify-between"><span className="text-foreground/90">{a.kind} · {a.label}</span><span className="text-muted-foreground font-mono">{a.ref}</span></li>
              ))}
            </ul>
            <Button size="sm" variant="outline" className="w-full mt-3">Manage Accounts</Button>
          </SectionCard>
        </div>
      </div>

      <SectionCard title="Settlement Rails" description="How disbursements arrive">
        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <RailCard title="USDC · Polygon" detail="~3 seconds · ~$0.01 gas · primary rail" />
          <RailCard title="USDC · Base" detail="~2 seconds · ~$0.001 gas · low-cost L2" />
          <RailCard title="USDT · Ethereum" detail="~30 seconds · variable gas · deep liquidity" />
        </div>
      </SectionCard>

      {/* WITHDRAW DIALOG */}
      <Dialog open={wOpen} onOpenChange={(o) => { setWOpen(o); if (!o) setWStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw {wAsset.asset}</DialogTitle>
            <DialogDescription>{wStage === "form" && `Available: ${fmt(wAsset.amount)} on ${wAsset.network}`}{wStage === "review" && "Review and confirm"}{wStage === "processing" && "Submitting transaction…"}{wStage === "done" && "Withdrawal initiated"}</DialogDescription>
          </DialogHeader>

          {wStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="space-y-1.5"><Label>Amount ({wAsset.asset})</Label>
                <div className="relative"><Input value={wAmount} onChange={(e) => setWAmount(e.target.value)} /><button type="button" onClick={() => setWAmount(String(wAsset.amount))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">MAX</button></div>
              </div>
              <div className="space-y-1.5"><Label>Destination</Label>
                <select value={wDest} onChange={(e) => setWDest(e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {linkedAccounts.map(a => <option key={a.label}>{a.label}</option>)}
                </select>
              </div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Network fee</span><span className="font-medium">{fmt(wFee)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(Math.max(0, wAmtNum - wFee))} {wAsset.asset}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">ETA</span><span className="font-medium">{wAsset.time}</span></div>
              </div>
              {wAmtNum > wAsset.amount && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
            </div>
          )}

          {wStage === "review" && (
            <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-semibold">{fmt(wAmtNum)} {wAsset.asset}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">From</span><span>{wAsset.network} wallet</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">To</span><span>{wDest}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Fee</span><span>{fmt(wFee)}</span></div>
              <div className="flex justify-between border-t pt-2 mt-2"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(wAmtNum - wFee)}</span></div>
            </div>
          )}

          {wStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Broadcasting on {wAsset.network}…</div></div>}
          {wStage === "done" && (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Withdrawal submitted</div>
              <div className="text-xs text-muted-foreground">Tx 0x{Math.random().toString(16).slice(2,10)}…{Math.random().toString(16).slice(2,6)}</div>
              <div className="text-xs text-muted-foreground">{fmt(wAmtNum - wFee)} arriving in {wAsset.time}</div>
            </div>
          )}

          <DialogFooter>
            {wStage === "form" && (<><Button variant="outline" onClick={() => setWOpen(false)}>Cancel</Button><Button disabled={wAmtNum <= 0 || wAmtNum > wAsset.amount} className="bg-brand-gradient text-primary-foreground" onClick={() => setWStage("review")}>Continue</Button></>)}
            {wStage === "review" && (<><Button variant="outline" onClick={() => setWStage("form")}>Back</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => advance("processing", setWStage)}>Confirm Withdrawal</Button></>)}
            {wStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setWOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* REPAY DIALOG */}
      <Dialog open={rOpen} onOpenChange={(o) => { setROpen(o); if (!o) setRStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Repay using {rAsset.asset}</DialogTitle>
            <DialogDescription>{rStage === "form" && "Apply this balance to an outstanding financing"}{rStage === "review" && "Review allocation"}{rStage === "processing" && "Settling on escrow contract…"}{rStage === "done" && "Repayment confirmed"}</DialogDescription>
          </DialogHeader>

          {rStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="space-y-1.5"><Label>Financing</Label>
                <select value={rFin} onChange={(e) => setRFin(e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {merchantRepayments.filter(r => r.status !== "Completed").map(r => <option key={r.id} value={r.id}>{r.id} · {fmt(r.total)} · due {r.due}</option>)}
                </select>
              </div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Principal</span><span className="font-medium">{fmt(finObj.principal)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Interest</span><span className="font-medium">{fmt(finObj.interest)}</span></div>
                <div className="flex justify-between border-t pt-1.5 mt-1"><span className="text-muted-foreground">Total due</span><span className="font-semibold">{fmt(finObj.total)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Paying with</span><span className="font-medium">{rAsset.asset} · {rAsset.network}</span></div>
              </div>
              {finObj.total > rAsset.amount && <div className="text-xs text-warning flex items-center gap-1"><AlertTriangle className="size-3" /> Wallet balance below total — partial repayment will be applied</div>}
            </div>
          )}

          {rStage === "review" && (
            <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Financing</span><span className="font-mono">{finObj.id}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">→ Principal</span><span>{fmt(finObj.principal)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">→ Interest</span><span>{fmt(finObj.interest)}</span></div>
              <div className="flex justify-between border-t pt-2 mt-2"><span className="text-muted-foreground">Total</span><span className="font-semibold">{fmt(finObj.total)} {rAsset.asset}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Route</span><span className="text-xs">Wallet → Escrow ESC-3301 → Financer</span></div>
            </div>
          )}

          {rStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Settling via escrow contract…</div></div>}
          {rStage === "done" && (
            <div className="py-6 text-center space-y-3">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Repayment confirmed</div>
              <div className="text-xs text-muted-foreground">Tx 0x{Math.random().toString(16).slice(2,10)}…{Math.random().toString(16).slice(2,6)}</div>
              <div className="grid grid-cols-2 gap-2 text-left mt-2">
                <div className="rounded-md bg-card-muted/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Principal</div><div className="font-semibold mt-0.5">{fmt(finObj.principal)}</div></div>
                <div className="rounded-md bg-card-muted/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Interest</div><div className="font-semibold mt-0.5">{fmt(finObj.interest)}</div></div>
              </div>
            </div>
          )}

          <DialogFooter>
            {rStage === "form" && (<><Button variant="outline" onClick={() => setROpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => setRStage("review")}>Continue</Button></>)}
            {rStage === "review" && (<><Button variant="outline" onClick={() => setRStage("form")}>Back</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => advance("processing", setRStage)}>Confirm Repayment</Button></>)}
            {rStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setROpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
