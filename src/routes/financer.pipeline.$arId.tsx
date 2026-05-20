import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SectionCard } from "@/components/portal-shell";
import {
  pipelineItems, pipelineStages, nextActionFor, transactions, buyerProfiles, financerMerchants,
  type PipelineItem, type PipelineStage,
} from "@/lib/mock-data";
import {
  ArrowLeft, Check, X, FileQuestion, Lock, Banknote, Send, Loader2,
  ShieldCheck, Wallet, Copy, ExternalLink, AlertCircle, CheckCircle2, ArrowRight, Plus,
  Building2, User, Globe, TrendingUp, FileText, Activity, Receipt, ArrowDownLeft, ArrowUpRight, XCircle,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/financer/pipeline/$arId")({
  loader: ({ params }) => {
    const item = pipelineItems.find(i => i.arId === params.arId);
    if (!item) throw notFound();
    return { item };
  },
  component: PipelineDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load AR</h2>
          <p className="text-sm text-muted-foreground mb-4">{error.message}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { arId } = Route.useParams();
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">AR {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">Back to pipeline</Link>
        </div>
      </div>
    );
  },
});

type ActionKind = "approve" | "reject" | "evidence" | "create-escrow" | "fund" | "release" | "close" | "cancel-escrow" | null;

function PipelineDetail() {
  const { item: initial } = Route.useLoaderData();
  const [item, setItem] = useState<PipelineItem>(initial);
  const [action, setAction] = useState<ActionKind>(null);
  const [stage, setStageDlg] = useState<"form" | "sign" | "done">("form");
  const [note, setNote] = useState("");

  // Create-escrow form
  const [eAsset, setEAsset] = useState("USDC");
  const [eNetwork, setENetwork] = useState("Polygon");
  const [eMaturity, setEMaturity] = useState("Aug 30, 2026");
  const [eApr, setEApr] = useState(item.apr);
  const [eAmount, setEAmount] = useState(String(item.invoiceAmount));

  const next = nextActionFor(item.stage);
  const stageIdx = pipelineStages.indexOf(item.stage);
  const treasuryBalance = 4_530_000;

  function openAction(k: ActionKind) { setAction(k); setStageDlg("form"); }
  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }

  function advance(toStage: PipelineStage, patch: Partial<PipelineItem> = {}) {
    setStageDlg("sign");
    setTimeout(() => {
      setItem(prev => ({ ...prev, stage: toStage, ...patch }));
      setStageDlg("done");
    }, 1200);
  }

  function confirmAction() {
    if (!action) return;
    if (action === "approve") {
      advance("Approved");
    } else if (action === "reject") {
      advance("Closed");
    } else if (action === "evidence") {
      setStageDlg("sign");
      setTimeout(() => { setStageDlg("done"); toast.success("Evidence request sent to merchant"); }, 900);
    } else if (action === "create-escrow") {
      const newAddr = "0x" + Array.from({ length: 40 }, () => "0123456789abcdef"[Math.floor(Math.random() * 16)]).join("");
      advance("Escrow Locked", {
        escrowId: "ESC-" + (3400 + Math.floor(Math.random() * 500)),
        escrowAddress: newAddr,
        asset: eAsset,
        network: eNetwork,
        maturity: eMaturity,
        apr: eApr,
        invoiceAmount: Number(eAmount) || item.invoiceAmount,
      });
    } else if (action === "fund") {
      advance("Funded");
    } else if (action === "release") {
      advance("Released");
    } else if (action === "close") {
      advance("Closed");
    } else if (action === "cancel-escrow") {
      advance("Closed");
    }
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="mb-6">
        <Link to="/financer/pipeline" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> AR Pipeline
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <div className="font-mono text-xs text-muted-foreground">{item.arId}</div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">{item.merchant}</h1>
            <div className="text-sm text-muted-foreground mt-0.5">Buyer · {item.buyer}</div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Current Stage</div>
            <div className="px-3 py-1.5 rounded-full bg-brand-gradient text-white text-xs font-semibold shadow-soft">{item.stage}</div>
          </div>
        </div>

        {/* Stage progress strip */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {pipelineStages.map((s, idx) => {
            const done = idx < stageIdx;
            const current = idx === stageIdx;
            const closed = item.stage === "Closed";
            const reached = closed || done || current;
            return (
              <div key={s} className="flex items-center gap-1 shrink-0">
                <div className={cn(
                  "px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap ring-1",
                  current ? "bg-brand-gradient text-white ring-transparent shadow-soft" :
                  reached ? "bg-success/15 text-success ring-success/30" :
                  "bg-muted/40 text-muted-foreground ring-border",
                )}>
                  {reached && !current && <CheckCircle2 className="size-2.5 inline mr-1" />}
                  {s}
                </div>
                {idx < pipelineStages.length - 1 && <ArrowRight className="size-3 text-muted-foreground/50" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Integrated Escrow Lifecycle — only if escrow exists or stage past Approved */}
      <EscrowIntegratedPanel item={item} onAction={(k) => openAction(k)} copy={copy} />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT: details */}
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Receivable & Collateral">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Fact label="Invoice value" value={`$${item.invoiceAmount.toLocaleString()}`} />
              <Fact label="Advance amount" value={`$${item.advanceAmount.toLocaleString()}`} />
              <Fact label="Collateral value" value={`$${item.collateralValue.toLocaleString()}`} />
              <Fact label="Coverage" value={`${(item.collateralValue / item.advanceAmount).toFixed(2)}x`} />
              <Fact label="APR" value={item.apr} />
              <Fact label="Due date" value={item.dueDate} />
              <Fact label="Risk score" value={`${item.riskScore}/100`} valueClass={item.riskScore >= 85 ? "text-success" : item.riskScore >= 70 ? "text-warning-foreground" : "text-destructive"} />
              <Fact label="Submitted" value={item.submittedOn} />
            </div>
          </SectionCard>

          <CounterpartyCard item={item} />

          <SettlementWaterfall item={item} />

          <RelatedTransactions item={item} />

          <DocumentsCard arId={item.arId} />
        </div>

        {/* RIGHT: action panel */}
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card shadow-soft overflow-hidden sticky top-6">
            <div className="bg-brand-gradient text-white px-5 py-4">
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">Next Action</div>
              <div className="text-base font-bold mt-0.5">{next.label}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{next.hint}</div>
            </div>
            <div className="p-5 space-y-2.5">
              {item.stage === "Submitted" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("approve")}>
                  <ShieldCheck className="size-4 mr-1.5" /> Start Review
                </Button>
              )}
              {item.stage === "Under Review" && (
                <>
                  <Button className="w-full bg-success text-white hover:bg-success/90" onClick={() => openAction("approve")}>
                    <Check className="size-4 mr-1.5" /> Approve Collateral
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => openAction("evidence")}>
                    <FileQuestion className="size-4 mr-1.5" /> Request Evidence
                  </Button>
                  <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10" onClick={() => openAction("reject")}>
                    <X className="size-4 mr-1.5" /> Reject
                  </Button>
                </>
              )}
              {item.stage === "Approved" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("create-escrow")}>
                  <Lock className="size-4 mr-1.5" /> Create Escrow
                </Button>
              )}
              {(item.stage === "Escrow Locked" || item.stage === "Awaiting Funding") && (
                <>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs">
                    <div className="flex justify-between"><span className="text-muted-foreground">Treasury available</span><span className="font-semibold">${treasuryBalance.toLocaleString()}</span></div>
                    <div className="flex justify-between mt-1"><span className="text-muted-foreground">Funding amount</span><span className="font-semibold">${item.advanceAmount.toLocaleString()}</span></div>
                    <div className="flex justify-between mt-1"><span className="text-muted-foreground">APR</span><span className="font-semibold">{item.apr}</span></div>
                  </div>
                  <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("fund")}>
                    <Banknote className="size-4 mr-1.5" /> Fund Escrow
                  </Button>
                  <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10" onClick={() => openAction("cancel-escrow")}>
                    <XCircle className="size-4 mr-1.5" /> Cancel Escrow
                  </Button>
                </>
              )}
              {(item.stage === "Funded" || item.stage === "Awaiting Buyer Payment") && (
                <>
                  <div className="rounded-lg bg-warning/10 border border-warning/20 p-3 text-xs text-warning-foreground">
                    <AlertCircle className="size-3.5 inline mr-1" />
                    Awaiting buyer payment to escrow. Smart contract will auto-release on maturity.
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => openAction("release")}>
                    <Send className="size-4 mr-1.5" /> Manual Release
                  </Button>
                </>
              )}
              {item.stage === "Released" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("close")}>
                  <CheckCircle2 className="size-4 mr-1.5" /> Close Position
                </Button>
              )}
              {item.stage === "Closed" && (
                <div className="rounded-lg bg-success/10 border border-success/20 p-3 text-xs text-success text-center font-medium">
                  <CheckCircle2 className="size-3.5 inline mr-1" /> Lifecycle complete
                </div>
              )}

              <div className="border-t pt-3 mt-3 text-[10px] text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5"><Lock className="size-3" /> Funding requires escrow Locked</div>
                <div className="flex items-center gap-1.5"><Send className="size-3" /> Release auto-closes position</div>
              </div>
            </div>
          </div>

          <ActivityTimeline item={item} />
        </div>
      </div>


      {/* ACTION DIALOG */}
      <Dialog open={action !== null} onOpenChange={(o) => { if (!o) { setAction(null); setStageDlg("form"); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {action === "approve" && `Approve ${item.arId}`}
              {action === "reject" && `Reject ${item.arId}`}
              {action === "evidence" && `Request Evidence — ${item.arId}`}
              {action === "create-escrow" && `Create Escrow — ${item.arId}`}
              {action === "fund" && `Fund Escrow — ${item.escrowId}`}
              {action === "release" && `Release Escrow — ${item.escrowId}`}
              {action === "close" && `Close Position — ${item.arId}`}
              {action === "cancel-escrow" && `Cancel Escrow — ${item.escrowId}`}
            </DialogTitle>
            <DialogDescription>
              {stage === "form" && action === "create-escrow" && "Deploy on-chain escrow contract. The deployed wallet becomes the buyer's payment address."}
              {stage === "form" && action === "fund" && "Lock financer capital from treasury into the escrow contract."}
              {stage === "form" && action === "approve" && "Approve this AR — moves card to next stage."}
              {stage === "form" && action === "reject" && "Reject AR; merchant will be notified."}
              {stage === "form" && action === "evidence" && "Request additional documents from merchant."}
              {stage === "form" && action === "release" && "Release locked funds via smart contract."}
              {stage === "form" && action === "close" && "Close position and finalize records."}
              {stage === "form" && action === "cancel-escrow" && "Cancel escrow contract and refund any locked balance to treasury."}
              {stage === "sign" && "Awaiting MPC wallet signature…"}
              {stage === "done" && "Transaction confirmed."}
            </DialogDescription>
          </DialogHeader>

          {stage === "form" && action === "create-escrow" && (
            <div className="grid gap-3 py-1">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Stablecoin</Label>
                  <select value={eAsset} onChange={e => setEAsset(e.target.value)} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                    <option>USDC</option><option>USDT</option><option>PYUSD</option>
                  </select>
                </div>
                <div className="space-y-1.5"><Label>Network</Label>
                  <select value={eNetwork} onChange={e => setENetwork(e.target.value)} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                    <option>Polygon</option><option>Base</option><option>Ethereum</option><option>Arbitrum</option>
                  </select>
                </div>
                <div className="space-y-1.5"><Label>Escrow amount</Label><Input value={eAmount} onChange={e => setEAmount(e.target.value)} /></div>
                <div className="space-y-1.5"><Label>APR</Label><Input value={eApr} onChange={e => setEApr(e.target.value)} /></div>
                <div className="space-y-1.5 col-span-2"><Label>Maturity</Label><Input value={eMaturity} onChange={e => setEMaturity(e.target.value)} /></div>
              </div>
              <div className="rounded-lg bg-muted/40 p-3 text-xs">
                <ShieldCheck className="size-3.5 inline mr-1 text-primary" />
                Deploying issues a new escrow wallet address. Requires 3-of-5 MPC signature.
              </div>
            </div>
          )}

          {stage === "form" && action === "fund" && (
            <div className="grid gap-2 py-1 text-sm">
              <Row k="Escrow" v={item.escrowAddress?.slice(0, 10) + "…" + item.escrowAddress?.slice(-6)} mono />
              <Row k="Network" v={`${item.network} · ${item.asset}`} />
              <Row k="Amount" v={`$${item.advanceAmount.toLocaleString()}`} bold />
              <Row k="APR" v={item.apr} />
              <Row k="Treasury after" v={`$${(treasuryBalance - item.advanceAmount).toLocaleString()}`} />
              <div className="rounded-lg bg-muted/40 p-3 text-xs mt-2"><ShieldCheck className="size-3.5 inline mr-1 text-primary" /> Funds become non-recoverable until smart-contract conditions met.</div>
            </div>
          )}

          {stage === "form" && (action === "reject" || action === "evidence") && (
            <Textarea rows={4} value={note} onChange={e => setNote(e.target.value)}
              placeholder={action === "reject" ? "Reason for rejection…" : "List required documents…"} />
          )}

          {stage === "form" && (action === "approve" || action === "release" || action === "close" || action === "cancel-escrow") && (
            <div className="rounded-lg bg-muted/40 p-3 text-xs space-y-1">
              <div className="flex justify-between"><span className="text-muted-foreground">Merchant</span><span className="font-medium">{item.merchant}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Amount</span><span className="font-medium">${item.invoiceAmount.toLocaleString()}</span></div>
            </div>
          )}

          {stage === "sign" && (
            <div className="py-10 text-center">
              <Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" />
              <div className="text-sm font-medium">Signing on {item.network ?? "Polygon"}…</div>
            </div>
          )}
          {stage === "done" && (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Confirmed</div>
              <div className="text-xs text-muted-foreground font-mono">Tx 0x{Math.random().toString(16).slice(2, 10)}…</div>
            </div>
          )}

          <DialogFooter>
            {stage === "form" && (
              <>
                <Button variant="outline" onClick={() => setAction(null)}>Cancel</Button>
                <Button className="bg-brand-gradient text-white" onClick={confirmAction}>
                  {action === "create-escrow" && (<><Plus className="size-3.5 mr-1" /> Deploy Escrow</>)}
                  {action === "fund" && (<><Banknote className="size-3.5 mr-1" /> Sign & Fund</>)}
                  {action === "approve" && (<><Check className="size-3.5 mr-1" /> Approve</>)}
                  {action === "reject" && "Reject"}
                  {action === "evidence" && "Send Request"}
                  {action === "release" && (<><Send className="size-3.5 mr-1" /> Sign & Release</>)}
                  {action === "close" && (<><CheckCircle2 className="size-3.5 mr-1" /> Close</>)}
                  {action === "cancel-escrow" && (<><XCircle className="size-3.5 mr-1" /> Sign & Cancel</>)}
                </Button>
              </>
            )}
            {stage === "done" && (
              <Button className="bg-brand-gradient text-white" onClick={() => { setAction(null); setStageDlg("form"); }}>Done</Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fact({ label, value, valueClass }: { label: string; value: string; valueClass?: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className={cn("text-sm font-semibold text-foreground mt-0.5", valueClass)}>{value}</div>
    </div>
  );
}

function Row({ k, v, mono, bold }: { k: string; v?: string; mono?: boolean; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-muted-foreground text-xs">{k}</span>
      <span className={`${mono ? "font-mono " : ""}${bold ? "font-semibold " : ""}text-xs`}>{v}</span>
    </div>
  );
}

// ============= Escrow Integrated Panel =============
const ESCROW_SUBSTAGES = ["Created", "Funded", "Buyer Paid", "Released", "Closed"] as const;
type EscrowSub = typeof ESCROW_SUBSTAGES[number] | null;

function escrowSubFromStage(s: PipelineStage): EscrowSub {
  if (s === "Escrow Locked") return "Created";
  if (s === "Awaiting Funding") return "Created";
  if (s === "Funded" || s === "Awaiting Buyer Payment") return "Funded";
  if (s === "Released") return "Released";
  if (s === "Closed") return "Closed";
  return null;
}

function EscrowIntegratedPanel({ item, onAction, copy }: { item: PipelineItem; onAction: (k: ActionKind) => void; copy: (s: string) => void }) {
  const sub = escrowSubFromStage(item.stage);
  if (!sub && item.stage !== "Approved") return null;

  if (!item.escrowAddress) {
    return (
      <div className="rounded-2xl border border-dashed border-primary/40 bg-primary/5 p-5 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-lg bg-brand-gradient text-white grid place-items-center"><Lock className="size-5" /></div>
          <div>
            <div className="text-sm font-semibold">Escrow not yet created</div>
            <div className="text-xs text-muted-foreground">AR is approved — deploy a smart-contract escrow to receive buyer payment.</div>
          </div>
        </div>
        <Button className="bg-brand-gradient text-white" onClick={() => onAction("create-escrow")}>
          <Plus className="size-4 mr-1.5" /> Create Escrow
        </Button>
      </div>
    );
  }

  const subIdx = ESCROW_SUBSTAGES.indexOf(sub as typeof ESCROW_SUBSTAGES[number]);

  return (
    <div className="rounded-2xl border bg-card shadow-soft p-5 mb-6">
      <div className="flex flex-wrap items-start justify-between gap-3 mb-4">
        <div>
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Integrated Escrow</div>
          <div className="flex items-center gap-2 mt-0.5">
            <Lock className="size-4 text-primary" />
            <span className="font-semibold text-base">{item.escrowId}</span>
            <span className="text-xs text-muted-foreground">· {item.network} · {item.asset} · maturity {item.maturity}</span>
          </div>
        </div>
        <Link to="/financer/escrow/$escrowId" params={{ escrowId: item.escrowId! }}>
          <Button size="sm" variant="outline" className="h-8 text-xs"><ExternalLink className="size-3.5 mr-1" /> Full escrow page</Button>
        </Link>
      </div>

      {/* Escrow sub-stepper */}
      <div className="flex items-center gap-1 overflow-x-auto pb-3 mb-4 border-b">
        {ESCROW_SUBSTAGES.map((s, idx) => {
          const done = idx < subIdx;
          const current = idx === subIdx;
          return (
            <div key={s} className="flex items-center gap-1 shrink-0">
              <div className={cn(
                "px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap ring-1",
                current ? "bg-primary text-primary-foreground ring-transparent" :
                done ? "bg-success/15 text-success ring-success/30" :
                "bg-muted/40 text-muted-foreground ring-border",
              )}>
                {done && <CheckCircle2 className="size-2.5 inline mr-1" />}
                {s}
              </div>
              {idx < ESCROW_SUBSTAGES.length - 1 && <ArrowRight className="size-3 text-muted-foreground/50" />}
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {/* Buyer payment address (the merchant/buyer-facing piece) */}
        <div className="rounded-xl border-2 border-dashed border-primary/30 bg-primary/5 p-4">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Wallet className="size-3.5 text-primary" />
            <span className="text-[10px] uppercase tracking-wider text-primary font-bold">Buyer payment address</span>
          </div>
          <div className="text-[11px] text-muted-foreground mb-2">Share this address with <span className="font-medium text-foreground">{item.buyer}</span> to settle invoice.</div>
          <div className="flex items-center justify-between gap-2 rounded-lg bg-background border px-3 py-2">
            <span className="font-mono text-xs truncate">{item.escrowAddress}</span>
            <div className="flex gap-1 shrink-0">
              <Button size="sm" variant="ghost" className="h-7" onClick={() => copy(item.escrowAddress!)}><Copy className="size-3.5" /></Button>
              <Button size="sm" variant="ghost" className="h-7"><ExternalLink className="size-3.5" /></Button>
            </div>
          </div>
        </div>

        {/* Balance snapshot */}
        <div className="rounded-xl border bg-muted/30 p-4">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-bold mb-2">On-chain balance</div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Financer locked</div>
              <div className="font-semibold mt-0.5">
                {subIdx >= 1 ? `$${item.advanceAmount.toLocaleString()}` : <span className="text-muted-foreground">—</span>}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Buyer paid</div>
              <div className="font-semibold mt-0.5">
                {subIdx >= 2 ? `$${item.invoiceAmount.toLocaleString()}` : <span className="text-muted-foreground">—</span>}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Released</div>
              <div className="font-semibold mt-0.5">
                {subIdx >= 3 ? `$${item.invoiceAmount.toLocaleString()}` : <span className="text-muted-foreground">—</span>}
              </div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground">Multisig</div>
              <div className="font-semibold mt-0.5 text-xs">3-of-5 MPC</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ============= Counterparty Card =============
function CounterpartyCard({ item }: { item: PipelineItem }) {
  const buyer = buyerProfiles.find(b => b.name === item.buyer);
  const merchant = financerMerchants.find(m => m.name === item.merchant);
  return (
    <SectionCard title="Counterparties" description="Risk-relevant context for both sides of this AR.">
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="rounded-xl border bg-muted/20 p-4">
          <div className="flex items-center gap-2 mb-2">
            <Building2 className="size-4 text-primary" />
            <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Merchant</span>
          </div>
          <div className="font-semibold">{item.merchant}</div>
          {merchant && (
            <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
              <Mini label="KYC" v={merchant.kyc} />
              <Mini label="Risk" v={merchant.risk} />
              <Mini label="Active AR" v={String(merchant.activeAR)} />
              <Mini label="Exposure" v={`$${(merchant.exposure / 1000).toFixed(0)}K`} />
            </dl>
          )}
        </div>
        <div className="rounded-xl border bg-muted/20 p-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="size-4 text-primary" />
            <span className="text-[10px] uppercase tracking-wider font-bold text-muted-foreground">Buyer</span>
          </div>
          <div className="font-semibold">{item.buyer}</div>
          {buyer && (
            <dl className="grid grid-cols-2 gap-2 mt-3 text-xs">
              <Mini label="Country" v={buyer.country} icon={<Globe className="size-3" />} />
              <Mini label="Credit" v={buyer.credit} icon={<TrendingUp className="size-3" />} />
              <Mini label="History" v={buyer.history} />
              <Mini label="Exposure" v={`$${(buyer.exposure / 1000).toFixed(0)}K`} />
            </dl>
          )}
        </div>
      </div>
    </SectionCard>
  );
}

function Mini({ label, v, icon }: { label: string; v: string; icon?: React.ReactNode }) {
  return (
    <div>
      <div className="text-[9px] uppercase text-muted-foreground inline-flex items-center gap-1">{icon}{label}</div>
      <div className="font-semibold mt-0.5">{v}</div>
    </div>
  );
}

// ============= Settlement Waterfall =============
function SettlementWaterfall({ item }: { item: PipelineItem }) {
  const interest = Math.round(item.advanceAmount * 0.018);
  const fee = Math.round(item.advanceAmount * 0.004);
  const financerPayout = item.advanceAmount + interest;
  const merchantResidual = item.invoiceAmount - financerPayout - fee;
  return (
    <SectionCard title="Settlement Waterfall" description="How the escrow distributes funds when the buyer pays.">
      <div className="space-y-1.5">
        <WaterRow label="Buyer payment in" value={item.invoiceAmount} positive />
        <WaterRow label="→ Financer principal" value={-item.advanceAmount} />
        <WaterRow label="→ Financer interest" value={-interest} />
        <WaterRow label="→ Platform fee" value={-fee} />
        <div className="h-px bg-border my-2" />
        <WaterRow label="Merchant residual" value={merchantResidual} bold positive />
      </div>
    </SectionCard>
  );
}

function WaterRow({ label, value, bold, positive }: { label: string; value: number; bold?: boolean; positive?: boolean }) {
  return (
    <div className="flex items-center justify-between text-sm py-1">
      <span className={cn("text-muted-foreground", bold && "text-foreground font-semibold")}>{label}</span>
      <span className={cn("font-mono tabular-nums", bold && "font-bold", positive && value > 0 ? "text-success" : value < 0 ? "text-foreground" : "")}>
        {value < 0 ? "-" : ""}${Math.abs(value).toLocaleString()}
      </span>
    </div>
  );
}

// ============= Related Transactions =============
function RelatedTransactions({ item }: { item: PipelineItem }) {
  const rows = transactions.filter(t => t.ref === item.arId || (item.escrowId && t.ref === item.escrowId));
  if (rows.length === 0) {
    return (
      <SectionCard title="Transactions" description="No on-chain transactions yet for this AR.">
        <div className="text-center py-6 text-xs text-muted-foreground italic">Transactions will appear here as the lifecycle progresses.</div>
      </SectionCard>
    );
  }
  return (
    <SectionCard title="Transactions" description="On-chain activity linked to this AR.">
      <div className="divide-y">
        {rows.map(t => (
          <Link key={t.id} to="/financer/transactions/$txId" params={{ txId: t.id }} className="flex items-center justify-between gap-3 py-2.5 hover:bg-muted/30 px-2 -mx-2 rounded">
            <div className="flex items-center gap-2 min-w-0">
              <span className={`size-7 rounded-md grid place-items-center shrink-0 ${t.amount < 0 ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success"}`}>
                {t.amount < 0 ? <ArrowUpRight className="size-3.5" /> : <ArrowDownLeft className="size-3.5" />}
              </span>
              <div className="min-w-0">
                <div className="text-sm font-medium truncate">{t.kind} · {t.description}</div>
                <div className="text-[11px] text-muted-foreground font-mono">{t.id} · {t.timestamp}</div>
              </div>
            </div>
            <div className={`text-sm font-semibold shrink-0 ${t.amount < 0 ? "text-foreground" : "text-success"}`}>
              {t.amount < 0 ? "-" : "+"}${Math.abs(t.amount).toLocaleString()}
            </div>
          </Link>
        ))}
      </div>
    </SectionCard>
  );
}

// ============= Documents =============
function DocumentsCard({ arId }: { arId: string }) {
  const docs = [
    { name: "Invoice.pdf", size: "184 KB", kind: "Invoice" },
    { name: "Purchase-Order.pdf", size: "92 KB", kind: "PO" },
    { name: "Bill-of-Lading.pdf", size: "1.2 MB", kind: "Shipping" },
    { name: "Pledge-Agreement.pdf", size: "240 KB", kind: "Contract" },
  ];
  return (
    <SectionCard title="Documents" description={`Supporting evidence for ${arId}.`}>
      <div className="grid sm:grid-cols-2 gap-2">
        {docs.map(d => (
          <button key={d.name} className="flex items-center gap-3 rounded-lg border bg-muted/20 px-3 py-2.5 hover:bg-muted/40 transition text-left">
            <FileText className="size-4 text-primary shrink-0" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-medium truncate">{d.name}</div>
              <div className="text-[10px] text-muted-foreground">{d.kind} · {d.size}</div>
            </div>
          </button>
        ))}
      </div>
    </SectionCard>
  );
}

// ============= Activity Timeline =============
function ActivityTimeline({ item }: { item: PipelineItem }) {
  const stageIdx = pipelineStages.indexOf(item.stage);
  const events = pipelineStages.slice(0, stageIdx + 1).map((s, i) => ({
    stage: s,
    when: i === 0 ? item.submittedOn : `+${i}d`,
  }));
  return (
    <div className="rounded-2xl border bg-card shadow-soft p-5">
      <div className="flex items-center gap-2 mb-3">
        <Activity className="size-4 text-primary" />
        <h3 className="font-semibold text-sm">Activity</h3>
      </div>
      <ol className="space-y-2.5">
        {events.map((e, i) => (
          <li key={e.stage} className="flex items-start gap-2.5">
            <div className="flex flex-col items-center shrink-0">
              <div className={cn("size-5 rounded-full grid place-items-center", i === events.length - 1 ? "bg-primary text-primary-foreground" : "bg-success/20 text-success")}>
                {i === events.length - 1 ? <Receipt className="size-3" /> : <CheckCircle2 className="size-3" />}
              </div>
              {i < events.length - 1 && <div className="w-px flex-1 bg-border min-h-3 my-0.5" />}
            </div>
            <div className="pb-1">
              <div className="text-xs font-semibold">{e.stage}</div>
              <div className="text-[10px] text-muted-foreground">{e.when}</div>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

