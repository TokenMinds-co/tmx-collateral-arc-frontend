import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { escrows, type EscrowRecord, type EscrowStatus } from "@/lib/mock-data";
import { ArrowRight, Plus, Wallet, Banknote, Send, XCircle, Download, Copy, Check, Loader2, ShieldCheck, Activity, Coins, CalendarClock, Clock } from "lucide-react";

export const Route = createFileRoute("/financer/escrow/")({
  component: Escrow,
});

const STATUS_OPTIONS: EscrowStatus[] = [
  "Draft", "Smart Contract Created", "Waiting for Funding", "Funded", "Awaiting Payment", "Payment Received", "Released", "Closed",
];

type ActionKind = "create" | "fund" | "release" | "cancel" | null;

function Escrow() {
  const navigate = useNavigate();
  const [rows, setRows] = useState<EscrowRecord[]>(escrows);
  const [action, setAction] = useState<ActionKind>(null);
  const [active, setActive] = useState<EscrowRecord | null>(null);
  const [stage, setStage] = useState<"form" | "sign" | "done">("form");
  const [copied, setCopied] = useState<string | null>(null);

  // Create form state
  const [cMerchant, setCMerchant] = useState("Atlas Trading");
  const [cBuyer, setCBuyer] = useState("Global Imports Ltd");
  const [cInvoice, setCInvoice] = useState("INV-10031");
  const [cAmount, setCAmount] = useState("75000");
  const [cNetwork, setCNetwork] = useState("Polygon · USDC");

  const totalYtd = rows.reduce((s, r) => s + r.ytdContribution, 0);
  const active_ct = rows.filter(r => !["Closed", "Draft"].includes(r.status)).length;
  const waitingFunding = rows.filter(r => r.status === "Waiting for Funding" || r.status === "Smart Contract Created").length;
  const awaitingPayment = rows.filter(r => r.status === "Awaiting Payment" || r.status === "Funded").length;
  const releasedThisMonth = rows.filter(r => r.status === "Released").reduce((s, r) => s + r.amount, 0);

  function copy(addr: string) {
    navigator.clipboard?.writeText(addr);
    setCopied(addr);
    setTimeout(() => setCopied(null), 1500);
  }
  function openAction(r: EscrowRecord | null, k: ActionKind) {
    setActive(r); setAction(k); setStage("form");
  }
  function exportRow(r: EscrowRecord) {
    const csv = `id,merchant,buyer,invoice,amount,asset,network,wallet,status,created,maturity\n${r.id},${r.merchant},${r.buyer},${r.invoice},${r.amount},${r.asset},${r.network},${r.wallet},${r.status},${r.created},${r.maturity}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `${r.id}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  function confirmAction() {
    setStage("sign");
    setTimeout(() => {
      setStage("done");
      if (action === "create") {
        const newId = `ESC-${3308 + rows.length}`;
        setRows([{ id: newId, merchant: cMerchant, buyer: cBuyer, invoice: cInvoice, amount: Number(cAmount) || 0, asset: "USDC", network: cNetwork.split(" · ")[0], wallet: "0x" + Math.random().toString(16).slice(2, 42).padEnd(40, "0"), contract: "0x" + Math.random().toString(16).slice(2, 10) + "…" + Math.random().toString(16).slice(2, 6), multisig: "3-of-5", status: "Smart Contract Created", created: "Jun 10, 2026", maturity: "Aug 09, 2026", interestRate: "8.7%", ytdContribution: 0 }, ...rows]);
      } else if (active) {
        const next: EscrowStatus = action === "fund" ? "Funded" : action === "release" ? "Released" : "Closed";
        setRows(rows.map(r => r.id === active.id ? { ...r, status: next } : r));
      }
    }, 1200);
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <PageHeader
        eyebrow="On-chain Settlement"
        title="Escrow Management"
        subtitle="Create, fund, and release smart-contract escrows backing every financed receivable."
        actions={
          <Button className="bg-brand-gradient text-primary-foreground" onClick={() => openAction(null, "create")}>
            <Plus className="size-4 mr-1" /> Create Escrow
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <KpiCard label="Annual Escrow Volume" value={`$${(totalYtd / 1_000_000).toFixed(2)}M`} hint="YTD across all contracts" icon={<Coins className="size-4" />} trend={{ value: "12.4%", positive: true }} />
        <KpiCard label="Active Escrows" value={String(active_ct)} hint="excluding draft & closed" icon={<Activity className="size-4" />} />
        <KpiCard label="Waiting for Funding" value={String(waitingFunding)} hint="contracts deployed" icon={<Clock className="size-4" />} />
        <KpiCard label="Awaiting Payment" value={String(awaitingPayment)} hint="funded · pending buyer" icon={<CalendarClock className="size-4" />} />
        <KpiCard label="Released This Month" value={`$${(releasedThisMonth / 1000).toFixed(0)}K`} hint="settled to financer + merchant" icon={<Send className="size-4" />} />
      </div>

      <SectionCard title="Escrow Lifecycle" description="Each escrow flows through the same on-chain sequence." className="mb-6">
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {["Draft", "Smart Contract Created", "Waiting for Funding", "Funded", "Awaiting Payment", "Payment Received", "Released", "Closed"].map((s, i, arr) => (
            <span key={s} className="flex items-center gap-2">
              <span className="rounded-full border bg-card-muted/60 px-3 py-1.5 text-xs font-medium">{s}</span>
              {i < arr.length - 1 && <ArrowRight className="size-3.5 text-muted-foreground" />}
            </span>
          ))}
        </div>
      </SectionCard>

      <DataTable
        data={rows}
        searchKeys={["id", "merchant", "invoice", "buyer", "wallet"]}
        onRowClick={(r) => navigate({ to: "/financer/escrow/$escrowId", params: { escrowId: r.id } })}
        filters={[{
          key: "status", label: "Status",
          options: STATUS_OPTIONS.map(v => ({ label: v, value: v })),
        }]}
        columns={[
          { key: "id", header: "Escrow ID" },
          { key: "merchant", header: "Merchant" },
          { key: "buyer", header: "Buyer" },
          { key: "invoice", header: "Invoice" },
          { key: "amount", header: "Amount", render: r => `$${r.amount.toLocaleString()}`, sortValue: r => r.amount },
          { key: "wallet", header: "Wallet", render: r => (
            <button onClick={(e) => { e.stopPropagation(); copy(r.wallet); }} className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted-foreground hover:text-foreground">
              {r.wallet.slice(0, 6)}…{r.wallet.slice(-4)}
              {copied === r.wallet ? <Check className="size-3 text-success" /> : <Copy className="size-3" />}
            </button>
          ) },
          { key: "network", header: "Network", render: r => <span className="text-xs">{r.network} · {r.asset}</span> },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "act", header: "", render: r => (
            <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              {(r.status === "Smart Contract Created" || r.status === "Waiting for Funding" || r.status === "Draft") && (
                <Button size="sm" className="bg-brand-gradient text-primary-foreground h-7 px-2 text-xs" onClick={() => openAction(r, "fund")}>Fund</Button>
              )}
              {(r.status === "Payment Received" || r.status === "Funded") && (
                <Button size="sm" variant="outline" className="h-7 px-2 text-xs" onClick={() => openAction(r, "release")}>Release</Button>
              )}
              {r.status !== "Closed" && r.status !== "Released" && (
                <Button size="sm" variant="ghost" className="h-7 px-2 text-xs text-destructive" onClick={() => openAction(r, "cancel")}>Cancel</Button>
              )}
              <Button size="sm" variant="ghost" className="h-7 w-7 p-0" title="Export" onClick={() => exportRow(r)}><Download className="size-3.5" /></Button>
            </div>
          ) },
        ]}
      />

      <Dialog open={action !== null} onOpenChange={(o) => { if (!o) { setAction(null); setActive(null); setStage("form"); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {action === "create" && "Create Escrow Account"}
              {action === "fund" && `Fund Escrow — ${active?.id}`}
              {action === "release" && `Release Payment — ${active?.id}`}
              {action === "cancel" && `Cancel Escrow — ${active?.id}`}
            </DialogTitle>
            <DialogDescription>
              {stage === "form" && action === "create" && "Deploy a new smart-contract escrow. Wallet signature required."}
              {stage === "form" && action === "fund" && "Lock financer capital into the escrow contract."}
              {stage === "form" && action === "release" && "Release locked funds to financier and merchant net of interest."}
              {stage === "form" && action === "cancel" && "Cancel and refund any locked balance."}
              {stage === "sign" && "Awaiting wallet confirmation on-chain…"}
              {stage === "done" && "Transaction confirmed."}
            </DialogDescription>
          </DialogHeader>

          {stage === "form" && action === "create" && (
            <div className="grid gap-3 py-1 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Merchant</Label><Input value={cMerchant} onChange={e => setCMerchant(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>Buyer</Label><Input value={cBuyer} onChange={e => setCBuyer(e.target.value)} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Invoice</Label><Input value={cInvoice} onChange={e => setCInvoice(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>Amount (USD)</Label><Input value={cAmount} onChange={e => setCAmount(e.target.value)} /></div>
              </div>
              <div className="space-y-1.5"><Label>Network</Label>
                <select value={cNetwork} onChange={e => setCNetwork(e.target.value)} className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm">
                  <option>Polygon · USDC</option><option>Base · USDC</option><option>Ethereum · USDT</option>
                </select>
              </div>
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs">
                <div className="flex items-center gap-2 mb-1"><ShieldCheck className="size-3.5 text-primary" /> Multisig <span className="font-semibold ml-1">3-of-5</span></div>
                Deploying this escrow will issue a new wallet address and require an on-chain signature from your MPC wallet.
              </div>
            </div>
          )}

          {stage === "form" && action && action !== "create" && active && (
            <div className="grid gap-2 py-1 text-sm">
              <Row k="Wallet" v={`${active.wallet.slice(0, 8)}…${active.wallet.slice(-6)}`} mono />
              <Row k="Network" v={`${active.network} · ${active.asset}`} />
              {action === "release" ? (
                <>
                  <Row k="Settlement amount" v={`$${active.amount.toLocaleString()}`} />
                  <Row k="– Interest" v={`$${Math.round(active.amount * 0.018).toLocaleString()}`} />
                  <Row k="– Platform fee" v={`$${Math.round(active.amount * 0.004).toLocaleString()}`} />
                  <Row k="→ Financer payout" v={`$${(active.amount - Math.round(active.amount * 0.018) - Math.round(active.amount * 0.004) + Math.round(active.amount * 0.018)).toLocaleString()}`} />
                  <Row k="→ Merchant residual" v={`$${(active.amount - Math.round(active.amount * 0.018) - Math.round(active.amount * 0.004)).toLocaleString()}`} bold />
                </>
              ) : action === "fund" ? (
                <Row k="Amount to lock" v={`$${active.amount.toLocaleString()}`} bold />
              ) : (
                <div className="text-xs text-muted-foreground">Cancelling will close the contract and refund locked balance to the financier treasury.</div>
              )}
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs mt-2 flex items-start gap-2">
                <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                On-chain signing required. Your wallet will prompt for a {active.multisig} signature.
              </div>
            </div>
          )}

          {stage === "sign" && (
            <div className="py-10 text-center">
              <Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" />
              <div className="text-sm font-medium">Broadcasting on {(active?.network) || cNetwork.split(" · ")[0]}…</div>
              <div className="text-xs text-muted-foreground mt-1">Awaiting MPC wallet signature</div>
            </div>
          )}
          {stage === "done" && (
            <div className="py-6 text-center space-y-2">
              <div className="mx-auto size-12 rounded-full bg-success/15 grid place-items-center"><Check className="size-6 text-success" /></div>
              <div className="font-semibold">Confirmed on-chain</div>
              <div className="text-xs text-muted-foreground">Tx 0x{Math.random().toString(16).slice(2, 10)}…{Math.random().toString(16).slice(2, 6)}</div>
            </div>
          )}

          <DialogFooter>
            {stage === "form" && (<>
              <Button variant="outline" onClick={() => setAction(null)}>Cancel</Button>
              <Button className="bg-brand-gradient text-primary-foreground" onClick={confirmAction}>
                {action === "create" && (<><Plus className="size-3.5 mr-1" /> Deploy Contract</>)}
                {action === "fund" && (<><Banknote className="size-3.5 mr-1" /> Sign & Fund</>)}
                {action === "release" && (<><Send className="size-3.5 mr-1" /> Sign & Release</>)}
                {action === "cancel" && (<><XCircle className="size-3.5 mr-1" /> Sign & Cancel</>)}
              </Button>
            </>)}
            {stage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => { setAction(null); setStage("form"); }}>Close</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Row({ k, v, mono, bold }: { k: string; v: string; mono?: boolean; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-muted-foreground text-xs">{k}</span>
      <span className={`${mono ? "font-mono " : ""}${bold ? "font-semibold " : ""}text-xs`}>{v}</span>
    </div>
  );
}
