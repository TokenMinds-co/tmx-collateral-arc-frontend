import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import {
  ArrowDownToLine, Repeat, ArrowUpRight, ArrowDownLeft, Wallet as WalletIcon,
  Zap, Globe, CheckCircle2, Loader2, AlertTriangle, Plus, ArrowLeftRight, TrendingUp,
  Copy, Check, Shield, Lock,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financer/wallet")({
  component: FinancerWallet,
});

type Asset = {
  asset: string;
  amount: number;
  network: string;
  color: string;
  gas: string;
  time: string;
  address: string;
};

const balances: Asset[] = [
  { asset: "USDC", amount: 2_410_000, network: "Arc Testnet", color: "from-sky-400 to-sky-600", gas: "$0.01", time: "~3s", address: "0x4f2a8c91Bc70Ad1F5b3eC81fEac0aB28fa7E791cd" },
  { asset: "USDT", amount: 1_180_000, network: "Ethereum", color: "from-teal-400 to-teal-600", gas: "$2.40", time: "~30s", address: "0x71beA0f8B12c7e3a3aF03b8C3B1c6f6F2a4a8a0f" },
  { asset: "USDC", amount: 940_000, network: "Base", color: "from-indigo-400 to-indigo-600", gas: "$0.001", time: "~2s", address: "0x9c1d31ab8e9C84cC11ce0b1A4d5C1eA7E2C94e22" },
];

const lockedInEscrow = 3_120_000;
const yieldBalance = 870_000;

const transactions = [
  { id: "TX-FN-9921", type: "Out", desc: "Funding · AR-9921 (Atlas Trading)", amount: -67500, asset: "USDC", network: "Arc Testnet", date: "Jun 02, 2026 · 09:14", status: "Confirmed" },
  { id: "TX-FN-9920", type: "In", desc: "Invoice Settlement · AR-9927", amount: 215_400, asset: "USDC", network: "Arc Testnet", date: "May 30, 2026 · 14:02", status: "Confirmed" },
  { id: "TX-FN-9918", type: "Out", desc: "Funding · AR-9924 (Stratos Retail)", amount: -56_000, asset: "USDC", network: "Arc Testnet", date: "May 27, 2026 · 11:32", status: "Confirmed" },
  { id: "TX-FN-9917", type: "In", desc: "Yield Distribution · Aave v3", amount: 12_840, asset: "USDC", network: "Arc Testnet", date: "May 26, 2026 · 00:00", status: "Confirmed" },
  { id: "TX-FN-9914", type: "Out", desc: "Funding · AR-9928 (Helios Logistics)", amount: -115_200, asset: "USDT", network: "Ethereum", date: "May 22, 2026 · 08:55", status: "Confirmed" },
];

const networks = [
  { name: "Arc Testnet", asset: "USDC", gas: "0.0021 MATIC", time: "~3s" },
  { name: "Ethereum", asset: "USDT", gas: "12 gwei", time: "~30s" },
  { name: "Base", asset: "USDC", gas: "0.0001 ETH", time: "~2s" },
];

function fmt(n: number) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString(); }
function fmtK(n: number) { return n >= 1_000_000 ? `$${(n / 1_000_000).toFixed(2)}M` : `$${(n / 1000).toFixed(0)}K`; }

type Stage = "form" | "review" | "processing" | "done";

function FinancerWallet() {
  const total = balances.reduce((s, b) => s + b.amount, 0);
  const totalEquity = total + lockedInEscrow + yieldBalance;

  // Withdraw
  const [wOpen, setWOpen] = useState(false);
  const [wAsset, setWAsset] = useState<Asset>(balances[0]);
  const [wAmount, setWAmount] = useState("100000");
  const [wAddress, setWAddress] = useState("");
  const [wStage, setWStage] = useState<Stage>("form");

  // Deposit
  const [dOpen, setDOpen] = useState(false);
  const [dAsset, setDAsset] = useState<Asset>(balances[0]);
  const [copied, setCopied] = useState(false);

  // Transfer
  const [tOpen, setTOpen] = useState(false);
  const [tFrom, setTFrom] = useState<Asset>(balances[0]);
  const [tTo, setTTo] = useState<Asset>(balances[2]);
  const [tAmount, setTAmount] = useState("50000");
  const [tStage, setTStage] = useState<Stage>("form");

  // Swap
  const [sOpen, setSOpen] = useState(false);
  const [sFrom, setSFrom] = useState<Asset>(balances[1]);
  const [sTo, setSTo] = useState<Asset>(balances[0]);
  const [sAmount, setSAmount] = useState("50000");
  const [sStage, setSStage] = useState<Stage>("form");

  // Yield
  const [yOpen, setYOpen] = useState(false);
  const [yAmount, setYAmount] = useState("250000");
  const [yStage, setYStage] = useState<Stage>("form");

  function advance(setter: (s: Stage) => void) {
    setter("processing");
    setTimeout(() => setter("done"), 1400);
  }
  function copyAddr(addr: string) {
    navigator.clipboard?.writeText(addr);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
    toast.success("Address copied");
  }

  const wAmtNum = parseFloat(wAmount.replace(/[^0-9.]/g, "")) || 0;
  const wFee = 5;
  const tAmtNum = parseFloat(tAmount.replace(/[^0-9.]/g, "")) || 0;
  const sAmtNum = parseFloat(sAmount.replace(/[^0-9.]/g, "")) || 0;
  const yAmtNum = parseFloat(yAmount.replace(/[^0-9.]/g, "")) || 0;
  const addrValid = /^0x[a-fA-F0-9]{40}$/.test(wAddress.trim());

  const usdcTotal = balances.filter(b => b.asset === "USDC").reduce((s, b) => s + b.amount, 0);
  const usdtTotal = balances.filter(b => b.asset === "USDT").reduce((s, b) => s + b.amount, 0);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Treasury"
        title="Wallet"
        subtitle="Institutional MPC treasury for deploying capital, settling invoices, swapping stablecoins, and earning yield on idle reserves."
        actions={
          <>
            <Button size="sm" className="bg-brand-gradient text-primary-foreground" onClick={() => { setDAsset(balances[0]); setDOpen(true); }}><Plus className="size-4 mr-1" /> Deposit</Button>
            <Button size="sm" variant="outline" onClick={() => { setWAsset(balances[0]); setWStage("form"); setWAddress(""); setWOpen(true); }}><ArrowUpRight className="size-4 mr-1" /> Withdraw</Button>
            <Button size="sm" variant="outline" onClick={() => { setTStage("form"); setTOpen(true); }}><Repeat className="size-4 mr-1" /> Transfer</Button>
            <Button size="sm" variant="outline" onClick={() => { setSStage("form"); setSOpen(true); }}><ArrowLeftRight className="size-4 mr-1" /> Swap</Button>
            <Button size="sm" variant="outline" onClick={() => { setYStage("form"); setYOpen(true); }}><TrendingUp className="size-4 mr-1" /> Yield / Stake</Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-8">
        <KpiCard label="Total Balance" value={fmtK(totalEquity)} hint="liquid + locked + yield" icon={<WalletIcon className="size-4" />} trend={{ value: "6.4%", positive: true }} />
        <KpiCard label="Available USDC" value={fmtK(usdcTotal)} hint="across networks" icon={<Zap className="size-4" />} />
        <KpiCard label="Available USDT" value={fmtK(usdtTotal)} hint="Ethereum" icon={<Globe className="size-4" />} />
        <KpiCard label="Deployed in Invoices" value={fmtK(lockedInEscrow)} hint="active financing" icon={<Lock className="size-4" />} />
        <KpiCard label="Yield Balance" value={fmtK(yieldBalance)} hint="Aave · 4.8% APY" icon={<TrendingUp className="size-4" />} trend={{ value: "4.8%", positive: true }} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        {balances.map(b => (
          <div key={b.asset + b.network} className="rounded-2xl bg-card border shadow-soft overflow-hidden hover:shadow-elevated transition-shadow">
            <div className={`h-1.5 bg-gradient-to-r ${b.color}`} />
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs uppercase tracking-wider text-muted-foreground font-semibold">{b.asset}</span>
                <span className="text-[11px] text-muted-foreground flex items-center gap-1"><Globe className="size-3" /> {b.network}</span>
              </div>
              <div className="mt-3 text-3xl font-bold tracking-tight">{fmtK(b.amount)}</div>
              <div className="mt-2 flex items-center gap-3 text-[11px] text-muted-foreground">
                <span>Gas {b.gas}</span><span>·</span><span>Settle {b.time}</span>
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1.5">
                <span className="font-mono text-[10px] text-muted-foreground truncate">{b.address.slice(0, 16)}…{b.address.slice(-6)}</span>
                <button onClick={() => copyAddr(b.address)} className="text-[10px] text-primary font-semibold inline-flex items-center gap-1 hover:underline">
                  {copied ? <Check className="size-3" /> : <Copy className="size-3" />} Copy
                </button>
              </div>
            </div>
            <div className="px-5 pb-5 flex gap-2">
              <Button size="sm" variant="outline" className="flex-1" onClick={() => { setWAsset(b); setWAmount(String(Math.min(b.amount, 100000))); setWStage("form"); setWAddress(""); setWOpen(true); }}>
                <ArrowDownToLine className="size-4 mr-1" /> Withdraw
              </Button>
              <Button size="sm" className="flex-1 bg-brand-gradient text-primary-foreground" onClick={() => { setSFrom(b); setSTo(balances.find(x => x.asset !== b.asset || x.network !== b.network) ?? balances[0]); setSStage("form"); setSOpen(true); }}>
                <ArrowLeftRight className="size-4 mr-1" /> Swap
              </Button>
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2">
          <SectionCard title="Recent Treasury Activity" description="Last 30 days of capital movements">
            <div className="divide-y divide-border">
              {transactions.map(t => (
                <div key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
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
                </div>
              ))}
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="MPC Vault Status">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Shield className="size-4 text-primary" /> <span className="font-medium">Vault</span></div>
                <StatusBadge status="Active" />
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Lock className="size-4 text-primary" /> <span className="font-medium">Multisig</span></div>
                <span className="text-xs font-mono">3-of-5</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Zap className="size-4 text-primary" /> <span className="font-medium">Custody</span></div>
                <span className="text-xs">Fireblocks MPC</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><CheckCircle2 className="size-4 text-success" /> <span className="font-medium">Policy</span></div>
                <span className="text-xs">Auto-approve &lt; $250K</span>
              </li>
            </ul>
          </SectionCard>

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
        </div>
      </div>

      {/* WITHDRAW */}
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
                <select value={`${wAsset.asset}-${wAsset.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setWAsset(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network} — {fmt(b.amount)}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>Amount ({wAsset.asset})</Label>
                <div className="relative"><Input value={wAmount} onChange={(e) => setWAmount(e.target.value)} /><button type="button" onClick={() => setWAmount(String(wAsset.amount))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">MAX</button></div>
              </div>
              <div className="space-y-1.5"><Label>Destination Wallet Address</Label>
                <Input value={wAddress} onChange={(e) => setWAddress(e.target.value)} placeholder="0x… (must be on the same network)" className="font-mono text-xs" />
                <div className="text-[10px] text-muted-foreground">Sending on {wAsset.network}. On-chain transfers are irreversible.</div>
              </div>
              <div className="rounded-lg bg-muted/30 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Network fee</span><span className="font-medium">{fmt(wFee)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">You send</span><span className="font-semibold">{fmt(Math.max(0, wAmtNum - wFee))} {wAsset.asset}</span></div>
              </div>
              {wAmtNum > wAsset.amount && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
              {wAddress.length > 0 && !addrValid && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Invalid wallet address</div>}
            </div>
          )}

          {wStage === "review" && (
            <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-semibold">{fmt(wAmtNum)} {wAsset.asset}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">From</span><span>{wAsset.network} vault</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">To</span><span className="font-mono text-[11px] text-right break-all">{wAddress}</span></div>
              <div className="flex justify-between border-t pt-2 mt-2"><span className="text-muted-foreground">Multisig</span><span>3-of-5 required</span></div>
            </div>
          )}

          {wStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Broadcasting on {wAsset.network}…</div></div>}
          {wStage === "done" && (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Withdrawal submitted</div>
              <div className="text-xs text-muted-foreground font-mono">Tx 0x{Math.random().toString(16).slice(2,10)}…{Math.random().toString(16).slice(2,6)}</div>
            </div>
          )}

          <DialogFooter>
            {wStage === "form" && (<><Button variant="outline" onClick={() => setWOpen(false)}>Cancel</Button><Button disabled={wAmtNum <= 0 || wAmtNum > wAsset.amount || !addrValid} className="bg-brand-gradient text-primary-foreground" onClick={() => setWStage("review")}>Continue</Button></>)}
            {wStage === "review" && (<><Button variant="outline" onClick={() => setWStage("form")}>Back</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => advance(setWStage)}>Confirm Withdrawal</Button></>)}
            {wStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setWOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DEPOSIT */}
      <Dialog open={dOpen} onOpenChange={setDOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Deposit {dAsset.asset}</DialogTitle>
            <DialogDescription>Send {dAsset.asset} on {dAsset.network} to the vault address below.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="space-y-1.5"><Label>Asset / Network</Label>
              <select value={`${dAsset.asset}-${dAsset.network}`} onChange={(e) => { const f = balances.find(b => `${b.asset}-${b.network}` === e.target.value); if (f) setDAsset(f); }} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                {balances.map(b => <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>{b.asset} · {b.network}</option>)}
              </select>
            </div>
            <div className="rounded-lg border bg-muted/30 p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Vault address</div>
              <div className="font-mono text-xs break-all text-foreground">{dAsset.address}</div>
            </div>
            <Button variant="outline" onClick={() => copyAddr(dAsset.address)}>
              {copied ? <Check className="size-4 mr-1" /> : <Copy className="size-4 mr-1" />} Copy address
            </Button>
            <div className="text-[10px] text-muted-foreground">Only send {dAsset.asset} on {dAsset.network}. Other assets may be lost permanently.</div>
          </div>
          <DialogFooter><Button onClick={() => setDOpen(false)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TRANSFER */}
      <Dialog open={tOpen} onOpenChange={(o) => { setTOpen(o); if (!o) setTStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer between networks</DialogTitle>
            <DialogDescription>Bridge between your own vault accounts.</DialogDescription>
          </DialogHeader>
          {tStage === "form" && (
            <div className="grid gap-3 py-1">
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
              <div className="rounded-lg bg-muted/30 p-3 text-xs"><div className="flex justify-between"><span className="text-muted-foreground">Bridge fee</span><span>$8.50</span></div><div className="flex justify-between"><span className="text-muted-foreground">ETA</span><span>~2 min</span></div></div>
            </div>
          )}
          {tStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Bridging…</div></div>}
          {tStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Transfer submitted</div></div>}
          <DialogFooter>
            {tStage === "form" && <><Button variant="outline" onClick={() => setTOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={tAmtNum <= 0 || tAmtNum > tFrom.amount} onClick={() => advance(setTStage)}>Confirm Transfer</Button></>}
            {tStage === "done" && <Button onClick={() => setTOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* SWAP */}
      <Dialog open={sOpen} onOpenChange={(o) => { setSOpen(o); if (!o) setSStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Swap / Convert</DialogTitle>
            <DialogDescription>Convert between stablecoins via on-chain DEX.</DialogDescription>
          </DialogHeader>
          {sStage === "form" && (
            <div className="grid gap-3 py-1">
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
              <div className="space-y-1.5"><Label>Amount ({sFrom.asset})</Label><Input value={sAmount} onChange={(e) => setSAmount(e.target.value)} /></div>
              <div className="rounded-lg bg-muted/30 p-3 text-xs space-y-1"><div className="flex justify-between"><span className="text-muted-foreground">Rate</span><span>1 {sFrom.asset} ≈ 0.9997 {sTo.asset}</span></div><div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(sAmtNum * 0.9997)} {sTo.asset}</span></div></div>
            </div>
          )}
          {sStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Swapping…</div></div>}
          {sStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Swap completed</div></div>}
          <DialogFooter>
            {sStage === "form" && <><Button variant="outline" onClick={() => setSOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={sAmtNum <= 0 || sAmtNum > sFrom.amount} onClick={() => advance(setSStage)}>Confirm Swap</Button></>}
            {sStage === "done" && <Button onClick={() => setSOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* YIELD */}
      <Dialog open={yOpen} onOpenChange={(o) => { setYOpen(o); if (!o) setYStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Yield / Stake</DialogTitle>
            <DialogDescription>Allocate idle stablecoins to vetted DeFi vaults.</DialogDescription>
          </DialogHeader>
          {yStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Vault</span><span className="font-medium">Aave v3 · USDC</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">APY</span><span className="font-semibold text-success">4.8%</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Network</span><span>Arc Testnet</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Currently staked</span><span>{fmt(yieldBalance)}</span></div>
              </div>
              <div className="space-y-1.5"><Label>Amount to stake (USDC)</Label><Input value={yAmount} onChange={(e) => setYAmount(e.target.value)} /></div>
              <div className="text-[10px] text-muted-foreground">Withdrawals available instantly. Smart contract risk applies.</div>
            </div>
          )}
          {yStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Depositing to vault…</div></div>}
          {yStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Staked successfully</div><div className="text-xs text-muted-foreground">Earning 4.8% APY</div></div>}
          <DialogFooter>
            {yStage === "form" && <><Button variant="outline" onClick={() => setYOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={yAmtNum <= 0} onClick={() => advance(setYStage)}>Stake</Button></>}
            {yStage === "done" && <Button onClick={() => setYOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
