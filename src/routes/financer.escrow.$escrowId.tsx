import { createFileRoute, Link, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { escrows } from "@/lib/mock-data";
import { ArrowLeft, Lock, Network, ShieldCheck, Clock, Banknote, Building2, Users, FileCheck, ExternalLink, Wallet, ArrowRight, Scale, Globe2, Send, XCircle, Download, Copy, Check, Loader2 } from "lucide-react";

export const Route = createFileRoute("/financer/escrow/$escrowId")({
  loader: ({ params }) => {
    const found = escrows.find((x) => x.id === params.escrowId);
    if (found) return { escrow: found };
    // Synthesize a stub escrow for IDs created on-the-fly via the AR pipeline
    // (instance-only — info disappears on reload, which is expected).
    const seed = params.escrowId;
    const stub = {
      id: seed,
      merchant: "Helios Logistics",
      buyer: "Apex Distribution",
      invoice: "INV-" + (10000 + (parseInt(seed.replace(/\D/g, "")) % 999)),
      amount: 115200,
      asset: "USDC",
      network: "Polygon",
      wallet: "0x" + seed.replace(/\D/g, "").padEnd(8, "0") + "Ae07Fd1eA1aE7C2C97e6e89cDa8be1A8F" .slice(0, 32),
      contract: "0xNEW…" + seed.slice(-4),
      multisig: "3-of-5",
      status: "Smart Contract Created" as const,
      created: "Jun 09, 2026",
      maturity: "Aug 30, 2026",
      interestRate: "9.2%",
      ytdContribution: 0,
    };
    return { escrow: stub };
  },
  component: EscrowDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load escrow</h2>
          <p className="text-sm text-muted-foreground mb-4">{error.message}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { escrowId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Escrow {escrowId} not found</h2>
          <Link to="/financer/escrow" className="text-primary text-sm mt-2 inline-block">Back to escrow</Link>
        </div>
      </div>
    );
  },
});

function EscrowDetail() {
  const { escrow } = Route.useLoaderData();
  const navigate = useNavigate();
  const principal = escrow.amount;
  const interest = Math.round(principal * 0.018);
  const fee = Math.round(principal * 0.004);
  const merchantNet = principal - interest - fee;
  const [action, setAction] = useState<"fund" | "release" | "cancel" | null>(null);
  const [stage, setStage] = useState<"form" | "sign" | "done">("form");
  const [copied, setCopied] = useState(false);
  const [status, setStatus] = useState(escrow.status);

  function copyAddr() { navigator.clipboard?.writeText(escrow.wallet); setCopied(true); setTimeout(() => setCopied(false), 1500); }
  function exportRecord() {
    const csv = `id,merchant,buyer,invoice,amount,asset,network,wallet,status\n${escrow.id},${escrow.merchant},${escrow.buyer},${escrow.invoice},${escrow.amount},${escrow.asset},${escrow.network},${escrow.wallet},${status}`;
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob); const a = document.createElement("a"); a.href = url; a.download = `${escrow.id}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  function confirm() {
    setStage("sign");
    setTimeout(() => {
      setStage("done");
      if (action === "fund") setStatus("Funded");
      if (action === "release") setStatus("Released");
      if (action === "cancel") setStatus("Closed");
    }, 1200);
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <button onClick={() => navigate({ to: "/financer/escrow" })} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
        <ArrowLeft className="size-4" /> Back to escrow
      </button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">Escrow Contract</div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-[1.1]">{escrow.id}</h1>
          <p className="mt-2 text-sm max-w-xl text-muted-foreground">Smart-contract lock holding ${principal.toLocaleString()} against {escrow.invoice} for {escrow.merchant}.</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <StatusBadge status={status} />
          <Button variant="outline" size="sm" onClick={exportRecord}><Download className="size-3.5 mr-1.5" /> Export</Button>
          <Button variant="outline" size="sm"><ExternalLink className="size-3.5 mr-1.5" /> Explorer</Button>
        </div>
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-4 mb-6 flex flex-wrap items-center gap-3">
        <div className="flex-1 min-w-[260px]">
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Escrow Wallet · share with buyer</div>
          <button onClick={copyAddr} className="inline-flex items-center gap-2 font-mono text-xs text-foreground hover:text-primary">
            {escrow.wallet}
            {copied ? <Check className="size-3.5 text-success" /> : <Copy className="size-3.5" />}
          </button>
        </div>
        <div className="flex gap-2">
          {(status === "Smart Contract Created" || status === "Waiting for Funding" || status === "Draft") && (
            <Button size="sm" className="bg-brand-gradient text-primary-foreground" onClick={() => { setAction("fund"); setStage("form"); }}><Banknote className="size-3.5 mr-1" /> Fund Escrow</Button>
          )}
          {(status === "Payment Received" || status === "Funded" || status === "Awaiting Payment") && (
            <Button size="sm" className="bg-brand-gradient text-primary-foreground" onClick={() => { setAction("release"); setStage("form"); }}><Send className="size-3.5 mr-1" /> Release Payment</Button>
          )}
          {status !== "Closed" && status !== "Released" && (
            <Button size="sm" variant="outline" className="text-destructive" onClick={() => { setAction("cancel"); setStage("form"); }}><XCircle className="size-3.5 mr-1" /> Cancel</Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Kpi icon={<Banknote className="size-4" />} label="Locked Amount" value={`$${principal.toLocaleString()}`} hint={`${escrow.asset} · ${escrow.network}`} />
        <Kpi icon={<Clock className="size-4" />} label="Maturity" value={escrow.maturity} hint={`Created ${escrow.created}`} />
        <Kpi icon={<ShieldCheck className="size-4" />} label="Multisig" value={escrow.multisig} hint="MPC vault" />
        <Kpi icon={<Network className="size-4" />} label="Interest Rate" value={escrow.interestRate} hint="APR · accruing" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Settlement Waterfall" description="Order of release once the buyer repays into escrow.">
            <ul className="space-y-3">
              <Step icon={<Users className="size-4" />} label="Buyer repayment received" sub="Webhook from buyer ERP confirms wire/USDC transfer to escrow address." status="Pending" />
              <Step icon={<Lock className="size-4" />} label="Escrow contract validates" sub="On-chain conditions: amount, asset, sender allowlist, maturity window." status="Auto" />
              <Step icon={<Banknote className="size-4" />} label={`Principal → Financer ($${principal.toLocaleString()})`} sub="Released to financer treasury wallet." status="Locked" />
              <Step icon={<Banknote className="size-4" />} label={`Interest payout ($${interest.toLocaleString()})`} sub="Accrued at 8.7% APR over 60 days." status="Locked" />
              <Step icon={<Wallet className="size-4" />} label={`Merchant residual ($${merchantNet.toLocaleString()})`} sub={`Net of $${fee.toLocaleString()} platform fee.`} status="Locked" />
            </ul>
          </SectionCard>

          <SectionCard title="On-Chain Anchors" description="Hashes and transactions recorded for audit.">
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <Row k="Escrow contract" v="0x9aF2…c12bD" mono />
              <Row k="Pledge tx" v="0x71be…8a0f" mono />
              <Row k="Document hash" v="0x52ad…7c91" mono />
              <Row k="Token" v="USDC (0x2791…0174)" mono />
              <Row k="Funded block" v="#56,221,049" mono />
              <Row k="Confirmations" v="412" />
            </div>
          </SectionCard>

          <SectionCard title="Lifecycle Timeline">
            <ol className="relative border-l border-border ml-3 space-y-4">
              <Time t="May 28, 2026 · 10:14 UTC" label="Escrow contract deployed" />
              <Time t="May 28, 2026 · 10:16 UTC" label="Funds locked by financer (3-of-5 multisig)" />
              <Time t="May 30, 2026 · 09:02 UTC" label="Compliance check passed (Chainalysis 4/100)" />
              <Time t="Jun 18, 2026 · est." label="Maturity & buyer repayment expected" />
              <Time t="Jun 18, 2026 · est." label="Auto-distribution to financer + merchant" />
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Counterparties">
            <div className="space-y-3 text-sm">
              <Party icon={<Building2 className="size-4" />} role="Merchant" name={escrow.merchant} sub="KYB verified · Tier 1" />
              <Party icon={<Users className="size-4" />} role="Buyer/Obligor" name={escrow.buyer} sub="Funds escrow wallet directly" />
              <Party icon={<Wallet className="size-4" />} role="Financer wallet" name="0x4d12…aF09" sub="Fireblocks vault · MAS-regulated" />
            </div>
          </SectionCard>

          <SectionCard title="Compliance">
            <ul className="space-y-2 text-sm">
              <ComplianceRow icon={<ShieldCheck className="size-4" />} label="AML (Chainalysis)" val="4 / 100" tone="text-success" />
              <ComplianceRow icon={<Globe2 className="size-4" />} label="Travel Rule (TRP)" val="Sent" tone="text-success" />
              <ComplianceRow icon={<Scale className="size-4" />} label="Sanctions (OFAC/MAS)" val="Clear" tone="text-success" />
              <ComplianceRow icon={<FileCheck className="size-4" />} label="Jurisdiction" val="MAS · SG" tone="text-foreground" />
            </ul>
          </SectionCard>

          <SectionCard title="Linked Documents">
            <ul className="space-y-2 text-sm">
              <DocRow name="Pledge Agreement" id="CTR-2210" />
              <DocRow name="Financing Agreement" id="CTR-2211" />
              <DocRow name="Invoice" id={escrow.invoice} />
              <DocRow name="Bill of Lading" id="BOL-44102" />
            </ul>
          </SectionCard>
        </div>
      </div>

      <Dialog open={action !== null} onOpenChange={(o) => { if (!o) { setAction(null); setStage("form"); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {action === "fund" && `Fund Escrow — ${escrow.id}`}
              {action === "release" && `Release Payment — ${escrow.id}`}
              {action === "cancel" && `Cancel Escrow — ${escrow.id}`}
            </DialogTitle>
            <DialogDescription>
              {stage === "form" && "On-chain signing required via your MPC wallet."}
              {stage === "sign" && "Awaiting wallet confirmation on-chain…"}
              {stage === "done" && "Transaction confirmed."}
            </DialogDescription>
          </DialogHeader>
          {stage === "form" && action && (
            <div className="grid gap-2 py-1 text-sm">
              <Row k="Wallet" v={`${escrow.wallet.slice(0, 10)}…${escrow.wallet.slice(-6)}`} mono />
              <Row k="Network" v={`${escrow.network} · ${escrow.asset}`} />
              {action === "release" ? (
                <>
                  <Row k="Settlement amount" v={`$${principal.toLocaleString()}`} />
                  <Row k="– Interest (auto)" v={`$${interest.toLocaleString()}`} />
                  <Row k="– Platform fee" v={`$${fee.toLocaleString()}`} />
                  <Row k="→ Financer payout" v={`$${(principal - merchantNet).toLocaleString()}`} />
                  <Row k="→ Merchant payout" v={`$${merchantNet.toLocaleString()}`} bold />
                </>
              ) : action === "fund" ? (
                <Row k="Amount to lock" v={`$${principal.toLocaleString()}`} bold />
              ) : (
                <div className="text-xs text-muted-foreground">Cancelling will close the contract and refund locked balance to the financier treasury.</div>
              )}
            </div>
          )}
          {stage === "sign" && (
            <div className="py-10 text-center">
              <Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" />
              <div className="text-sm font-medium">Broadcasting on {escrow.network}…</div>
              <div className="text-xs text-muted-foreground mt-1">Awaiting MPC signature ({escrow.multisig})</div>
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
              <Button className="bg-brand-gradient text-primary-foreground" onClick={confirm}>Sign with Wallet</Button>
            </>)}
            {stage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setAction(null)}>Close</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Kpi({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        <span className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
      </div>
      <div className="mt-3 text-[22px] font-bold tracking-tight">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>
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
function Step({ icon, label, sub, status }: { icon: React.ReactNode; label: string; sub: string; status: string }) {
  return (
    <li className="flex gap-3 items-start">
      <span className="size-8 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <div className="text-sm font-medium">{label}</div>
          <StatusBadge status={status} />
        </div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
      <ArrowRight className="size-4 text-muted-foreground mt-2" />
    </li>
  );
}
function Time({ t, label }: { t: string; label: string }) {
  return (
    <li className="ml-4">
      <div className="absolute -left-1.5 size-3 rounded-full bg-primary" />
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t}</div>
      <div className="text-sm">{label}</div>
    </li>
  );
}
function Party({ icon, role, name, sub }: { icon: React.ReactNode; role: string; name: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/60 last:border-0">
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium">{name}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}
function ComplianceRow({ icon, label, val, tone }: { icon: React.ReactNode; label: string; val: string; tone: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="flex items-center gap-2"><span className="text-primary">{icon}</span>{label}</span>
      <span className={"font-semibold " + tone}>{val}</span>
    </li>
  );
}
function DocRow({ name, id }: { name: string; id: string }) {
  return (
    <li className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0">
      <span>{name}</span>
      <code className="text-xs text-muted-foreground">{id}</code>
    </li>
  );
}
