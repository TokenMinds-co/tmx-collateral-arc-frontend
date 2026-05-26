import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { SectionCard } from "@/components/portal-shell";
import {
  ArrowLeft, Check, X, Send, ShieldCheck, Copy, CheckCircle2,
  ArrowRight, FileQuestion, Activity, Loader2, ExternalLink, Fuel, Hash,
  FileCheck, Building2, Users, Wallet, Truck, Package, MapPin, Calendar,
  Banknote, Route as RouteIcon, Lock, Fingerprint, HandCoins, Split,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  AR_STAGES, DISPLAY_STAGES, displayStageFor, nextActionFor, normalizeStage, receivableFingerprint,
  fakeWalletAddress, type ARStage, type SettlementMethod,
} from "@/lib/lifecycle";
import {
  useAR, useStartReview, useRunVerification, useRecordBuyerConfirmation,
  useRecordAssignment, useApproveAR, useRejectAR,
  useSetupPaymentRouting, useSetupEscrowSettlement,
  useSendFinancing, useRecordRepayment, useReleaseEscrow, useDistributeSettlement,
} from "@/lib/ar-queries";
import { BlockchainProgress, type BlockchainMeta } from "@/components/blockchain-progress";
import { BuyerProfileInline } from "@/components/buyer-profile-inline";
import { MerchantProfileInline } from "@/components/merchant-profile-inline";
import { ARVerificationDetails } from "@/components/ar-verification-details";

const ACTION_COPY: Record<string, { title: string; description: string }> = {
  review: { title: "Start review", description: "Open this receivable for underwriting and verification." },
  verify: { title: "Run verification", description: "Cross-check invoice against trade data, buyer EDI, and shipping records." },
  "confirm-buyer": { title: "Record buyer confirmation", description: "Capture the buyer's confirmation of invoice amount, due date, and repayment destination." },
  "record-assignment": { title: "Record receivable assignment", description: "Log the legal assignment, notice, and buyer acknowledgement." },
  approve: { title: "Approve financing", description: "Greenlight capital deployment for this receivable. The merchant and buyer will be notified." },
  reject: { title: "Reject receivable", description: "Decline this receivable. Provide a reason for the merchant." },
  evidence: { title: "Request additional details", description: "Ask the merchant to upload further documentation before a decision." },
  "setup-routing": { title: "Configure payment routing", description: "Set the on-chain settlement wallet and buyer payment instructions." },
  "setup-escrow": { title: "Deploy escrow contract", description: "Lock funds in a smart-contract escrow on the selected network." },
  "send-financing": { title: "Send financing to merchant", description: "Disburse the advance to the merchant's wallet on-chain." },
  "record-repayment": { title: "Record buyer repayment", description: "Confirm the buyer's repayment was received in the settlement wallet." },
  "release-escrow": { title: "Release escrow", description: "Release the buyer-funded escrow to the settlement wallet for distribution." },
  distribute: { title: "Distribute settlement", description: "Allocate principal, interest, fees, and residual — then close the lifecycle." },
};

export const Route = createFileRoute("/financer/pipeline/$arId")({
  component: PipelineDetail,
});

type Action =
  | null | "review" | "verify" | "confirm-buyer" | "record-assignment"
  | "approve" | "reject" | "evidence"
  | "setup-routing" | "setup-escrow"
  | "send-financing" | "record-repayment" | "release-escrow" | "distribute";

function PipelineDetail() {
  const { arId } = Route.useParams();
  const router = useRouter();
  const { data, isLoading } = useAR(arId);

  const [action, setAction] = useState<Action>(null);
  const [note, setNote] = useState("");
  const [settlementTab, setSettlementTab] = useState<SettlementMethod>("payment_routing");

  // Buyer confirmation form
  const [bcAmount, setBcAmount] = useState("");
  const [bcDue, setBcDue] = useState("");
  const [bcDispute, setBcDispute] = useState(false);
  const [bcAck, setBcAck] = useState(true);

  // Assignment form
  const [asnType, setAsnType] = useState("Receivable Assignment");
  const [asnNotice, setAsnNotice] = useState(true);
  const [asnAck, setAsnAck] = useState(true);

  // Routing form
  const [rWallet, setRWallet] = useState("");
  const [rAccount, setRAccount] = useState("");
  const [rInstruction, setRInstruction] = useState("");
  const [rRules, setRRules] = useState("Sweep to financier on receipt; residual to merchant.");

  // Escrow form
  const [eAsset, setEAsset] = useState("USDC");
  const [eNetwork, setENetwork] = useState("Polygon");
  const [eApr, setEApr] = useState("9.5");
  const [eMaturity, setEMaturity] = useState(() => {
    const d = new Date(); d.setDate(d.getDate() + 60);
    return d.toISOString().split("T")[0];
  });
  const [eAmount, setEAmount] = useState("");

  const startReview = useStartReview();
  const runVerify = useRunVerification();
  const recordConfirm = useRecordBuyerConfirmation();
  const recordAssign = useRecordAssignment();
  const approve = useApproveAR();
  const reject = useRejectAR();
  const setupRouting = useSetupPaymentRouting();
  const setupEscrow = useSetupEscrowSettlement();
  const sendFin = useSendFinancing();
  const recordRepay = useRecordRepayment();
  const releaseEscrow = useReleaseEscrow();
  const distribute = useDistributeSettlement();

  const busy = startReview.isPending || runVerify.isPending || recordConfirm.isPending
    || recordAssign.isPending || approve.isPending || reject.isPending
    || setupRouting.isPending || setupEscrow.isPending || sendFin.isPending
    || recordRepay.isPending || releaseEscrow.isPending || distribute.isPending;

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data?.ar) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Receivable {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">Back to pipeline</Link>
        </div>
      </div>
    );
  }

  const { ar, escrow, transactions, merchant, settlement, confirmation, assignment } = data;
  const rawStage = ar.current_stage as string;
  const stage = normalizeStage(rawStage);
  const next = nextActionFor(stage);
  const stageIdx = AR_STAGES.indexOf(stage);
  const method: SettlementMethod = (settlement?.settlement_method as SettlementMethod) ?? (escrow ? "escrow" : "payment_routing");
  const fingerprint = receivableFingerprint({
    arNumber: ar.ar_number, buyer: ar.buyer_name, amount: Number(ar.invoice_amount),
    dueDate: ar.due_date, merchantId: ar.merchant_id,
  });

  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }

  function openAction(a: Action) {
    setAction(a);
    if (a === "confirm-buyer") {
      setBcAmount(String(ar.invoice_amount));
      setBcDue(ar.due_date);
    }
    if (a === "setup-routing") {
      setRWallet(fakeWalletAddress());
      setRAccount(ar.buyer_wallet ?? fakeWalletAddress());
      setRInstruction(`Send ${ar.invoice_amount} USDC to settlement wallet on or before ${ar.due_date}. Reference: ${ar.ar_number}.`);
    }
    if (a === "setup-escrow") setEAmount(String(ar.invoice_amount));
  }
  function closeDialog() { setAction(null); setNote(""); }

  async function confirm() {
    try {
      switch (action) {
        case "review":
          await startReview.mutateAsync(ar.id); toast.success("Verification opened"); break;
        case "verify":
          await runVerify.mutateAsync(ar.id); toast.success("Verification complete"); break;
        case "confirm-buyer":
          await recordConfirm.mutateAsync({
            arId: ar.id, buyerName: ar.buyer_name,
            confirmedAmount: Number(bcAmount) || Number(ar.invoice_amount),
            confirmedDueDate: bcDue || ar.due_date,
            dispute: bcDispute, acknowledged: bcAck,
          });
          toast.success(bcDispute ? "Dispute logged" : "Buyer confirmation recorded");
          break;
        case "record-assignment":
          await recordAssign.mutateAsync({
            arId: ar.id, assignmentType: asnType,
            noticeSent: asnNotice, buyerAcknowledged: asnAck,
          });
          toast.success("Receivable assignment recorded"); break;
        case "approve":
          await approve.mutateAsync({ arId: ar.id, fromStage: stage }); toast.success("Financing approved"); break;
        case "reject":
          await reject.mutateAsync({ arId: ar.id, currentStage: stage }); toast.success("Receivable rejected"); break;
        case "evidence":
          toast.success("Document request sent to merchant"); break;
        case "setup-routing":
          await setupRouting.mutateAsync({
            arId: ar.id, settlementWallet: rWallet, repaymentAccount: rAccount,
            buyerPaymentInstruction: rInstruction, dueDate: ar.due_date, routingRules: rRules,
          });
          toast.success("Payment routing instruction created"); break;
        case "setup-escrow":
          await setupEscrow.mutateAsync({
            arId: ar.id, stablecoin: eAsset, network: eNetwork,
            apr: Number(eApr), maturityDate: eMaturity,
            amount: Number(eAmount) || Number(ar.invoice_amount),
          });
          toast.success("Escrow contract deployed"); break;
        case "send-financing":
          await sendFin.mutateAsync({
            arId: ar.id, merchantId: ar.merchant_id,
            amount: Number(ar.financing_amount), apr: Number(ar.apr),
            escrowId: escrow?.id ?? null,
          });
          toast.success("Financing sent to merchant"); break;
        case "record-repayment":
          await recordRepay.mutateAsync({
            arId: ar.id, amount: Number(ar.invoice_amount),
            settlementWallet: settlement?.settlement_wallet ?? escrow?.wallet_address ?? "0xSettlement",
          });
          toast.success("Buyer repayment recorded"); break;
        case "release-escrow":
          if (!escrow) return;
          await releaseEscrow.mutateAsync({
            arId: ar.id, escrowId: escrow.id, escrowWallet: escrow.wallet_address,
            amount: Number(escrow.buyer_funded_amount) || Number(ar.invoice_amount),
          });
          toast.success("Escrow released"); break;
        case "distribute": {
          const total = Number(ar.invoice_amount);
          const principal = Number(ar.financing_amount);
          const interest = Math.round(principal * Number(ar.apr) / 100 * 0.16); // ~60 days
          const fee = Math.round(total * 0.005);
          const residual = Math.max(0, total - principal - interest - fee);
          await distribute.mutateAsync({
            arId: ar.id, totalAmount: total,
            financierPrincipal: principal, financierInterest: interest,
            merchantResidual: residual, fee, merchantId: ar.merchant_id,
            settlementWallet: settlement?.settlement_wallet ?? escrow?.wallet_address ?? "0xSettlement",
          });
          toast.success("Settlement distributed · lifecycle closed");
          break;
        }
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
          <ArrowLeft className="size-4" /> Receivables Pipeline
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
          {DISPLAY_STAGES.map((s, idx) => {
            const currentDisplay = displayStageFor(stage);
            const currentIdx = DISPLAY_STAGES.indexOf(currentDisplay);
            const reached = idx <= currentIdx;
            const current = idx === currentIdx;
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
                {idx < DISPLAY_STAGES.length - 1 && <ArrowRight className="size-3 text-muted-foreground/50" />}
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

          <SectionCard title="Receivable Fingerprint" description="Deterministic identifier for this receivable, anchored to invoice + buyer + due date.">
            <div className="rounded-lg border bg-muted/30 p-3">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                <Fingerprint className="size-3" /> Receivable fingerprint
              </div>
              <button onClick={() => copy(fingerprint)} className="font-mono text-xs hover:text-primary inline-flex items-center gap-2">
                {fingerprint} <Copy className="size-3" />
              </button>
            </div>
          </SectionCard>

          <ARVerificationDetails
            ar={{
              invoice_amount: ar.invoice_amount,
              financing_amount: ar.financing_amount,
              risk_score: ar.risk_score,
              current_stage: ar.current_stage,
            }}
            events={data.events ?? []}
          />

          <SectionCard title="Buyer Confirmation" description="Buyer must confirm invoice authenticity, amount, due date, and acknowledge repayment destination.">

            {confirmation ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Fact label="Status" value={confirmation.confirmation_status} />
                <Fact label="Confirmed amount" value={`$${Number(confirmation.confirmed_amount ?? 0).toLocaleString()}`} />
                <Fact label="Confirmed due date" value={confirmation.confirmed_due_date ?? "—"} />
                <Fact label="Dispute" value={confirmation.dispute_status} />
                <Fact label="Repayment acknowledged" value={confirmation.repayment_acknowledged ? "Yes" : "No"} />
                <Fact label="Confirmed at" value={confirmation.confirmed_at ? new Date(confirmation.confirmed_at).toLocaleString() : "—"} />
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic">Awaiting buyer confirmation.</div>
            )}
          </SectionCard>

          <SectionCard title="Receivable Assignment" description="Payment rights clarity: assignment, notice, and buyer acknowledgement.">
            {assignment ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Fact label="Type" value={assignment.assignment_type} />
                <Fact label="Status" value={assignment.assignment_status} />
                <Fact label="Notice sent" value={assignment.notice_sent ? "Yes" : "No"} />
                <Fact label="Buyer acknowledged" value={assignment.buyer_acknowledged ? "Yes" : "No"} />
                <Fact label="Repayment rights" value={assignment.repayment_rights_status} />
                <Fact label="Assigned at" value={assignment.assigned_at ? new Date(assignment.assigned_at).toLocaleString() : "—"} />
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic">No assignment recorded yet.</div>
            )}
          </SectionCard>

          <SectionCard title="Settlement Configuration" description="Default: controlled repayment routing. Escrow is an optional smart-contract layer.">
            {settlement ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-sm">
                  <span className={cn("inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                    method === "payment_routing" ? "bg-primary/10 text-primary" : "bg-fuchsia-100 text-fuchsia-700")}>
                    {method === "payment_routing" ? <RouteIcon className="size-3" /> : <Lock className="size-3" />}
                    {method === "payment_routing" ? "Controlled Payment Routing" : "Smart Contract Escrow"}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                  <Fact label="Settlement wallet" value={settlement.settlement_wallet ? `${settlement.settlement_wallet.slice(0, 10)}…${settlement.settlement_wallet.slice(-6)}` : "—"} mono />
                  <Fact label="Assignment" value={settlement.assignment_status} />
                  <Fact label="Repayment" value={settlement.repayment_status} />
                  <Fact label="Settlement" value={settlement.settlement_status} />
                  <Fact label="Due date" value={settlement.due_date ?? ar.due_date} />
                </div>
                {settlement.buyer_payment_instruction && (
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <div className="font-semibold mb-1">Buyer payment instruction</div>
                    {settlement.buyer_payment_instruction}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground italic">No settlement method chosen yet.</div>
            )}
          </SectionCard>

          <SectionCard title="Counterparties">
            <div className="grid sm:grid-cols-3 gap-3">
              <Party icon={<Building2 className="size-4" />} role="Merchant" name={merchant?.company_name ?? "—"} sub={merchant?.email ?? ""} />
              <Party
                icon={<Users className="size-4" />}
                role="Buyer"
                name={ar.buyer_name}
                sub={ar.buyer_wallet ? `${ar.buyer_wallet.slice(0, 10)}…${ar.buyer_wallet.slice(-6)}` : "Profile inlined below"}
              />
              <Party icon={<Wallet className="size-4" />} role="Financier" name="TMX Treasury" sub="Fireblocks · 3-of-5" />
            </div>
          </SectionCard>

          <MerchantProfileInline merchantName={merchant?.company_name ?? "Merchant"} email={merchant?.email ?? undefined} />

          <BuyerProfileInline buyerName={ar.buyer_name} />

          {stageIdx >= AR_STAGES.indexOf("Awaiting Repayment") && (
            <SectionCard title="Shipment & Fulfilment" description="Logistics evidence backing this receivable.">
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
                  { icon: <MapPin className="size-3" />, label: "In transit", at: "South China Sea", done: true },
                  { icon: <CheckCircle2 className="size-3" />, label: "Arrived destination", at: "Buyer signed POD", done: stageIdx >= AR_STAGES.indexOf("Settlement Completed") },
                ].map((ev) => (
                  <li key={ev.label} className="ml-3 relative">
                    <span className={cn("absolute -left-[14px] top-1 size-2.5 rounded-full", ev.done ? "bg-success" : "bg-muted-foreground/40")} />
                    <div className="text-sm font-medium flex items-center gap-1.5">{ev.icon} {ev.label}</div>
                    <div className="text-[11px] text-muted-foreground">{ev.at}</div>
                  </li>
                ))}
              </ol>
              <div className="mt-4 rounded-lg border bg-muted/30 p-3 text-xs">
                <div className="flex items-center gap-2 font-semibold mb-1"><Calendar className="size-3.5" /> Repayment pre-conditions</div>
                <ul className="space-y-1 text-muted-foreground">
                  <li>✓ Buyer confirmation on file</li>
                  <li>✓ Assignment notice acknowledged</li>
                  <li>✓ Bill of Lading verified</li>
                  <li>✓ Proof of Delivery received</li>
                </ul>
              </div>
            </SectionCard>
          )}

          {escrow && (
            <SectionCard title="Escrow Contract" description="Optional smart-contract settlement layer for this receivable.">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
                <Fact label="Escrow ID" value={escrow.escrow_number} />
                <Fact label="Status" value={escrow.escrow_status} />
                <Fact label="Stablecoin" value={`${escrow.stablecoin} · ${escrow.network}`} />
                <Fact label="Maturity" value={escrow.maturity_date ?? "—"} />
                <Fact label="Buyer funded" value={`$${Number(escrow.buyer_funded_amount).toLocaleString()}`} />
                <Fact label="Financed" value={`$${Number(escrow.financed_amount).toLocaleString()}`} />
              </div>
              <div className="rounded-lg border bg-muted/30 p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">Escrow wallet address</div>
                <button onClick={() => copy(escrow.wallet_address)} className="font-mono text-xs hover:text-primary inline-flex items-center gap-2">
                  {escrow.wallet_address}<Copy className="size-3" />
                </button>
              </div>
            </SectionCard>
          )}

          <SectionCard title="Transactions" description="On-chain activity for this receivable">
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
              {(stage === "Under Review" || stage === "Verified" || stage === "Buyer Confirmed" || stage === "Receivable Assigned") && (
                <>
                  <Button className="w-full bg-success text-white hover:bg-success/90" onClick={() => openAction("approve")} disabled={busy}>
                    <Check className="size-4 mr-1.5" /> Approve Financing
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => openAction("evidence")} disabled={busy}>
                    <FileQuestion className="size-4 mr-1.5" /> Request Details
                  </Button>
                  <Button variant="ghost" className="w-full text-destructive hover:bg-destructive/10" onClick={() => openAction("reject")} disabled={busy}>
                    <X className="size-4 mr-1.5" /> Reject
                  </Button>
                </>
              )}
              {stage === "Approved" && (
                <>
                  <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                    <div className="font-semibold mb-1">Choose Settlement Method</div>
                    <div className="text-muted-foreground">Default is controlled payment routing. Escrow is optional.</div>
                  </div>
                  <Button className="w-full bg-brand-gradient text-white" onClick={() => { setSettlementTab("payment_routing"); openAction("setup-routing"); }} disabled={busy}>
                    <RouteIcon className="size-4 mr-1.5" /> Controlled Payment Routing
                  </Button>
                  <Button variant="outline" className="w-full" onClick={() => { setSettlementTab("escrow"); openAction("setup-escrow"); }} disabled={busy}>
                    <Lock className="size-4 mr-1.5" /> Smart Contract Escrow (optional)
                  </Button>
                </>
              )}
              {stage === "Settlement Setup" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("send-financing")} disabled={busy}>
                  <Send className="size-4 mr-1.5" /> Send Financing To Merchant
                </Button>
              )}
              {stage === "Financing Sent" && (
                <div className="rounded-lg bg-muted/40 p-3 text-xs">Awaiting auto-progression to repayment monitoring…</div>
              )}
              {stage === "Awaiting Repayment" && (
                <>
                  <div className="rounded-lg bg-muted/40 p-3 text-xs">
                    {method === "escrow"
                      ? "Escrow holds buyer funds. Release on shipment/POD."
                      : "Monitoring buyer repayment via routing account."}
                  </div>
                  {method === "escrow" && escrow ? (
                    <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("release-escrow")} disabled={busy}>
                      <Banknote className="size-4 mr-1.5" /> Release Escrow
                    </Button>
                  ) : (
                    <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("record-repayment")} disabled={busy}>
                      <HandCoins className="size-4 mr-1.5" /> Record Buyer Repayment
                    </Button>
                  )}
                </>
              )}
              {stage === "Settlement Completed" && (
                <Button className="w-full bg-brand-gradient text-white" onClick={() => openAction("distribute")} disabled={busy}>
                  <Split className="size-4 mr-1.5" /> Distribute Settlement & Close
                </Button>
              )}
              {stage === "Closed" && (
                <div className="rounded-lg bg-success/10 border border-success/20 p-3 text-xs text-success text-center font-medium">
                  <CheckCircle2 className="size-3.5 inline mr-1" /> Lifecycle complete
                </div>
              )}

              <div className="border-t pt-3 mt-3 text-[10px] text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5"><Split className="size-3" /> Distribution allocates principal, interest, residual & fees</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Dialog open={action !== null} onOpenChange={o => { if (!o && !busy) closeDialog(); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{busy ? "Processing…" : (action && ACTION_COPY[action]?.title) || "Confirm action"}</DialogTitle>
            <DialogDescription>
              {busy ? "Please wait while the transaction is processed." : (action && ACTION_COPY[action]?.description) || next.hint}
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
              {action === "confirm-buyer" && (
                <div className="grid gap-3 py-1">
                  <div className="space-y-1.5"><Label>Confirmed amount (USD)</Label>
                    <Input value={bcAmount} onChange={e => setBcAmount(e.target.value)} />
                  </div>
                  <div className="space-y-1.5"><Label>Confirmed due date</Label>
                    <Input type="date" value={bcDue} onChange={e => setBcDue(e.target.value)} />
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox checked={bcAck} onCheckedChange={(v) => setBcAck(!!v)} />
                    Buyer acknowledged repayment destination
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox checked={bcDispute} onCheckedChange={(v) => setBcDispute(!!v)} />
                    Buyer raised a dispute
                  </label>
                </div>
              )}

              {action === "record-assignment" && (
                <div className="grid gap-3 py-1">
                  <div className="space-y-1.5"><Label>Assignment type</Label>
                    <select value={asnType} onChange={e => setAsnType(e.target.value)} className="h-9 w-full rounded-md border bg-transparent px-3 text-sm">
                      <option>Receivable Assignment</option>
                      <option>Notice of Assignment</option>
                      <option>Payment Undertaking</option>
                      <option>Repayment Instruction Acceptance</option>
                    </select>
                  </div>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox checked={asnNotice} onCheckedChange={v => setAsnNotice(!!v)} /> Notice of assignment sent to buyer
                  </label>
                  <label className="inline-flex items-center gap-2 text-sm">
                    <Checkbox checked={asnAck} onCheckedChange={v => setAsnAck(!!v)} /> Buyer acknowledged payment rights
                  </label>
                </div>
              )}

              {action === "setup-routing" && (
                <div className="grid gap-3 py-1">
                  <div className="space-y-1.5"><Label>Settlement wallet (financier)</Label>
                    <Input value={rWallet} onChange={e => setRWallet(e.target.value)} className="font-mono text-xs" />
                  </div>
                  <div className="space-y-1.5"><Label>Buyer payment wallet (on-chain destination)</Label>
                    <Input value={rAccount} onChange={e => setRAccount(e.target.value)} className="font-mono text-xs" placeholder="0x…" />
                  </div>
                  <div className="space-y-1.5"><Label>Buyer payment instruction</Label>
                    <Textarea rows={3} value={rInstruction} onChange={e => setRInstruction(e.target.value)} />
                  </div>
                  <div className="space-y-1.5"><Label>Routing rules</Label>
                    <Textarea rows={2} value={rRules} onChange={e => setRRules(e.target.value)} />
                  </div>
                </div>
              )}

              {action === "setup-escrow" && (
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
                    <div className="space-y-1.5 col-span-2"><Label>Total Invoice Value (USD)</Label><Input value={eAmount} onChange={e => setEAmount(e.target.value)} /></div>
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
              {busy ? <><Loader2 className="size-4 mr-1.5 animate-spin" /> Processing…</> : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const BLOCKCHAIN_STEPS: Record<string, string[]> = {
  "verify": [
    "Fetching trade data + invoice fingerprint",
    "Matching invoice to contract & shipment",
    "Cross-checking buyer profile",
    "Running duplicate-financing detector",
  ],
  "setup-escrow": [
    "Compiling escrow contract bytecode",
    "Estimating gas on selected network",
    "Signing deployment transaction",
    "Broadcasting to network mempool",
    "Awaiting block confirmation",
    "Indexing deployed contract address",
  ],
  "setup-routing": [
    "Provisioning settlement wallet on-chain",
    "Registering buyer payment wallet destination",
    "Publishing on-chain payment instruction",
    "Activating routing rules",
  ],
  "send-financing": [
    "Locking financier wallet nonce",
    "Estimating gas + bridge fees",
    "Signing ERC-20 transfer transaction",
    "Broadcasting to network",
    "Awaiting 12 block confirmations",
    "Crediting merchant wallet balance",
  ],
  "record-repayment": [
    "Detecting incoming settlement transfer",
    "Reconciling against buyer payment instruction",
    "Posting settlement to position ledger",
    "Awaiting finality",
  ],
  "release-escrow": [
    "Verifying shipment attestation",
    "Unlocking escrow vault contract",
    "Signing release transaction",
    "Broadcasting settlement to network",
    "Confirming final settlement on-chain",
  ],
  "distribute": [
    "Computing distribution waterfall",
    "Signing financier settlement transfer",
    "Signing merchant residual transfer",
    "Posting platform fee",
    "Finalizing position",
  ],
};

const ACTION_DURATION: Record<string, number> = {
  "verify": 3500,
  "setup-escrow": 7000,
  "setup-routing": 4500,
  "send-financing": 8500,
  "record-repayment": 5500,
  "release-escrow": 7000,
  "distribute": 4500,
};

function metaFor(action: Action, formNetwork: string, escrowNetwork?: string | null): BlockchainMeta {
  const network = action === "setup-escrow" ? formNetwork : (escrowNetwork ?? "Polygon");
  const gasMap: Record<string, string> = {
    Ethereum: "~ 0.0042 ETH",
    Polygon: "~ 0.018 MATIC",
    Base: "~ 0.00009 ETH",
    Arbitrum: "~ 0.00021 ETH",
  };
  const gwei: Record<string, string> = {
    Ethereum: "24", Polygon: "82", Base: "0.3", Arbitrum: "0.1",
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

function CheckRow({ label, ok }: { label: string; ok: boolean }) {
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className={cn("size-5 rounded-full grid place-items-center shrink-0", ok ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
        {ok ? <Check className="size-3" /> : <Loader2 className="size-3 animate-spin" />}
      </span>
      <span className={cn(ok ? "text-foreground" : "text-muted-foreground")}>{label}</span>
    </div>
  );
}

function Party({ icon, role, name, sub, interactive }: { icon: React.ReactNode; role: string; name: string; sub: string; interactive?: boolean }) {
  return (
    <div className={cn(
      "flex items-start gap-3 rounded-lg border p-3 transition",
      interactive ? "bg-card hover:border-primary/40 hover:bg-primary/5 cursor-pointer" : "bg-muted/20",
    )}>
      <span className="size-9 rounded-lg bg-card grid place-items-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate text-sm">{name}</div>
        {sub && <div className="text-[11px] text-muted-foreground truncate">{sub}</div>}
      </div>
    </div>
  );
}
