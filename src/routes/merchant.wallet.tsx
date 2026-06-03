import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription,
} from "@/components/ui/dialog";
import {
  ArrowDownToLine, ArrowUpRight, ArrowDownLeft, Wallet as WalletIcon,
  Zap, Globe, CheckCircle2, Loader2, AlertTriangle, Plus, ArrowLeftRight, TrendingUp,
  Copy, Check, Shield, Lock, Repeat, ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { useWallet, useTransactionsForMerchant, useWalletAction } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";

export const Route = createFileRoute("/merchant/wallet")({
  component: WalletPage,
});

function fmt(n: number) { return (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString(); }
function fmtK(n: number) {
  if (Math.abs(n) >= 1_000_000) return `$${(n / 1_000_000).toFixed(2)}M`;
  if (Math.abs(n) >= 1000) return `$${(n / 1000).toFixed(0)}K`;
  return `$${n.toLocaleString()}`;
}

type Stage = "form" | "review" | "processing" | "done";

const networks = [
  { name: "Arc Testnet", asset: "USDC", gas: "0.0021 MATIC", time: "~3s" },
  { name: "Ethereum", asset: "USDT", gas: "12 gwei", time: "~30s" },
  { name: "Base", asset: "USDC", gas: "0.0001 ETH", time: "~2s" },
];

function WalletPage() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;
  const { data: wallet, isLoading: wLoading } = useWallet(merchantId ?? "");
  const { data: txs = [], isLoading: txLoading } = useTransactionsForMerchant(merchantId);
  const walletAction = useWalletAction();

  const balance = Number(wallet?.balance ?? 0);
  const asset = wallet?.stablecoin ?? "USDC";
  const network = wallet?.network ?? "Arc Testnet";
  const address = wallet?.wallet_address ?? "";

  // Derived KPIs from live transaction log
  const INBOUND_TYPES = ["Financing Sent to Merchant", "Escrow Released", "Buyer Repayment Received", "Settlement Distribution"];
  const inbound = txs.filter(t => INBOUND_TYPES.includes(t.tx_type));
  const outbound = txs.filter(t => t.tx_type === "Wallet Withdrawal" || t.tx_type === "Wallet Transfer");
  const totalReceived = inbound.reduce((s, t) => s + Number(t.amount), 0);
  const totalSent = outbound.reduce((s, t) => s + Number(t.amount), 0);
  const yieldStaked = txs
    .filter(t => t.tx_type === "Yield Deposit")
    .reduce((s, t) => s + Number(t.amount), 0);
  const yieldEarned = Math.round(yieldStaked * 0.048 / 12); // ~4.8% APY pro-rata
  const totalEquity = balance + yieldStaked;

  // Copy
  const [copied, setCopied] = useState(false);
  function copyAddr(a: string) {
    navigator.clipboard?.writeText(a); setCopied(true);
    setTimeout(() => setCopied(false), 1500); toast.success("Address copied");
  }

  // Withdraw
  const [wOpen, setWOpen] = useState(false);
  const [wAmount, setWAmount] = useState("10000");
  const [wAddress, setWAddress] = useState("");
  const [wStage, setWStage] = useState<Stage>("form");
  const wAmtNum = parseFloat(wAmount.replace(/[^0-9.]/g, "")) || 0;
  const addrValid = /^0x[a-fA-F0-9]{40}$/.test(wAddress.trim());
  const wFee = 1.5;

  // Deposit (receive)
  const [dOpen, setDOpen] = useState(false);

  // Transfer (to another internal wallet)
  const [tOpen, setTOpen] = useState(false);
  const [tAmount, setTAmount] = useState("5000");
  const [tAddress, setTAddress] = useState("");
  const [tStage, setTStage] = useState<Stage>("form");
  const tAmtNum = parseFloat(tAmount.replace(/[^0-9.]/g, "")) || 0;
  const tAddrValid = /^0x[a-fA-F0-9]{40}$/.test(tAddress.trim());

  // Swap
  const [sOpen, setSOpen] = useState(false);
  const [sTo, setSTo] = useState("USDT");
  const [sAmount, setSAmount] = useState("5000");
  const [sStage, setSStage] = useState<Stage>("form");
  const sAmtNum = parseFloat(sAmount.replace(/[^0-9.]/g, "")) || 0;

  // Yield
  const [yOpen, setYOpen] = useState(false);
  const [yAmount, setYAmount] = useState("25000");
  const [yStage, setYStage] = useState<Stage>("form");
  const yAmtNum = parseFloat(yAmount.replace(/[^0-9.]/g, "")) || 0;

  async function runAction(
    action: "Wallet Withdrawal" | "Token Swap" | "Wallet Transfer" | "Yield Deposit",
    amount: number,
    toAddr: string | undefined,
    setStage: (s: Stage) => void,
  ) {
    if (!merchantId) return;
    setStage("processing");
    try {
      await walletAction.mutateAsync({ userId: merchantId, action, amount, toAddress: toAddr, network });
      setStage("done");
    } catch (e: any) {
      toast.error(e?.message ?? "Transaction failed");
      setStage("form");
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Settlement · Treasury"
        title="Wallet & Transactions"
        subtitle="Stablecoin wallet receiving financing from the financier. Move capital on-chain, swap stablecoins, or stake idle funds for yield."
        actions={
          <>
            <Button size="sm" className="bg-brand-gradient text-primary-foreground" onClick={() => setDOpen(true)}>
              <Plus className="size-4 mr-1" /> Deposit
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setWStage("form"); setWAddress(""); setWOpen(true); }}>
              <ArrowUpRight className="size-4 mr-1" /> Withdraw
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setTStage("form"); setTAddress(""); setTOpen(true); }}>
              <Repeat className="size-4 mr-1" /> Transfer
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setSStage("form"); setSOpen(true); }}>
              <ArrowLeftRight className="size-4 mr-1" /> Swap
            </Button>
            <Button size="sm" variant="outline" onClick={() => { setYStage("form"); setYOpen(true); }}>
              <TrendingUp className="size-4 mr-1" /> Yield
            </Button>
          </>
        }
      />

      {/* Primary wallet card */}
      <div className="rounded-2xl bg-brand-gradient text-white p-5 sm:p-7 mb-6 shadow-elevated relative overflow-hidden">
        <div className="absolute -top-24 -right-24 size-60 rounded-full bg-white/15 blur-3xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider opacity-80 font-semibold">Available Balance</div>
            <div className="text-3xl sm:text-4xl font-bold tracking-tight mt-1">
              {wLoading ? "…" : fmt(balance)}
            </div>
            <div className="text-xs mt-1 opacity-80">{asset} · {network}</div>
          </div>
          <div className="min-w-0">
            <div className="text-[11px] uppercase tracking-wider opacity-80 font-semibold">Wallet Address</div>
            {address ? (
              <button onClick={() => copyAddr(address)}
                className="mt-1 inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 rounded-lg px-3 py-2 font-mono text-xs">
                <span className="truncate max-w-[280px]">{address}</span>
                {copied ? <Check className="size-3.5 shrink-0" /> : <Copy className="size-3.5 shrink-0" />}
              </button>
            ) : <div className="text-xs opacity-70 mt-1">No wallet provisioned</div>}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-5 mb-6">
        <KpiCard label="Total Equity" value={fmtK(totalEquity)} hint="liquid + staked" icon={<WalletIcon className="size-4" />} />
        <KpiCard label="Financing Received" value={fmtK(totalReceived)} hint={`${inbound.length} inbound`} icon={<ArrowDownLeft className="size-4" />} />
        <KpiCard label="Sent / Withdrawn" value={fmtK(totalSent)} hint={`${outbound.length} outbound`} icon={<ArrowUpRight className="size-4" />} />
        <KpiCard label="Staked (Yield)" value={fmtK(yieldStaked)} hint="Aave · 4.8% APY" icon={<TrendingUp className="size-4" />} trend={yieldStaked > 0 ? { value: "4.8%", positive: true } : undefined} />
        <KpiCard label="Est. Monthly Yield" value={fmtK(yieldEarned)} hint="projected" icon={<Zap className="size-4" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2">
          <SectionCard title="Transactions" description="All on-chain activity: financing received, settlements, withdrawals, swaps, and stakes. Synced with the financier and escrow lifecycle.">
            {txLoading ? (
              <div className="text-sm text-muted-foreground py-4">Loading…</div>
            ) : txs.length === 0 ? (
              <div className="text-sm text-muted-foreground py-6 text-center">
                No transactions yet. They'll appear here as soon as the financier sends financing or the escrow settles.
              </div>
            ) : (
              <TransactionsTable txs={txs as any[]} onOpen={(num) => navigate({ to: "/merchant/transactions/$txId", params: { txId: num } })} />
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Wallet Security">
            <ul className="space-y-3 text-sm">
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Shield className="size-4 text-primary" /> <span className="font-medium">Custody</span></div>
                <span className="text-xs">Smart-contract</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Lock className="size-4 text-primary" /> <span className="font-medium">Auth</span></div>
                <span className="text-xs font-mono">Session key</span>
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><Zap className="size-4 text-primary" /> <span className="font-medium">Auto-receive</span></div>
                <StatusBadge status="Active" />
              </li>
              <li className="flex items-center justify-between">
                <div className="flex items-center gap-2"><CheckCircle2 className="size-4 text-success" /> <span className="font-medium">KYC</span></div>
                <span className="text-xs">Verified</span>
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
            <DialogTitle>Withdraw {asset}</DialogTitle>
            <DialogDescription>
              {wStage === "form" && `Available: ${fmt(balance)} on ${network}`}
              {wStage === "review" && "Review and confirm"}
              {wStage === "processing" && "Broadcasting transaction on-chain…"}
              {wStage === "done" && "Withdrawal submitted"}
            </DialogDescription>
          </DialogHeader>

          {wStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="space-y-1.5">
                <Label>Amount ({asset})</Label>
                <div className="relative">
                  <Input value={wAmount} onChange={(e) => setWAmount(e.target.value)} />
                  <button type="button" onClick={() => setWAmount(String(balance))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">MAX</button>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Destination Wallet Address</Label>
                <Input value={wAddress} onChange={(e) => setWAddress(e.target.value)} placeholder="0x… (must be on the same network)" className="font-mono text-xs" />
                <div className="text-[10px] text-muted-foreground">Sending on {network}. On-chain transfers are irreversible.</div>
              </div>
              <div className="rounded-lg bg-muted/30 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Network fee</span><span className="font-medium">{fmt(wFee)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">You send</span><span className="font-semibold">{fmt(Math.max(0, wAmtNum - wFee))} {asset}</span></div>
              </div>
              {wAmtNum > balance && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds available balance</div>}
              {wAddress.length > 0 && !addrValid && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Invalid wallet address</div>}
            </div>
          )}

          {wStage === "review" && (
            <div className="rounded-lg border bg-card p-4 space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-semibold">{fmt(wAmtNum)} {asset}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">From</span><span>{network} wallet</span></div>
              <div className="flex justify-between gap-2"><span className="text-muted-foreground">To</span><span className="font-mono text-[11px] text-right break-all">{wAddress}</span></div>
              <div className="flex justify-between border-t pt-2 mt-2"><span className="text-muted-foreground">Network fee</span><span>{fmt(wFee)}</span></div>
            </div>
          )}

          {wStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Broadcasting on {network}…</div><div className="text-[11px] text-muted-foreground mt-1">Awaiting block confirmation</div></div>}
          {wStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Withdrawal submitted</div><div className="text-xs text-muted-foreground">View it in the Transactions log below</div></div>}

          <DialogFooter>
            {wStage === "form" && (<><Button variant="outline" onClick={() => setWOpen(false)}>Cancel</Button><Button disabled={wAmtNum <= 0 || wAmtNum > balance || !addrValid} className="bg-brand-gradient text-primary-foreground" onClick={() => setWStage("review")}>Continue</Button></>)}
            {wStage === "review" && (<><Button variant="outline" onClick={() => setWStage("form")}>Back</Button><Button className="bg-brand-gradient text-primary-foreground" onClick={() => runAction("Wallet Withdrawal", wAmtNum, wAddress.trim(), setWStage)}>Confirm Withdrawal</Button></>)}
            {wStage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setWOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* DEPOSIT */}
      <Dialog open={dOpen} onOpenChange={setDOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Receive {asset}</DialogTitle>
            <DialogDescription>Share this address to receive {asset} on {network}.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 py-1">
            <div className="rounded-lg border bg-muted/30 p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Wallet address</div>
              <div className="font-mono text-xs break-all text-foreground">{address || "No wallet provisioned"}</div>
            </div>
            {address && (
              <Button variant="outline" onClick={() => copyAddr(address)}>
                {copied ? <Check className="size-4 mr-1" /> : <Copy className="size-4 mr-1" />} Copy address
              </Button>
            )}
            <div className="text-[10px] text-muted-foreground">Only send {asset} on {network}. Other assets may be lost permanently.</div>
          </div>
          <DialogFooter><Button onClick={() => setDOpen(false)}>Done</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      {/* TRANSFER */}
      <Dialog open={tOpen} onOpenChange={(o) => { setTOpen(o); if (!o) setTStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Transfer {asset}</DialogTitle>
            <DialogDescription>
              {tStage === "form" && `Send to another wallet on ${network}.`}
              {tStage === "processing" && "Bridging on-chain…"}
              {tStage === "done" && "Transfer submitted"}
            </DialogDescription>
          </DialogHeader>
          {tStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="space-y-1.5"><Label>Recipient address</Label><Input value={tAddress} onChange={(e) => setTAddress(e.target.value)} placeholder="0x…" className="font-mono text-xs" /></div>
              <div className="space-y-1.5"><Label>Amount ({asset})</Label><Input value={tAmount} onChange={(e) => setTAmount(e.target.value)} /></div>
              <div className="rounded-lg bg-muted/30 p-3 text-xs"><div className="flex justify-between"><span className="text-muted-foreground">Bridge fee</span><span>$0.50</span></div><div className="flex justify-between"><span className="text-muted-foreground">ETA</span><span>~30s</span></div></div>
              {tAmtNum > balance && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds balance</div>}
            </div>
          )}
          {tStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Bridging on {network}…</div></div>}
          {tStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Transfer submitted</div></div>}
          <DialogFooter>
            {tStage === "form" && <><Button variant="outline" onClick={() => setTOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={tAmtNum <= 0 || tAmtNum > balance || !tAddrValid} onClick={() => runAction("Wallet Transfer", tAmtNum, tAddress.trim(), setTStage)}>Confirm Transfer</Button></>}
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
                <div className="rounded-md border bg-muted/30 px-3 h-9 flex items-center text-sm">{asset} · {network} — {fmt(balance)}</div>
              </div>
              <div className="space-y-1.5"><Label>To</Label>
                <select value={sTo} onChange={(e) => setSTo(e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  {["USDT","DAI","EURC"].map(a => <option key={a} value={a}>{a} · {network}</option>)}
                </select>
              </div>
              <div className="space-y-1.5"><Label>Amount ({asset})</Label><Input value={sAmount} onChange={(e) => setSAmount(e.target.value)} /></div>
              <div className="rounded-lg bg-muted/30 p-3 text-xs space-y-1"><div className="flex justify-between"><span className="text-muted-foreground">Rate</span><span>1 {asset} ≈ 0.9997 {sTo}</span></div><div className="flex justify-between"><span className="text-muted-foreground">You receive</span><span className="font-semibold">{fmt(sAmtNum * 0.9997)} {sTo}</span></div></div>
              {sAmtNum > balance && <div className="text-xs text-destructive flex items-center gap-1"><AlertTriangle className="size-3" /> Exceeds balance</div>}
            </div>
          )}
          {sStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Swapping on-chain…</div></div>}
          {sStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Swap completed</div></div>}
          <DialogFooter>
            {sStage === "form" && <><Button variant="outline" onClick={() => setSOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={sAmtNum <= 0 || sAmtNum > balance} onClick={() => runAction("Token Swap", sAmtNum, undefined, setSStage)}>Confirm Swap</Button></>}
            {sStage === "done" && <Button onClick={() => setSOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* YIELD */}
      <Dialog open={yOpen} onOpenChange={(o) => { setYOpen(o); if (!o) setYStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Stake for Yield</DialogTitle>
            <DialogDescription>Allocate idle stablecoins to vetted DeFi vaults.</DialogDescription>
          </DialogHeader>
          {yStage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="rounded-lg border bg-muted/30 p-3 text-xs space-y-1">
                <div className="flex justify-between"><span className="text-muted-foreground">Vault</span><span className="font-medium">Aave v3 · {asset}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">APY</span><span className="font-semibold text-success">4.8%</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Network</span><span>{network}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Currently staked</span><span>{fmt(yieldStaked)}</span></div>
              </div>
              <div className="space-y-1.5"><Label>Amount to stake ({asset})</Label><Input value={yAmount} onChange={(e) => setYAmount(e.target.value)} /></div>
              <div className="text-[10px] text-muted-foreground">Withdrawals available instantly. Smart-contract risk applies.</div>
            </div>
          )}
          {yStage === "processing" && <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm">Depositing to vault…</div></div>}
          {yStage === "done" && <div className="py-6 text-center space-y-2"><CheckCircle2 className="size-12 mx-auto text-success" /><div className="font-semibold">Staked successfully</div><div className="text-xs text-muted-foreground">Earning 4.8% APY</div></div>}
          <DialogFooter>
            {yStage === "form" && <><Button variant="outline" onClick={() => setYOpen(false)}>Cancel</Button><Button className="bg-brand-gradient text-primary-foreground" disabled={yAmtNum <= 0} onClick={() => runAction("Yield Deposit", yAmtNum, undefined, setYStage)}>Stake</Button></>}
            {yStage === "done" && <Button onClick={() => setYOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Hidden util ref for ArrowDownToLine to avoid unused-import warning if tree-shaken */}
      <ArrowDownToLine className="hidden" />
      <Globe className="hidden" />
    </div>
  );
}

function TransactionsTable({ txs, onOpen }: { txs: any[]; onOpen: (txNumber: string) => void }) {
  const [pageSize, setPageSize] = useState<number>(10);
  const [page, setPage] = useState(0);
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [networkFilter, setNetworkFilter] = useState<string>("all");

  const types = Array.from(new Set(txs.map(t => t.tx_type))).sort();
  const networks = Array.from(new Set(txs.map(t => t.network).filter(Boolean))).sort();

  const filtered = txs.filter(t =>
    (typeFilter === "all" || t.tx_type === typeFilter) &&
    (networkFilter === "all" || t.network === networkFilter),
  );

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages - 1);
  const slice = filtered.slice(safePage * pageSize, safePage * pageSize + pageSize);

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(0); }}
          className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
        >
          <option value="all">All types</option>
          {types.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
        <select
          value={networkFilter}
          onChange={(e) => { setNetworkFilter(e.target.value); setPage(0); }}
          className="h-8 rounded-md border border-input bg-transparent px-2 text-xs"
        >
          <option value="all">All networks</option>
          {networks.map(n => <option key={n} value={n}>{n}</option>)}
        </select>
        <div className="text-[11px] text-muted-foreground ml-auto">{filtered.length} txns</div>
      </div>

      <div className="-mx-2 overflow-x-auto">
        <table className="w-full min-w-[680px] text-sm">
          <thead>
            <tr className="text-left text-[10px] uppercase tracking-wider text-muted-foreground border-b">
              <th className="px-2 py-2 w-10">#</th>
              <th className="px-2 py-2">Type</th>
              <th className="px-2 py-2">Reference</th>
              <th className="px-2 py-2 text-right">Amount</th>
              <th className="px-2 py-2">Network</th>
              <th className="px-2 py-2">Hash</th>
              <th className="px-2 py-2">Status</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((t: any, i: number) => {
              const inboundRow = ["Financing Sent to Merchant", "Escrow Released", "Buyer Repayment Received", "Settlement Distribution"].includes(t.tx_type);
              return (
                <tr key={t.id} onClick={() => onOpen(t.tx_number)} className="border-b last:border-0 hover:bg-muted/40 cursor-pointer transition">
                  <td className="px-2 py-2.5 text-xs text-muted-foreground font-mono">{safePage * pageSize + i + 1}</td>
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
                    {inboundRow ? "+" : "-"}{fmt(Number(t.amount))}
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

      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 mt-2 border-t">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          Rows per page
          <select
            value={pageSize}
            onChange={(e) => { setPageSize(Number(e.target.value)); setPage(0); }}
            className="h-7 rounded-md border border-input bg-transparent px-2 text-xs"
          >
            <option value={10}>10</option>
            <option value={50}>50</option>
            <option value={100}>100</option>
          </select>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Button size="sm" variant="outline" className="h-7 px-2" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>Prev</Button>
          <span className="text-muted-foreground">Page {safePage + 1} of {totalPages}</span>
          <Button size="sm" variant="outline" className="h-7 px-2" disabled={safePage >= totalPages - 1} onClick={() => setPage(safePage + 1)}>Next</Button>
        </div>
      </div>
    </div>
  );
}
