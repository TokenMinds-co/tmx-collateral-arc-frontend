import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { SectionCard } from "@/components/portal-shell";
import {
  ArrowLeft, Check, X, Lock, Banknote, Send, ShieldCheck, Copy, CheckCircle2,
  ArrowRight, Share2, FileQuestion, AlertCircle, Activity, Loader2, ExternalLink, Fuel, Hash,
  FileCheck, Building2, Users, Wallet, Truck, Package, MapPin, Calendar,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { AR_STAGES, nextActionFor, type ARStage } from "@/lib/lifecycle";
import {
  useAR, useStartReview, useApproveAR, useRejectAR, useCreateEscrow,
  useShareEscrow, useSimulateBuyerFunding, useSendFinancing, useReleaseEscrow, useClosePosition,
} from "@/lib/ar-queries";
import { BlockchainProgress, type BlockchainMeta } from "@/components/blockchain-progress";

export const Route = createFileRoute("/financer/pipeline/$arId")({
  component: PipelineDetail,
});

type Action =
  | null | "review" | "approve" | "reject" | "evidence" | "create-escrow"
  | "share" | "simulate-funding" | "send-financing" | "release" | "close";

function PipelineDetail() {
  const { arId } = Route.useParams();
  const router = useRouter();
  const { data, isLoading } = useAR(arId);

  const [action, setAction] = useState<Action>(null);
  const [note, setNote] = useState("");

  // Create-escrow form state
  const [eAsset, setEAsset] = useState("USDC");
  const [eNetwork, setENetwork] = useState("Polygon");
  const [eApr, setEApr] = useState("9.5");
  const [eMaturity, setEMaturity] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 60);
    return d.toISOString().split("T")[0];
  });
  const [eAmount, setEAmount] = useState("");

  const startReview = useStartReview();
  const approve = useApproveAR();
  const reject = useRejectAR();
  const createEscrow = useCreateEscrow();
  const shareEscrow = useShareEscrow();
  const simulate = useSimulateBuyerFunding();
  const sendFin = useSendFinancing();
  const release = useReleaseEscrow();
  const close = useClosePosition();

  const busy = startReview.isPending || approve.isPending || reject.isPending ||
    createEscrow.isPending || shareEscrow.isPending || simulate.isPending ||
    sendFin.isPending || release.isPending || close.isPending;

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data?.ar) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">AR {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">Back to pipeline</Link>
        </div>
      </div>
    );
  }

  const { ar, escrow, transactions, merchant } = data;
  const stage = ar.current_stage as ARStage;
  const next = nextActionFor(stage);
  const stageIdx = AR_STAGES.indexOf(stage);

  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }
  function openAction(a: Action) {
    setAction(a);
    if (a === "create-escrow") setEAmount(String(ar.financing_amount));
  }
  function closeDialog() { setAction(null); setNote(""); }

  async function confirm() {
    try {
      switch (action) {
        case "review":
          await startReview.mutateAsync(ar.id); toast.success("Review started"); break;
        case "approve":
          await approve.mutateAsync(ar.id); toast.success("AR approved"); break;
        case "reject":
          await reject.mutateAsync({ arId: ar.id, currentStage: stage }); toast.success("AR rejected"); break;
        case "evidence":
          toast.success("Evidence request sent to merchant"); break;
        case "create-escrow":
          await createEscrow.mutateAsync({
            arId: ar.id,
            stablecoin: eAsset,
            network: eNetwork,
            apr: Number(eApr),
            maturityDate: eMaturity,
            amount: Number(eAmount) || Number(ar.financing_amount),
          });
          toast.success("Escrow contract deployed"); break;
        case "share": {
          if (!escrow) return;
          await shareEscrow.mutateAsync({ arId: ar.id, escrowId: escrow.id });
          toast.success("Escrow shared with buyer on-chain");
          break;
        }
        case "simulate-funding":
          if (!escrow) return;
          await simulate.mutateAsync({
            arId: ar.id, escrowId: escrow.id, escrowWallet: escrow.wallet_address,
            amount: Number(ar.invoice_amount),
          });
          toast.success("Buyer funding confirmed on-chain"); break;
        case "send-financing":
          if (!escrow) return;
          await sendFin.mutateAsync({
            arId: ar.id, escrowId: escrow.id, merchantId: ar.merchant_id,
            amount: Number(ar.financing_amount), apr: Number(ar.apr),
          });
          toast.success("Financing sent to merchant"); break;
        case "release":
          if (!escrow) return;
          await release.mutateAsync({
            arId: ar.id, escrowId: escrow.id, escrowWallet: escrow.wallet_address,
            amount: Number(escrow.buyer_funded_amount),
          });
          toast.success("Escrow released"); break;
        case "close":
          await close.mutateAsync(ar.id); toast.success("Position closed"); break;
      }
      closeDialog();
      router.invalidate();
    } catch (e: any) {
      toast.error(e?.message ?? "Action failed");
    }
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link to="/financer/pipeline" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> AR Pipeline
        </Link>
        <Link to="/ar-verification/$arId" params={{ arId: ar.ar_number }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <ShieldCheck className="size-4" /> View Full Verification
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <div className="font-mono text-xs text-muted-foreground">{ar.ar_number}</div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">{merchant?.company_name ?? "Merchant"}</h1>
            <div className="text-sm text-muted-foreground mt-0.5">Buyer · {ar.buyer_name}</div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Current Stage</div>
            <div className="px-3 py-1.5 rounded-full bg-brand-gradient text-white text-xs font-semibold shadow-soft">{stage}</div>
          </div>
        </div>

        {/* Stage progress */}
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {AR_STAGES.map((s, idx) => {
            const reached = idx <= stageIdx;
            const current = idx === stageIdx;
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
                {idx < AR_STAGES.length - 1 && <ArrowRight className="size-3 text-muted-foreground/50" />}
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Receivable">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Fact label="Invoice value" value={`$${Number(ar.invoice_amount).toLocaleString()}`} />
              <Fact label="Financing amount" value={`$${Number(ar.financing_amount).toLocaleString()}`} />
              <Fact label="APR" value={`${ar.apr}%`} />
              <Fact label="Due date" value={ar.due_date} />
              <Fact label="Risk score" value={`${ar.risk_score}/100`} />
              <Fact label="Merchant" value={merchant?.company_name ?? "—"} />
              <Fact label="Buyer wallet" value={ar.buyer_wallet ? `${ar.buyer_wallet.slice(0, 8)}…${ar.buyer_wallet.slice(-6)}` : "—"} mono />
              <Fact label="Submitted" value={new Date(ar.created_at).toLocaleDateString()} />
            </div>
          </SectionCard>

          <SectionCard title="Risk Analysis" description="Underwriting score derived from buyer credit, merchant performance, and exposure.">
            <RiskBar label="Underwriting score" value={ar.risk_score} />
            <RiskBar label="Buyer credit proxy" value={Math.max(0, ar.risk_score - 4)} />
            <RiskBar label="Collateral coverage" value={Math.min(100, Math.round((Number(ar.financing_amount) / Number(ar.invoice_amount)) * 100))} />
            <div className="mt-4 grid sm:grid-cols-3 gap-4">
              <Fact label="Risk band" value={ar.risk_score >= 80 ? "Low" : ar.risk_score >= 65 ? "Medium" : "High"} />
              <Fact label="Insurance" value="Coface (90%)" />
              <Fact label="Net at-risk" value={`$${Math.round(Number(ar.financing_amount) * 0.1).toLocaleString()}`} />
            </div>
          </SectionCard>

          <SectionCard title="Uploaded Documents" description="Source documents and verification engines.">
            <ul className="divide-y text-sm">
              {[
                { name: "Invoice PDF", source: "Merchant upload", check: "Hash anchored", status: "Verified" },
                { name: "Bill of Lading", source: "Carrier API (Maersk)", check: "OCR matched", status: "Verified" },
                { name: "Purchase Order", source: "Buyer EDI", check: "Acknowledged", status: "Verified" },
                { name: "KYB Pack", source: "Sumsub", check: "ACRA + UBO", status: "Cleared" },
                { name: "Pledge agreement", source: "DocuSign", check: "Counter-signed", status: "Sealed" },
              ].map((doc) => (
                <li key={doc.name} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileCheck className="size-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{doc.name}</div>
                      <div className="text-[11px] text-muted-foreground">{doc.source} · {doc.check}</div>
                    </div>
                  </div>
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-success bg-success/10 ring-1 ring-success/20 rounded-full px-2 py-0.5">{doc.status}</span>
                </li>
              ))}
            </ul>
          </SectionCard>

          <SectionCard title="Counterparties">
            <div className="grid sm:grid-cols-3 gap-3">
              <Party icon={<Building2 className="size-4" />} role="Merchant" name={merchant?.company_name ?? "—"} sub={merchant?.email ?? ""} />
              <Party icon={<Users className="size-4" />} role="Buyer" name={ar.buyer_name} sub={ar.buyer_wallet ? `${ar.buyer_wallet.slice(0, 10)}…${ar.buyer_wallet.slice(-6)}` : ""} />
              <Party icon={<Wallet className="size-4" />} role="Financier" name="TMX Treasury" sub="Fireblocks · 3-of-5" />
            </div>
          </SectionCard>

          {stageIdx >= AR_STAGES.indexOf("Awaiting Shipment Completion") && (
            <SectionCard title="Shipment & Fulfilment" description="Logistics evidence required before escrow release.">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                <Fact label="Carrier" value="Maersk Line" />
                <Fact label="BoL #" value="MAEU-784512309" mono />
                <Fact label="Container" value="MSKU-2847193" mono />
                <Fact label="Incoterms" value="CIF Singapore" />
                <Fact label="Origin" value="Shenzhen, CN" />
                <Fact label="Destination" value="Singapore, SG" />
                <Fact label="ETD" value={new Date(ar.created_at).toLocaleDateString()} />
                <Fact label="ETA" value={ar.due_date} />
              </div>
              <ol className="relative border-l border-border ml-2 space-y-3">
                {[
                  { icon: <Package className="size-3" />, label: "Cargo loaded", at: "Shenzhen Yantian", done: true },
                  { icon: <Truck className="size-3" />, label: "Departed origin port", at: "ETD confirmed", done: true },
                  { icon: <MapPin className="size-3" />, label: "In transit", at: "South China Sea", done: stage !== "Awaiting Shipment Completion" },
                  { icon: <CheckCircle2 className="size-3" />, label: "Arrived destination", at: "Buyer signed POD", done: stageIdx >= AR_STAGES.indexOf("Escrow Released") },
                ].map((ev) => (
                  <li key={ev.label} className="ml-3 relative">
                    <span className={cn("absolute -left-[14px] top-1 size-2.5 rounded-full", ev.done ? "bg-success" : "bg-muted-foreground/40")} />
                    <div className="text-sm font-medium flex items-center gap-1.5">{ev.icon} {ev.label}</div>
                    <div className="text-[11px] text-muted-foreground">{ev.at}</div>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-lg border bg-muted/30 p-3 text-xs">
                <div className="flex items-center gap-2 font-semibold mb-1"><Calendar className="size-3.5" /> Release pre-conditions</div>
                <ul className="space-y-1 text-muted-foreground">
                  <li>✓ Buyer escrow funded in full</li>
                  <li>✓ Bill of Lading uploaded &amp; verified</li>
                  <li>✓ Proof of Delivery received from carrier</li>
                  <li>✓ No dispute window flags raised</li>
                </ul>
              </div>
            </SectionCard>
          )}


          {escrow && (
            <SectionCard title="Escrow" description="Integrated escrow lifecycle for this AR">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                <Fact label="Escrow ID" value={escrow.escrow_number} />
                <Fact label="Status" value={escrow.escrow_status} />
                <Fact label="Stablecoin" value={`${escrow.stablecoin} · ${escrow.network}`} />
                <Fact label="Maturity" value={escrow.maturity_date ?? "—"} />
                <Fact label="Buyer funded" value={`$${Number(escrow.buyer_funded_amount).toLocaleString()}`} />
                <Fact label="Financed" value={`$${Number(escrow.financed_amount).toLocaleString()}`} />
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Buyer payment address</div>
                <button onClick={() => copy(escrow.wallet_address)} className="font-mono text-xs hover:text-primary inline-flex items-center gap-2">
                  {escrow.wallet_address}<Copy className="size-3" />
                </button>
              </div>
            </SectionCard>
          )}

          <SectionCard title="Transactions" description="On-chain activity for this AR">
            {transactions.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No transactions yet</div>
            ) : (
              <div className="space-y-2">
                {transactions.map(tx => {
                  const gas = tx.network === "Ethereum" ? "$2.40" : tx.network === "Base" ? "$0.001" : "$0.01";
                  const conf = tx.status === "Confirmed" ? 120 + ((Number(tx.block_number) || 0) % 700) : 0;
                  return (
                    <Link
                      key={tx.id}
                      to="/financer/transactions/$txId"
                      params={{ txId: tx.tx_number }}
                      className="block rounded-lg border bg-card p-3 hover:bg-muted/40 transition"
                    >
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0">
                          <div className="font-medium">{tx.tx_type}</div>
                          <div className="font-mono text-[11px] text-muted-foreground truncate">
                            {tx.tx_hash.slice(0, 18)}…{tx.tx_hash.slice(-6)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="font-semibold">${Number(tx.amount).toLocaleString()}</div>
                          <div className="text-[10px] text-success">{tx.status}</div>
                        </div>
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-muted-foreground">
                        <span className="inline-flex items-center gap-1"><Activity className="size-3" /> {tx.network ?? "Polygon"}</span>
                        <span className="inline-flex items-center gap-1"><Hash className="size-3" /> Block #{Number(tx.block_number).toLocaleString()}</span>
                        <span className="inline-flex items-center gap-1"><Fuel className="size-3" /> Gas {gas}</span>
                        <span className="inline-flex items-center gap-1"><CheckCircle2 className="size-3" /> {conf} confs</span>
                        <span className="ml-auto inline-flex items-center gap-1 text-primary"><ExternalLink className="size-3" /> View</span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>

        {/* RIGHT — Action panel */}
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card shadow-soft overflow-hidden sticky top-6">
            <div className="bg-brand-gradient text-white px-5 py-4">
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">Next Action</div>
              <div className="text-base font-bold mt-0.5">{next.label}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{next.hint}</div>
            </div>
            <div className="p-5 space-y-2.5">
              {stage === "Submitted" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("review")} disabled={busy}>
                  <ShieldCheck className="size-4 mr-1.5" /> Start Review
                </Button>
              )}
              {stage === "Under Review" && (
                <>
                  <Button className="w-full bg-success text-white hover:bg-success/90" onClick={() => openAction("approve")} disabled={busy}>
                    <Check className="size-4 mr-1.5" /> Approve AR
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => openAction("evidence")} disabled={busy}>
                    <FileQuestion className="size-4 mr-1.5" /> Request Evidence
                  </Button>
                  <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10" onClick={() => openAction("reject")} disabled={busy}>
                    <X className="size-4 mr-1.5" /> Reject
                  </Button>
                </>
              )}
              {stage === "Approved" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("create-escrow")} disabled={busy}>
                  <Lock className="size-4 mr-1.5" /> Create Escrow Account
                </Button>
              )}
              {stage === "Escrow Created" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("share")} disabled={busy}>
                  <Share2 className="size-4 mr-1.5" /> Share Escrow With Buyer
                </Button>
              )}
              {stage === "Escrow Shared With Buyer" && (
                <>
                  <div className="rounded-lg bg-warning/10 border border-warning/20 p-3 text-xs text-warning-foreground">
                    <AlertCircle className="size-3.5 inline mr-1" />
                    Waiting for buyer to fund escrow.
                  </div>
                  <Button variant="outline" className="w-full" onClick={() => openAction("simulate-funding")} disabled={busy}>
                    <Activity className="size-4 mr-1.5" /> Simulate Buyer Funding (demo)
                  </Button>
                </>
              )}
              {stage === "Buyer Funded Escrow" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("send-financing")} disabled={busy}>
                  <Send className="size-4 mr-1.5" /> Send Financing To Merchant
                </Button>
              )}
              {stage === "Awaiting Shipment Completion" && (
                <>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs">Merchant is fulfilling the order. Release escrow once shipment is confirmed.</div>
                  <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("release")} disabled={busy}>
                    <Banknote className="size-4 mr-1.5" /> Release Escrow
                  </Button>
                </>
              )}
              {stage === "Escrow Released" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("close")} disabled={busy}>
                  <CheckCircle2 className="size-4 mr-1.5" /> Close Position
                </Button>
              )}
              {stage === "Closed" && (
                <div className="rounded-lg bg-success/10 border border-success/20 p-3 text-xs text-success text-center font-medium">
                  <CheckCircle2 className="size-3.5 inline mr-1" /> Lifecycle complete
                </div>
              )}

              <div className="border-t pt-3 mt-3 text-[10px] text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5"><Lock className="size-3" /> Escrow must exist before buyer funding</div>
                <div className="flex items-center gap-1.5"><Send className="size-3" /> Financing only after buyer funds escrow</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={action !== null} onOpenChange={o => { if (!o && !busy) closeDialog(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{busy ? "Submitting on-chain…" : "Confirm action"}</DialogTitle>
            <DialogDescription>
              {busy ? "Your transaction is being broadcast and confirmed. Do not close this window." : next.hint}
            </DialogDescription>
          </DialogHeader>

          {busy && BLOCKCHAIN_STEPS[action ?? ""] ? (
            <BlockchainProgress
              active
              steps={BLOCKCHAIN_STEPS[action ?? ""]!}
              totalMs={ACTION_DURATION[action ?? ""] ?? 6000}
              meta={metaFor(action, eNetwork, escrow?.network)}
            />
          ) : (
            <>
              {action === "create-escrow" && (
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
                    <div className="space-y-1.5"><Label>Amount (USD)</Label><Input value={eAmount} onChange={e => setEAmount(e.target.value)} /></div>
                    <div className="space-y-1.5"><Label>APR (%)</Label><Input value={eApr} onChange={e => setEApr(e.target.value)} /></div>
                    <div className="space-y-1.5 col-span-2"><Label>Maturity</Label><Input type="date" value={eMaturity} onChange={e => setEMaturity(e.target.value)} /></div>
                  </div>
                </div>
              )}

              {(action === "reject" || action === "evidence") && (
                <Textarea rows={4} value={note} onChange={e => setNote(e.target.value)}
                  placeholder={action === "reject" ? "Reason for rejection…" : "List required documents…"} />
              )}
            </>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={busy}>Cancel</Button>
            <Button className="bg-brand-gradient text-white min-w-[110px]" onClick={confirm} disabled={busy}>
              {busy ? <><Loader2 className="size-4 mr-1.5 animate-spin" /> Broadcasting…</> : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const BLOCKCHAIN_STEPS: Record<string, string[]> = {
  "create-escrow": [
    "Compiling escrow contract bytecode",
    "Estimating gas on selected network",
    "Signing deployment transaction",
    "Broadcasting to network mempool",
    "Awaiting block confirmation",
    "Indexing deployed contract address",
  ],
  // "share" intentionally omitted — sending escrow to buyer does not require an on-chain confirmation modal.

  "simulate-funding": [
    "Detecting incoming USDC transfer",
    "Validating ERC-20 token approval",
    "Awaiting 6 block confirmations",
    "Updating escrow vault balance",
  ],
  "send-financing": [
    "Locking financier wallet nonce",
    "Estimating gas + bridge fees",
    "Signing ERC-20 transfer transaction",
    "Broadcasting to network",
    "Awaiting 12 block confirmations",
    "Crediting merchant wallet balance",
  ],
  "release": [
    "Verifying shipment attestation",
    "Unlocking escrow vault contract",
    "Signing release transaction",
    "Broadcasting settlement to network",
    "Confirming final settlement on-chain",
  ],
};

const ACTION_DURATION: Record<string, number> = {
  "create-escrow": 7000,
  "simulate-funding": 7500,
  "send-financing": 8500,
  "release": 7000,
};


function metaFor(action: Action, formNetwork: string, escrowNetwork?: string | null): BlockchainMeta {
  const network = action === "create-escrow" ? formNetwork : (escrowNetwork ?? "Polygon");
  const gasMap: Record<string, string> = {
    Ethereum: "~ 0.0042 ETH",
    Polygon: "~ 0.018 MATIC",
    Base: "~ 0.00009 ETH",
    Arbitrum: "~ 0.00021 ETH",
  };
  const gwei: Record<string, string> = {
    Ethereum: "24",
    Polygon: "82",
    Base: "0.3",
    Arbitrum: "0.1",
  };
  return {
    network,
    estGas: gasMap[network] ?? "—",
    gasPriceGwei: gwei[network] ?? "—",
    nonce: 100 + Math.floor(Math.random() * 900),
  };
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={cn("text-sm font-semibold text-foreground mt-0.5", mono && "font-mono text-xs")}>{value}</div>
    </div>
  );
}

function RiskBar({ label, value }: { label: string; value: number }) {
  const tone = value >= 80 ? "bg-success" : value >= 65 ? "bg-warning" : "bg-destructive";
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{value}/100</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className={cn("h-full", tone)} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Party({ icon, role, name, sub }: { icon: React.ReactNode; role: string; name: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 rounded-lg border bg-muted/20 p-3">
      <span className="size-9 rounded-lg bg-card grid place-items-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate text-sm">{name}</div>
        {sub && <div className="text-[11px] text-muted-foreground truncate">{sub}</div>}
      </div>
    </div>
  );
}

