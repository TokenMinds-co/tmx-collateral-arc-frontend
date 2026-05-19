import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { useDetailSheet } from "@/components/detail-sheet";
import { ArrowDownToLine, Repeat, ArrowUpRight, ArrowDownLeft, ExternalLink, Wallet as WalletIcon, Zap, Globe, CheckCircle2, Loader2, AlertTriangle, Plus, ArrowLeftRight, TrendingUp, Copy, Check } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

const balances = [
  { asset: "USDC", amount: 45000, network: "Polygon", color: "from-sky-400 to-sky-600", body: "USDC on Polygon. Instant settlement, ~$0.01 gas per transfer.", gas: "$0.01", time: "~3s", address: "0x4f2a8c91Bc70Ad1F5b3eC81fEac0aB28fa7E791cd" },
  { asset: "USDT", amount: 28000, network: "Ethereum", color: "from-teal-400 to-teal-600", body: "USDT on Ethereum mainnet. ~30s confirmation, gas variable.", gas: "$2.40", time: "~30s", address: "0x71beA0f8B12c7e3a3aF03b8C3B1c6f6F2a4a8a0f" },
  { asset: "USDC", amount: 18500, network: "Base", color: "from-indigo-400 to-indigo-600", body: "USDC on Base. Sub-3s settlement with minimal gas overhead.", gas: "$0.001", time: "~2s", address: "0x9c1d31ab8e9C84cC11ce0b1A4d5C1eA7E2C94e22" },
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

function fmt(n: number) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString(); }

type FlowStage = "form" | "review" | "processing" | "done";
type Asset = typeof balances[number];

function WalletPage() {
  const { open } = useDetailSheet();
  const total = balances.reduce((s, b) => s + b.amount, 0);

  // Withdraw
  const [wOpen, setWOpen] = useState(false);
  const [wAsset, setWAsset] = useState<Asset>(balances[0]);
  const [wAmount, setWAmount] = useState("10000");
  const [wAddress, setWAddress] = useState("");
  const [wStage, setWStage] = useState<FlowStage>("form");

  // Add Balance (deposit)
  const [aOpen, setAOpen] = useState(false);
  const [aAsset, setAAsset] = useState<Asset>(balances[0]);
  const [copied, setCopied] = useState(false);

  // Transfer (between own networks)
  const [tOpen, setTOpen] = useState(false);
  const [tFrom, setTFrom] = useState<Asset>(balances[0]);
  const [tTo, setTTo] = useState<Asset>(balances[2]);
  const [tAmount, setTAmount] = useState("5000");
  const [tStage, setTStage] = useState<FlowStage>("form");

  // Swap / Convert
  const [sOpen, setSOpen] = useState(false);
  const [sFrom, setSFrom] = useState<Asset>(balances[1]);
  const [sTo, setSTo] = useState<Asset>(balances[0]);
  const [sAmount, setSAmount] = useState("5000");
  const [sStage, setSStage] = useState<FlowStage>("form");

  // Yield
  const [yOpen, setYOpen] = useState(false);

  function startWithdraw(asset: Asset) {
    setWAsset(asset);
    setWAmount(String(Math.min(asset.amount, 10000)));
    setWAddress("");
    setWStage("form");
    setWOpen(true);
  }
  function startSwap(asset: Asset) {
    setSFrom(asset);
    setSTo(balances.find(b => b.asset !== asset.asset || b.network !== asset.network) ?? balances[0]);
    setSStage("form");
    setSOpen(true);
  }
  function startAdd(asset: Asset) { setAAsset(asset); setAOpen(true); }
  function copyAddr(addr: string) { navigator.clipboard?.writeText(addr); setCopied(true); setTimeout(() => setCopied(false), 1500); toast.success("Address copied"); }

  function advance(setter: (s: FlowStage) => void) {
    setter("processing");
    setTimeout(() => setter("done"), 1400);
  }

  const wAmtNum = parseFloat(wAmount.replace(/[^0-9.]/g, "")) || 0;
  const wFee = 0.5;
  const tAmtNum = parseFloat(tAmount.replace(/[^0-9.]/g, "")) || 0;
  const sAmtNum = parseFloat(sAmount.replace(/[^0-9.]/g, "")) || 0;
  const addrValid = /^0x[a-fA-F0-9]{40}$/.test(wAddress.trim());

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Treasury"
        title="Wallet"
        subtitle="MPC treasury wallet: receive, send, swap between stablecoins, withdraw to external addresses, and earn yield on idle balances."
        actions={
          <>
            <Button size="sm" className="bg-brand-gradient text-primary-foreground" onClick={() => startAdd(balances[0])}><Plus className="size-4 mr-1" /> Add Balance</Button>
            <Button size="sm" variant="outline" onClick={() => startWithdraw(balances[0])}><ArrowUpRight className="size-4 mr-1" /> Withdraw</Button>
            <Button size="sm" variant="outline" onClick={() => { setTStage("form"); setTOpen(true); }}><Repeat className="size-4 mr-1" /> Transfer</Button>
            <Button size="sm" variant="outline" onClick={() => startSwap(balances[1])}><ArrowLeftRight className="size-4 mr-1" /> Swap / Convert</Button>
            <Button size="sm" variant="outline" onClick={() => setYOpen(true)}><TrendingUp className="size-4 mr-1" /> Yield</Button>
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
          <div key={b.asset + b.network} className="rounded-2xl bg-card border shadow-soft overflow-hidden hover:shadow-elevated transition-shadow">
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
              <Button size="sm" className="flex-1 bg-brand-gradient text-primary-foreground" onClick={() => startSwap(b)}>
                <ArrowLeftRight className="size-4 mr-1" /> Swap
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

          <SectionCard title="My Wallet Addresses">
            <ul className="space-y-2 text-sm">
              {balances.map(b => (
                <li key={b.address} className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-foreground/90 text-xs">{b.asset} · {b.network}</div>
                    <div className="text-[10px] text-muted-foreground font-mono truncate">{b.address.slice(0, 14)}…{b.address.slice(-6)}</div>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => copyAddr(b.address)}>
                    <Copy className="size-3 mr-1" /> Copy
                  </Button>
                </li>
              ))}
            </ul>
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

      {/* WITHDRAW DIALOG — now collects external wallet address */}
      <Dialog open={wOpen} onOpenChange={(o) => { setWOpen(o); if (!o) setWStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Withdraw {wAsset.asset}</DialogTitle>
            <DialogDescription>
              {wStage === "form" && `Available: ${fmt(wAsset.amount)} on ${wAsset.network}`}
              {wStage === "review" && "Review and confirm"}
              {wStage === "processing" && "Submitting transaction…"}
              {wStage === "done" && "Withdrawal initiated"}
            </DialogDescription>
          </DialogHeader>

          {wStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="space-y-1.5"><Label>Asset</Label>
                <select value={`${wAsset.asset}-${wAsset.network}`} onChange={(e) => {
                  const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setWAsset(f);
                }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network} — {fmt(b.amount)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>Amount ({wAsset.asset})</Label>
                <div className="relative"><Input value={wAmount} onChange={(e) => setWAmount(e.target.value)} /><button type="button" onClick={() => setWAmount(String(wAsset.amount))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">MAX</button></div>
              </div>
              <div className="space-y-1.5"><Label>Destination Wallet Address</Label>
                <Input value={wAddress} onChange={(e) => setWAddress(e.target.value)} placeholder="0x… (must be on the same network)" className="font-mono text-xs" />
                <div className="text-[10px] text-muted-foreground">Sending on {wAsset.network}. Double-check the address — on-chain transfers are irreversible.</div>
              </div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Network fee</span><span className="font-medium">{fmt(wFee)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(Math.max(0, wAmtNum - wFee))} {wAsset.asset}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">ETA</span><span className="font-medium">{wAsset.time}</span></div>
              </div>
              {wAmtNum > wAsset.amount && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
              {wAddress.length > 0 && !addrValid && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Invalid wallet address format</div>}
            </div>
          )}

          {wStage === "review" && (
            <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-semibold">{fmt(wAmtNum)} {wAsset.asset}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">From</span><span>{wAsset.network} wallet</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">To</span><span className="font-mono text-[11px] text-right break-all">{wAddress}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Fee</span><span>{fmt(wFee)}</span></div>
              <div className="flex justify-between border-t pt-2 mt-2"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(wAmtNum - wFee)}</span></div>
            </div>
          )}

          {wStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Broadcasting on {wAsset.network}…</div></div>}
          {wStage === "done" && (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Withdrawal submitted</div>
              <div className="text-xs text-muted-foreground font-mono">Tx 0x{Math.random().toString(16).slice(2,10)}…{Math.random().toString(16).slice(2,6)}</div>
              <div className="text-xs text-muted-foreground">{fmt(wAmtNum - wFee)} arriving in {wAsset.time}</div>
            </div>
          )}

          <DialogFooter>
            {wStage === "form" && (<><Button variant="outline" onClick={() => setWOpen(false)}>Cancel</Button><Button disabled={wAmtNum <= 0 || wAmtNum > wAsset.amount || !addrValid} className="bg-brand-gradient text-primary-foreground" onClick={() => setWStage("review")}>Continue</Button></>)}
            {wStage === "review" && (<><Button variant="outline" onClick={() => setWStage("form")}>Back</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => advance(setWStage)}>Confirm Withdrawal</Button></>)}
            {wStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setWOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ADD BALANCE (deposit) — show address + QR-ish info */}
      <Dialog open={aOpen} onOpenChange={setAOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Balance</DialogTitle>
            <DialogDescription>Send {aAsset.asset} on {aAsset.network} to your wallet address below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3">
            <div className="space-y-1.5"><Label>Asset</Label>
              <select value={`${aAsset.asset}-${aAsset.network}`} onChange={(e) => {
                const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setAAsset(f);
              }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network}</option>)}
              </select>
            </div>
            <div className="rounded-lg bg-card-muted/50 p-3 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Your deposit address</div>
              <div className="font-mono text-xs break-all text-foreground">{aAsset.address}</div>
              <Button size="sm" variant="outline" className="w-full" onClick={() => copyAddr(aAsset.address)}>
                {copied ? <><Check className="size-3 mr-1" /> Copied</> : <><Copy className="size-3 mr-1" /> Copy Address</>}
              </Button>
            </div>
            <div className="text-[11px] text-muted-foreground flex items-start gap-1.5"><AlertTriangle className="size-3 mt-0.5 shrink-0" /> Only send {aAsset.asset} on {aAsset.network}. Sending another asset or wrong network will result in permanent loss.</div>
          </div>
          <DialogFooter><Button className="bg-brand-gradient text-primary-foreground" onClick={() => setAOpen(false)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TRANSFER between own networks */}
      <Dialog open={tOpen} onOpenChange={(o) => { setTOpen(o); if (!o) setTStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer between Networks</DialogTitle>
            <DialogDescription>
              {tStage === "form" && "Bridge your balance between your wallets on different networks."}
              {tStage === "processing" && "Bridging…"}
              {tStage === "done" && "Bridge complete"}
            </DialogDescription>
          </DialogHeader>
          {tStage === "form" && (
            <div className="grid gap-3">
              <div className="space-y-1.5"><Label>From</Label>
                <select value={`${tFrom.asset}-${tFrom.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setTFrom(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network} — {fmt(b.amount)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>To</Label>
                <select value={`${tTo.asset}-${tTo.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setTTo(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>Amount</Label><Input value={tAmount} onChange={(e) => setTAmount(e.target.value)} /></div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Bridge fee</span><span>$0.80</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">ETA</span><span>~45s</span></div>
              </div>
              {tAmtNum > tFrom.amount && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
            </div>
          )}
          {tStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Bridging from {tFrom.network} → {tTo.network}…</div></div>}
          {tStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Transfer complete</div><div className="text-xs text-muted-foreground">{fmt(tAmtNum)} now on {tTo.network}</div></div>}
          <DialogFooter>
            {tStage === "form" && (<><Button variant="outline" onClick={() => setTOpen(false)}>Cancel</Button><Button disabled={tAmtNum <= 0 || tAmtNum > tFrom.amount} className="bg-brand-gradient text-primary-foreground" onClick={() => advance(setTStage)}>Confirm Transfer</Button></>)}
            {tStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setTOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* SWAP / CONVERT */}
      <Dialog open={sOpen} onOpenChange={(o) => { setSOpen(o); if (!o) setSStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Swap / Convert</DialogTitle>
            <DialogDescription>
              {sStage === "form" && "Convert between stablecoins at on-chain market rate."}
              {sStage === "processing" && "Executing swap…"}
              {sStage === "done" && "Swap confirmed"}
            </DialogDescription>
          </DialogHeader>
          {sStage === "form" && (
            <div className="grid gap-3">
              <div className="space-y-1.5"><Label>From</Label>
                <select value={`${sFrom.asset}-${sFrom.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setSFrom(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network} — {fmt(b.amount)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>To</Label>
                <select value={`${sTo.asset}-${sTo.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setSTo(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>Amount ({sFrom.asset})</Label>
                <div className="relative"><Input value={sAmount} onChange={(e) => setSAmount(e.target.value)} /><button type="button" onClick={() => setSAmount(String(sFrom.amount))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">MAX</button></div>
              </div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Rate</span><span>1 {sFrom.asset} = 0.9998 {sTo.asset}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Slippage</span><span>0.05%</span></div>
                <div className="flex justify-between border-t pt-1.5"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(Math.max(0, sAmtNum * 0.9998))} {sTo.asset}</span></div>
              </div>
              {sAmtNum > sFrom.amount && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
            </div>
          )}
          {sStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Routing swap on-chain…</div></div>}
          {sStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Swap confirmed</div><div className="text-xs text-muted-foreground">Received {fmt(sAmtNum * 0.9998)} {sTo.asset}</div></div>}
          <DialogFooter>
            {sStage === "form" && (<><Button variant="outline" onClick={() => setSOpen(false)}>Cancel</Button><Button disabled={sAmtNum <= 0 || sAmtNum > sFrom.amount} className="bg-brand-gradient text-primary-foreground" onClick={() => advance(setSStage)}>Confirm Swap</Button></>)}
            {sStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setSOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* YIELD */}
      <Dialog open={yOpen} onOpenChange={setYOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Earn Yield on Idle Balance</DialogTitle>
            <DialogDescription>Auto-allocate idle stablecoins to vetted DeFi vaults.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            {[
              { vault: "Aave v3 · USDC", apy: "4.85%", risk: "Low" },
              { vault: "Morpho Blue · USDC", apy: "5.62%", risk: "Low" },
              { vault: "Pendle PT-USDT", apy: "6.40%", risk: "Medium" },
            ].map(v => (
              <div key={v.vault} className="flex items-center justify-between rounded-lg border bg-card-muted/40 p-3">
                <div>
                  <div className="text-sm font-semibold">{v.vault}</div>
                  <div className="text-[11px] text-muted-foreground">Risk: {v.risk}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold text-success">{v.apy}</div>
                  <Button size="sm" variant="outline" className="h-7 px-2 text-xs mt-1" onClick={() => { toast.success(`Allocated to ${v.vault}`); setYOpen(false); }}>Allocate</Button>
                </div>
              </div>
            ))}
          </div>
          <DialogFooter><Button variant="outline" onClick={() => setYOpen(false)}>Close</Button></DialogFooter>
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
