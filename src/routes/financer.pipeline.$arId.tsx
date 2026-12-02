import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { SectionCard } from "@/components/portal-shell";
import {
  ArrowLeft,
  Check,
  X,
  Send,
  ShieldCheck,
  Copy,
  CheckCircle2,
  ArrowRight,
  FileQuestion,
  Activity,
  Loader2,
  ExternalLink,
  Fuel,
  Hash,
  Building2,
  Users,
  Wallet,
  Calendar,
  Banknote,
  Link2,
  Route as RouteIcon,
  Lock,
  Fingerprint,
  AlertTriangle,
  FileText,
  Mail,
  Download,
} from "lucide-react";

import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  ADVANCE_RATE,
  AR_STAGES,
  DISPLAY_STAGES,
  PLATFORM_FEE_PCT,
  displayStageFor,
  quoteFee,
  nextActionFor,
  normalizeStage,
  receivableFingerprint,
  stageLabel,
  type ARStage,
  type SettlementMethod,
} from "@/lib/lifecycle";
import {
  useAR,
  useStartReview,
  useApproveAndCreateRoute,
  useRejectAR,
  useRequestDetails,
  useSendBuyerNotice,
  useBuyerDispute,
  useSendFinancing,
  useRecordRepayment,
  useReleaseEscrow,
  useDistributeSettlement,
  useRunBuyerVerification,
  useSendBuyerConfirmation,
  useResendBuyerInstructions,
  usePoolList,
  type PoolRow,
} from "@/lib/ar-queries";
import { errorMessage, formatUsd } from "@/lib/utils";
import { BlockchainProgress, type BlockchainMeta } from "@/components/blockchain-progress";
import { BuyerProfileInline } from "@/components/buyer-profile-inline";
import { MerchantProfileInline } from "@/components/merchant-profile-inline";
import { ARVerificationDetails } from "@/components/ar-verification-details";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount, useBalance, useSendTransaction, useSwitchChain } from "wagmi";
import { parseUnits } from "viem";
import { arcTestnet } from "@/lib/wagmi";

const ACTION_COPY: Record<string, { title: string; description: string }> = {
  review: { title: "Start review", description: "Open this receivable for underwriting." },
  approve: {
    title: "Approve Financing",
    description: "Confirm financing terms and create the buyer repayment route.",
  },
  reject: {
    title: "Reject receivable",
    description: "Decline this receivable. Provide a reason for the merchant.",
  },
  evidence: {
    title: "Request additional details",
    description: "Ask the merchant to upload further documentation before a decision.",
  },
  "send-notice": {
    title: "Send buyer notice",
    description: "Email the notice of assignment and payment instructions to the buyer.",
  },
  "send-financing": {
    title: "Send financing to merchant",
    description: "Disburse the advance to the merchant's wallet on-chain.",
  },
  "record-repayment": {
    title: "Record buyer repayment",
    description: "Confirm the buyer's repayment was received in the settlement wallet.",
  },
  "release-escrow": {
    title: "Release escrow",
    description: "Release the buyer-funded escrow to the settlement wallet for distribution.",
  },
  distribute: {
    title: "Close case",
    description: "Allocate principal, interest, fees, and residual — then close the lifecycle.",
  },
  "review-dispute": {
    title: "Review buyer dispute",
    description: "Review the buyer dispute before proceeding.",
  },
};

export const Route = createFileRoute("/financer/pipeline/$arId")({
  component: PipelineDetail,
});

type Action =
  | null
  | "review"
  | "approve"
  | "reject"
  | "evidence"
  | "send-notice"
  | "send-financing"
  | "record-repayment"
  | "release-escrow"
  | "distribute"
  | "review-dispute";

function PipelineDetail() {
  const { arId } = Route.useParams();
  const router = useRouter();
  const { data, isLoading } = useAR(arId);

  // Wallet hooks (used for distribute on-chain tx)
  const {
    isConnected: walletConnected,
    chainId: walletChainId,
    address: walletAddress,
  } = useAccount();
  const { sendTransactionAsync: sendTxAsync, isPending: isSendingDistTx } = useSendTransaction();
  const { switchChainAsync } = useSwitchChain();
  const { data: walletBalanceData } = useBalance({
    address: walletAddress,
    chainId: arcTestnet.id,
  });
  const walletUsdcBalance = walletBalanceData ? Number(walletBalanceData.value) / 1e18 : null;

  const [action, setAction] = useState<Action>(null);
  const [note, setNote] = useState("");

  // Approve modal fields
  const [aFinancing, setAFinancing] = useState("");
  const [aApr, setAApr] = useState("");
  const [aDue, setADue] = useState("");
  const [aPayout, setAPayout] = useState("");
  const [aBuyerEmail, setABuyerEmail] = useState("");
  const [aMethod, setAMethod] = useState<SettlementMethod>("payment_routing");

  const startReview = useStartReview();
  const runVerify = useRunBuyerVerification();
  const approveAndCreate = useApproveAndCreateRoute();
  const reject = useRejectAR();
  const requestDetails = useRequestDetails();
  const sendNotice = useSendBuyerNotice();
  const disputeBuyer = useBuyerDispute();
  const sendFin = useSendFinancing();
  const resendInstructions = useResendBuyerInstructions();
  const recordRepay = useRecordRepayment();
  const releaseEscrow = useReleaseEscrow();
  const distribute = useDistributeSettlement();
  const { data: pools = [] } = usePoolList();
  // null = financer has not chosen yet (use the default); "" = own wallet
  const [fundingPoolId, setFundingPoolId] = useState<string | null>(null);

  const busy =
    startReview.isPending ||
    runVerify.isPending ||
    approveAndCreate.isPending ||
    reject.isPending ||
    requestDetails.isPending ||
    sendNotice.isPending ||
    disputeBuyer.isPending ||
    sendFin.isPending ||
    resendInstructions.isPending ||
    recordRepay.isPending ||
    releaseEscrow.isPending ||
    distribute.isPending ||
    isSendingDistTx;

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data?.ar) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Receivable {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">
            Back to pipeline
          </Link>
        </div>
      </div>
    );
  }

  const { ar, escrow, transactions, merchant, settlement, kyc } = data;
  const fundedPool = data.pool ?? null;
  const financingNeeded = Number(ar.financing_amount);
  // Pool pricing: the seller picked a pool, so the fee is split into the
  // investors' yield and the platform fee, and the invoice must be funded
  // from that pool.
  const poolPriced = typeof ar.investor_yield === "number";
  const requestedPool = pools.find((p) => p.id === ar.requested_pool_id) ?? null;
  const lockedPoolId = poolPriced ? ar.requested_pool_id : null;
  const defaultPoolId =
    pools.find((p) => p.status === "Open" && p.available_liquidity >= financingNeeded)?.id ?? "";
  const selectedPoolId = lockedPoolId ?? fundingPoolId ?? defaultPoolId;
  const selectedPool = pools.find((p) => p.id === selectedPoolId) ?? null;
  const rawStage = ar.current_stage as string;
  const stage = normalizeStage(rawStage);
  const next = nextActionFor(stage);
  const stageIdx = AR_STAGES.indexOf(stage);
  const method: SettlementMethod =
    (settlement?.settlement_method as SettlementMethod) ?? (escrow ? "escrow" : "payment_routing");
  const fingerprint = receivableFingerprint({
    arNumber: ar.ar_number,
    buyer: ar.buyer_name,
    amount: Number(ar.invoice_amount),
    dueDate: ar.due_date,
    merchantId: ar.merchant_id,
  });

  const buyerLink =
    typeof window !== "undefined"
      ? `${window.location.origin}/ar-verification/${ar.ar_number}`
      : `/ar-verification/${ar.ar_number}`;

  function copy(s: string) {
    navigator.clipboard?.writeText(s);
    toast.success("Copied");
  }

  function openAction(a: Action) {
    setAction(a);
    if (a === "approve") {
      setAFinancing(String(Number(ar.invoice_amount) * ADVANCE_RATE));
      // Pool-priced: the rate of the pool the seller picked. Otherwise the flat fee.
      setAApr(String(Number(ar.apr)));
      setADue(ar.due_date ? String(ar.due_date).slice(0, 10) : "");
      setAPayout(merchant?.wallet_address ?? "");
      setABuyerEmail(ar.buyer_contact ?? "");
      setAMethod("payment_routing");
    }
  }
  function closeDialog() {
    setAction(null);
    setNote("");
  }

  async function confirm() {
    try {
      switch (action) {
        case "review":
          await startReview.mutateAsync(ar.id);
          toast.success("Review opened");
          break;
        case "approve":
          await approveAndCreate.mutateAsync({
            arId: ar.id,
            fromStage: stage,
            arNumber: ar.ar_number,
            financingAmount: Number(aFinancing),
            apr: Number(aApr),
            dueDate: aDue || ar.due_date,
            merchantPayoutAccount: aPayout,
            buyerEmail: ar.buyer_contact ?? "",
            settlementMethod: aMethod,
          });
          toast.success("Approved · payment route created");
          break;
        case "reject":
          await reject.mutateAsync({ arId: ar.id, currentStage: stage, reason: note });
          toast.success("Receivable rejected");
          break;
        case "evidence":
          await requestDetails.mutateAsync({ arId: ar.id, currentStage: stage, note });
          toast.success("Document request sent to merchant");
          break;
        case "send-notice":
          await sendNotice.mutateAsync(ar.id);
          toast.success("Notice sent to buyer");
          break;
        case "review-dispute":
          toast.success("Dispute logged for review");
          break;
        case "send-financing":
          await sendFin.mutateAsync({
            arId: ar.id,
            merchantId: ar.merchant_id,
            amount: Number(ar.financing_amount),
            apr: Number(ar.apr),
            escrowId: escrow?.id ?? null,
            fromStage: stage,
          });
          toast.success("Financing sent to merchant");
          break;
        case "record-repayment":
          await recordRepay.mutateAsync({
            arId: ar.id,
            amount: Number(ar.invoice_amount),
            settlementWallet:
              settlement?.settlement_wallet ?? escrow?.wallet_address ?? "0xSettlement",
          });
          toast.success("Buyer repayment recorded");
          break;
        case "release-escrow":
          if (!escrow) return;
          await releaseEscrow.mutateAsync({
            arId: ar.id,
            escrowId: escrow.id,
            escrowWallet: escrow.wallet_address,
            amount: Number(escrow.buyer_funded_amount) || Number(ar.invoice_amount),
          });
          toast.success("Escrow released");
          break;
        case "distribute": {
          if (fundedPool) {
            // Pool-funded: principal and yield go back to the pool in the
            // backend, so no wallet transaction is needed here.
            await distribute.mutateAsync({
              arId: ar.id,
              totalAmount: distTotal,
              financierPrincipal: distPrincipal,
              financierInterest: distAprFee,
              merchantResidual: distResidual,
              fee: distPlatformFee,
              merchantId: ar.merchant_id,
              settlementWallet:
                settlement?.settlement_wallet ?? escrow?.wallet_address ?? "0xSettlement",
              merchantPayoutAddress:
                settlement?.settlement_wallet ?? merchant?.wallet_address ?? undefined,
            });
            toast.success(`Principal and yield returned to ${fundedPool.name} · case closed`);
            break;
          }
          const payoutAddr = settlement?.settlement_wallet ?? merchant?.wallet_address ?? undefined;
          if (!walletConnected) {
            toast.error("Connect your wallet to send the residual to the merchant");
            return;
          }
          if (!payoutAddr) {
            toast.error("No merchant payout address configured");
            return;
          }
          if (walletChainId !== arcTestnet.id) {
            await switchChainAsync({ chainId: arcTestnet.id });
          }
          const residualUnits = parseUnits(distResidual.toFixed(18), 18);
          const txHash = await sendTxAsync({
            to: payoutAddr as `0x${string}`,
            value: residualUnits,
            chainId: arcTestnet.id,
          });
          await distribute.mutateAsync({
            arId: ar.id,
            totalAmount: distTotal,
            financierPrincipal: distPrincipal,
            financierInterest: distAprFee,
            merchantResidual: distResidual,
            fee: 0,
            merchantId: ar.merchant_id,
            settlementWallet:
              settlement?.settlement_wallet ?? escrow?.wallet_address ?? "0xSettlement",
            merchantPayoutAddress: payoutAddr,
          });
          toast.success(`Settlement distributed · tx ${txHash.slice(0, 10)}… · case closed`);
          break;
        }
      }
      closeDialog();
      router.invalidate();
    } catch (e: any) {
      toast.error(e?.message ?? "Action failed");
    }
  }

  const isReviewable =
    stage === "Review Pending" ||
    stage === "Under Review" ||
    stage === "Verified" ||
    stage === "Buyer Confirmed" ||
    stage === "Receivable Assigned";

  // Repayment progress (computed from on-chain buyer_repayment transactions)
  const repayTxs = transactions.filter((tx) => tx.tx_type === "buyer_repayment");
  const totalRepaid = repayTxs.reduce((sum, tx) => sum + Number(tx.amount), 0);
  const requiredAmount = Number(ar.invoice_amount); // buyer pays full invoice, not just financing amount
  const repaidPct = requiredAmount > 0 ? Math.min(100, (totalRepaid / requiredAmount) * 100) : 0;
  const isPaidInFull = totalRepaid >= requiredAmount && requiredAmount > 0;

  // Distribute breakdown (80% principal already sent, fee taken, remainder to merchant).
  // Pool-priced: yield to investors + platform fee, both fixed at approval.
  // Otherwise the old flat fee: apr % of the full invoice.
  const distTotal = Number(ar.invoice_amount);
  const distPrincipal = Number(ar.financing_amount); // already sent to merchant at financing
  const distAprFee = poolPriced ? Number(ar.investor_yield) : distTotal * (Number(ar.apr) / 100);
  const distPlatformFee = poolPriced ? Number(ar.platform_fee ?? 0) : 0;
  const distResidual = Math.max(
    0,
    Math.round((distTotal - distPrincipal - distAprFee - distPlatformFee) * 100) / 100,
  );
  // What the approve dialog shows, priced on the amount about to be approved.
  const approveQuote = poolPriced
    ? quoteFee({
        invoiceAmount: distTotal,
        financingAmount: Number(aFinancing) || 0,
        apyPct: Number(ar.apr),
        termDays: ar.fee_term_days ?? 0,
      })
    : null;
  const distFmt = (n: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/financer/pipeline"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> Receivables Pipeline
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <div className="font-mono text-xs text-muted-foreground">{ar.ar_number}</div>
            <h1 className="text-2xl font-bold tracking-tight mt-1">
              {merchant?.company_name ?? "Merchant"}
            </h1>
            <div className="text-sm text-muted-foreground mt-0.5">Buyer · {ar.buyer_name}</div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
              Current Status
            </div>
            <div className="px-3 py-1.5 rounded-full bg-brand-gradient text-white text-xs font-semibold shadow-soft">
              {stageLabel(stage)}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {DISPLAY_STAGES.map((s, idx) => {
            const currentDisplay = displayStageFor(stage);
            const currentIdx = DISPLAY_STAGES.indexOf(currentDisplay);
            const reached = idx <= currentIdx;
            const current = idx === currentIdx;
            return (
              <div key={s} className="flex items-center gap-1 shrink-0">
                <div
                  className={cn(
                    "px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap ring-1",
                    current
                      ? "bg-brand-gradient text-white ring-transparent shadow-soft"
                      : reached
                        ? "bg-success/15 text-success ring-success/30"
                        : "bg-muted/40 text-muted-foreground ring-border",
                  )}
                >
                  {reached && !current && <CheckCircle2 className="size-2.5 inline mr-1" />}
                  {stageLabel(s)}
                </div>
                {idx < DISPLAY_STAGES.length - 1 && (
                  <ArrowRight className="size-3 text-muted-foreground/50" />
                )}
              </div>
            );
          })}
        </div>
      </div>

      {stage === "Buyer Dispute" && (
        <div className="mb-6 rounded-2xl border border-rose-200 bg-rose-50/60 p-4 flex items-start gap-3">
          <AlertTriangle className="size-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold text-rose-900">Buyer Dispute Raised</div>
            <div className="text-rose-800/80 mt-0.5">
              The buyer disputed the receivable or repayment instruction. Review the dispute before
              sending financing.
              {settlement?.buyer_dispute_reason && (
                <div className="mt-1 italic">"{settlement.buyer_dispute_reason}"</div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        {/* LEFT */}
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Receivable">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <Fact
                label="Invoice value"
                value={`$${Number(ar.invoice_amount).toLocaleString()}`}
              />
              <Fact
                label="Financing amount"
                value={`$${Number(ar.financing_amount).toLocaleString()}`}
              />
              {poolPriced ? (
                <Fact
                  label="Pool rate"
                  value={`${ar.apr}% / yr · ${ar.fee_term_days ?? "—"} days`}
                />
              ) : (
                <Fact label="APR / Fee" value={`${ar.apr}%`} />
              )}
              <Fact label="Due date" value={String(ar.due_date).slice(0, 10)} />
              <Fact label="Risk score" value={`${ar.risk_score}/100`} />
              <Fact label="Merchant" value={merchant?.company_name ?? "—"} />
              <Fact label="Buyer" value={ar.buyer_name} />
              <Fact label="Submitted" value={new Date(ar.created_at).toLocaleDateString()} />
              {poolPriced && (
                <Fact label="Financing fee" value={formatUsd(distAprFee + distPlatformFee, 2)} />
              )}
              {fundedPool ? (
                <Fact label="Funded by" value={fundedPool.name} />
              ) : (
                requestedPool && <Fact label="Pool chosen by seller" value={requestedPool.name} />
              )}
            </div>
          </SectionCard>

          {(ar.cargo_commodity ||
            ar.cargo_bl_number ||
            ar.cargo_trade_ref ||
            ar.cargo_shipment_id) && (
            <SectionCard
              title="Cargo Details"
              description="The cargo trade this receivable comes from."
            >
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                <Fact label="Trade reference" value={ar.cargo_trade_ref ?? "—"} />
                <Fact label="Bill of lading" value={ar.cargo_bl_number ?? "—"} mono />
                <Fact label="Commodity" value={ar.cargo_commodity ?? "—"} />
                <Fact label="Carrier" value={ar.cargo_carrier ?? "—"} />
                <Fact label="Shipment ID" value={ar.cargo_shipment_id ?? "—"} mono />
                <Fact label="Origin" value={ar.cargo_origin ?? "—"} />
                <Fact label="Destination" value={ar.cargo_destination ?? "—"} />
                <Fact
                  label="Delivery date"
                  value={ar.cargo_delivery_date ? String(ar.cargo_delivery_date).slice(0, 10) : "—"}
                />
              </div>
            </SectionCard>
          )}

          <SectionCard
            title="Receivable Fingerprint"
            description="Deterministic identifier anchored to invoice + buyer + due date."
          >
            <div className="rounded-lg border bg-muted/30 p-3 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1 flex items-center gap-1.5">
                  <Fingerprint className="size-3" /> Receivable fingerprint
                </div>
                <div className="font-mono text-xs truncate">{fingerprint}</div>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => copy(fingerprint)}
                className="shrink-0"
              >
                <Copy className="size-3.5 mr-1.5" /> Copy
              </Button>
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

          {/* Payment route & buyer notice — shown after approval */}
          {settlement && (
            <div id="buyer-payment-route" className="scroll-mt-24">
              <SectionCard
                title="Buyer Payment Route"
                description="Auto-generated on approval. Send notice + instructions to the buyer."
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-sm">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                        method === "payment_routing"
                          ? "bg-primary/10 text-primary"
                          : "bg-fuchsia-100 text-fuchsia-700",
                      )}
                    >
                      {method === "payment_routing" ? (
                        <RouteIcon className="size-3" />
                      ) : (
                        <Lock className="size-3" />
                      )}
                      {method === "payment_routing"
                        ? "Controlled Payment Routing"
                        : "Smart Contract Escrow"}
                    </span>
                    {settlement.notice_sent_at && (
                      <span className="text-[11px] text-muted-foreground">
                        Notice sent {new Date(settlement.notice_sent_at).toLocaleString()}
                      </span>
                    )}
                    {settlement.buyer_acknowledged_at && (
                      <span className="text-[11px] text-success">
                        Buyer acknowledged{" "}
                        {new Date(settlement.buyer_acknowledged_at).toLocaleString()}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <Fact
                      label="Settlement method"
                      value={
                        method === "payment_routing" ? "Payment routing" : "Smart contract escrow"
                      }
                    />
                    <Fact label="Due date" value={settlement.due_date ?? ar.due_date} />
                    <Fact label="Buyer email" value={settlement.buyer_email || "—"} />
                  </div>
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      Buyer repayment address
                    </div>
                    <button
                      onClick={() => copy(settlement.settlement_wallet ?? "")}
                      className="font-mono text-xs hover:text-primary inline-flex items-center gap-2 break-all"
                    >
                      {settlement.settlement_wallet} <Copy className="size-3 shrink-0" />
                    </button>
                  </div>
                  {settlement.buyer_payment_instruction && (
                    <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                      <div className="font-semibold mb-1 flex items-center gap-1.5">
                        <FileText className="size-3" /> Payment instruction
                      </div>
                      {settlement.buyer_payment_instruction}
                    </div>
                  )}
                  {settlement.notice_of_assignment && (
                    <div className="rounded-lg border bg-muted/30 p-3 text-xs">
                      <div className="font-semibold mb-1 flex items-center gap-1.5">
                        <FileText className="size-3" /> Notice of assignment
                      </div>
                      {settlement.notice_of_assignment}
                    </div>
                  )}
                  <div className="rounded-lg border bg-muted/30 p-3">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                      Buyer confirmation link
                    </div>
                    <button
                      onClick={() => copy(buyerLink)}
                      className="font-mono text-[11px] hover:text-primary inline-flex items-center gap-2 break-all"
                    >
                      {buyerLink} <Copy className="size-3 shrink-0" />
                    </button>
                  </div>
                  {escrow && (
                    <div className="rounded-lg border bg-fuchsia-50/60 border-fuchsia-200 p-3 text-xs">
                      <div className="font-semibold mb-1 flex items-center gap-1.5">
                        <Lock className="size-3" /> Smart contract escrow
                      </div>
                      <div className="text-muted-foreground">
                        Contract: <span className="font-mono">{escrow.escrow_number}</span> ·{" "}
                        {escrow.network}
                      </div>
                      <Link
                        to="/financer/escrow/$escrowId"
                        params={{ escrowId: escrow.escrow_number }}
                        className="text-primary inline-flex items-center gap-1 mt-1"
                      >
                        View Contract <ExternalLink className="size-3" />
                      </Link>
                    </div>
                  )}
                </div>
              </SectionCard>
            </div>
          )}

          <SectionCard title="Counterparties">
            <div className="grid sm:grid-cols-3 gap-3">
              <Party
                icon={<Building2 className="size-4" />}
                role="Merchant"
                name={merchant?.company_name ?? "—"}
                sub={merchant?.email ?? ""}
              />
              <Party
                icon={<Users className="size-4" />}
                role="Buyer"
                name={ar.buyer_name}
                sub={
                  settlement?.buyer_email ||
                  (ar.buyer_wallet
                    ? `${ar.buyer_wallet.slice(0, 10)}…${ar.buyer_wallet.slice(-6)}`
                    : "—")
                }
              />
              <Party
                icon={<Wallet className="size-4" />}
                role="Financier"
                name="TMX Treasury"
                sub="Fireblocks · 3-of-5"
              />
            </div>
          </SectionCard>

          <MerchantProfileInline
            merchantName={merchant?.company_name ?? "Merchant"}
            email={merchant?.email ?? undefined}
          />

          <BuyerProfileInline
            buyerName={ar.buyer_name}
            buyerContact={ar.buyer_contact}
            buyerJurisdiction={ar.buyer_jurisdiction}
            buyerRegNo={ar.buyer_reg_no}
          />

          {kyc && (
            <SectionCard title="Buyer KYC" description="Identity verification submitted by buyer">
              <div className="space-y-0 divide-y text-sm">
                <KycRow label="KYC Status">
                  <span
                    className={cn(
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                      kyc.kyc_status === "Passed"
                        ? "bg-green-100 text-green-700"
                        : kyc.kyc_status === "Failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700",
                    )}
                  >
                    {kyc.kyc_status === "Passed" ? "✅" : kyc.kyc_status === "Failed" ? "❌" : "⏳"}{" "}
                    {kyc.kyc_status}
                  </span>
                </KycRow>
                <KycRow label="Full Name" value={kyc.full_name} />
                <KycRow label="Date of Birth" value={kyc.date_of_birth} />
                <KycRow label="Nationality" value={kyc.nationality} />
                <KycRow label="Document Type" value={kyc.document_type} />
                <KycRow label="Document Number" value={kyc.document_number} />
                {kyc.verified_at && (
                  <KycRow label="Verified At" value={new Date(kyc.verified_at).toLocaleString()} />
                )}
              </div>
            </SectionCard>
          )}

          <SectionCard title="Transactions" description="On-chain activity for this receivable">
            {transactions.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No transactions yet</div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx) => {
                  const gas =
                    tx.network === "Ethereum"
                      ? "$2.40"
                      : tx.network === "Base"
                        ? "$0.001"
                        : "$0.01";
                  const conf =
                    tx.status === "Confirmed" ? 120 + ((Number(tx.block_number) || 0) % 700) : 0;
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
                        <span className="inline-flex items-center gap-1">
                          <Activity className="size-3" /> {tx.network ?? "Arc Testnet"}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Hash className="size-3" /> Block #
                          {Number(tx.block_number).toLocaleString()}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Fuel className="size-3" /> Gas {gas}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="size-3" /> {conf} confs
                        </span>
                        <span className="ml-auto inline-flex items-center gap-1 text-primary">
                          <ExternalLink className="size-3" /> View
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </SectionCard>

          {stage === "Settlement Completed" && (
            <SectionCard title="Settlement Summary">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Fact
                  label="Buyer payment received"
                  value={`$${Number(ar.invoice_amount).toLocaleString()}`}
                />
                <Fact
                  label="Principal repaid"
                  value={`$${Number(ar.financing_amount).toLocaleString()}`}
                />
                <Fact label="Settlement date" value={new Date().toLocaleDateString()} />
              </div>
            </SectionCard>
          )}

          <SectionCard
            title="Activity Timeline"
            description="Lifecycle events and repayment activity for this receivable."
          >
            {(() => {
              type TimelineItem =
                | {
                    kind: "event";
                    id: string;
                    created_at: string;
                    from_stage?: string;
                    to_stage: string;
                    note?: string;
                  }
                | {
                    kind: "tx";
                    id: string;
                    created_at: string;
                    tx_type: string;
                    tx_hash: string;
                    amount: number;
                    status: string;
                  };

              const eventItems: TimelineItem[] = (data.events ?? []).map((ev) => ({
                kind: "event" as const,
                id: `ev-${ev.id}`,
                created_at: ev.created_at,
                from_stage: ev.from_stage ?? undefined,
                to_stage: ev.to_stage,
                note: ev.note ?? undefined,
              }));

              const txItems: TimelineItem[] = transactions.map((tx) => ({
                kind: "tx" as const,
                id: `tx-${tx.id}`,
                created_at: tx.created_at,
                tx_type: tx.tx_type,
                tx_hash: tx.tx_hash,
                amount: Number(tx.amount),
                status: tx.status,
              }));

              const combined = [...eventItems, ...txItems].sort(
                (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime(),
              );

              if (combined.length === 0) {
                return <div className="text-xs text-muted-foreground italic">No events yet.</div>;
              }

              return (
                <ol className="relative border-l border-border ml-2 space-y-3">
                  {combined.map((item) => (
                    <li key={item.id} className="ml-3 relative">
                      {item.kind === "tx" ? (
                        <span className="absolute -left-3.5 top-1 size-2.5 rounded-full bg-emerald-500" />
                      ) : (
                        <span className="absolute -left-3.5 top-1 size-2.5 rounded-full bg-primary" />
                      )}
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(item.created_at).toLocaleString()}
                      </div>
                      {item.kind === "event" ? (
                        <>
                          <div className="text-sm font-medium">
                            {item.from_stage ? `${item.from_stage} → ` : ""}
                            {item.to_stage}
                          </div>
                          {item.note && (
                            <div className="text-xs text-muted-foreground">{item.note}</div>
                          )}
                        </>
                      ) : (
                        <>
                          <div className="text-sm font-medium flex items-center gap-1.5">
                            <Banknote className="size-3.5 text-emerald-600 shrink-0" />
                            {item.tx_type}
                            <span className="font-semibold text-emerald-700">
                              ${item.amount.toLocaleString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-muted-foreground mt-0.5">
                            <span className="font-mono truncate max-w-40">
                              {item.tx_hash.slice(0, 10)}…{item.tx_hash.slice(-6)}
                            </span>
                            <a
                              href={`https://testnet.arcscan.app/tx/${item.tx_hash}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-0.5 text-primary hover:underline"
                            >
                              <ExternalLink className="size-2.5" /> View
                            </a>
                            <span
                              className={cn(
                                "ml-auto",
                                item.status === "Confirmed" ? "text-emerald-600" : "text-amber-600",
                              )}
                            >
                              {item.status}
                            </span>
                          </div>
                        </>
                      )}
                    </li>
                  ))}
                </ol>
              );
            })()}
          </SectionCard>
        </div>

        {/* RIGHT — Action panel */}
        <div className="space-y-4">
          <div className="rounded-2xl border bg-card shadow-soft overflow-hidden sticky top-6">
            <div className="bg-brand-gradient text-white px-5 py-4">
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">
                Next Action
              </div>
              <div className="text-base font-bold mt-0.5">{next.label}</div>
              <div className="text-[11px] opacity-80 mt-0.5">{next.hint}</div>
            </div>
            <div className="p-5 space-y-2.5">
              {(stage === "Submitted" || stage === "Buyer Not Verified") && (
                <SubmittedBuyerConfirmation
                  arId={ar.id}
                  buyerEmail={ar.buyer_contact ?? undefined}
                  sentAt={ar.buyer_confirmation_sent_at ?? undefined}
                  confirmToken={ar.buyer_confirmation_token}
                  busy={busy}
                  onRequestDetails={() => openAction("evidence")}
                  onReject={() => openAction("reject")}
                />
              )}

              {isReviewable && (
                <>
                  <Button
                    className="w-full bg-success text-white hover:bg-success/90"
                    onClick={() => openAction("approve")}
                    disabled={busy}
                  >
                    <Check className="size-4 mr-1.5" /> Approve Financing
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openAction("evidence")}
                    disabled={busy}
                  >
                    <FileQuestion className="size-4 mr-1.5" /> Request Details to Merchant
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full text-destructive hover:bg-destructive/10"
                    onClick={() => openAction("reject")}
                    disabled={busy}
                  >
                    <X className="size-4 mr-1.5" /> Reject
                  </Button>
                </>
              )}

              {stage === "Details Requested" && (
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 text-xs text-amber-800">
                  Awaiting merchant response. You can re-review once details are submitted.
                </div>
              )}

              {stage === "Rejected" && (
                <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-800 text-center">
                  Receivable rejected.
                </div>
              )}

              {(stage === "Approved" ||
                stage === "Payment Route Ready" ||
                stage === "Settlement Setup" ||
                stage === "Notice Sent" ||
                stage === "Buyer Acknowledged") && (
                <PaymentRouteSteps
                  stage={stage}
                  noticeSentAt={settlement?.notice_sent_at ?? null}
                  busy={busy}
                  buyerLink={buyerLink}
                  buyerEmail={settlement?.buyer_email ?? ""}
                  hasNoticeDoc={!!settlement?.notice_of_assignment}
                  hasInstructionDoc={!!settlement?.buyer_payment_instruction}
                  onCopyLink={() => copy(buyerLink)}
                  onSendNotice={() => openAction("send-notice")}
                  onResendInstructions={async () => {
                    try {
                      await resendInstructions.mutateAsync(ar.id);
                      toast.success("Payment instructions resent to buyer");
                      router.invalidate();
                    } catch (e: any) {
                      toast.error(e?.message ?? "Failed to resend instructions");
                    }
                  }}
                  financingAmount={Number(ar.financing_amount)}
                  settlementWallet={settlement?.settlement_wallet ?? null}
                  pools={pools}
                  selectedPool={selectedPool}
                  poolLocked={lockedPoolId !== null}
                  onFundingPoolChange={(id) => setFundingPoolId(id)}
                  onSendFinancingFromPool={async () => {
                    if (!selectedPool) return;
                    try {
                      await sendFin.mutateAsync({
                        arId: ar.id,
                        merchantId: ar.merchant_id,
                        amount: Number(ar.financing_amount),
                        apr: Number(ar.apr),
                        escrowId: escrow?.id ?? null,
                        fromStage: stage,
                        poolId: selectedPool.id,
                      });
                      toast.success(`Financing sent from ${selectedPool.name}`);
                      router.invalidate();
                    } catch (e) {
                      toast.error(errorMessage(e, "Funding from pool failed"));
                    }
                  }}
                  onSendFinancing={async (txHash: string) => {
                    await sendFin.mutateAsync({
                      arId: ar.id,
                      merchantId: ar.merchant_id,
                      amount: Number(ar.financing_amount),
                      apr: Number(ar.apr),
                      escrowId: escrow?.id ?? null,
                      fromStage: stage,
                      txHash,
                    });
                    toast.success("Financing sent to merchant");
                    router.invalidate();
                  }}
                />
              )}

              {stage === "Buyer Dispute" && (
                <>
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => openAction("review-dispute")}
                    disabled={busy}
                  >
                    <AlertTriangle className="size-4 mr-1.5" /> Review Dispute
                  </Button>
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => openAction("evidence")}
                    disabled={busy}
                  >
                    <FileQuestion className="size-4 mr-1.5" /> Request Merchant Details
                  </Button>
                  <Button
                    variant="ghost"
                    className="w-full text-destructive hover:bg-destructive/10"
                    onClick={() => openAction("reject")}
                    disabled={busy}
                  >
                    <X className="size-4 mr-1.5" /> Cancel Financing
                  </Button>
                </>
              )}

              {(stage === "Financing Sent" || stage === "Awaiting Repayment") && (
                <>
                  {/* Repayment progress */}
                  <div className="rounded-lg bg-muted/40 border border-border p-3 text-xs space-y-2">
                    <div className="flex items-center justify-between font-medium">
                      <span>Repayment progress</span>
                      {isPaidInFull ? (
                        <span className="text-emerald-600 font-semibold flex items-center gap-1">
                          <CheckCircle2 className="size-3" /> Paid in Full
                        </span>
                      ) : (
                        <span className="tabular-nums text-muted-foreground">
                          {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: "USD",
                          }).format(totalRepaid)}
                          {" / "}
                          {new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: "USD",
                          }).format(requiredAmount)}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 bg-border rounded-full overflow-hidden">
                      <div
                        className={cn(
                          "h-full rounded-full transition-all duration-500",
                          isPaidInFull ? "bg-emerald-500" : "bg-primary",
                        )}
                        style={{ width: `${repaidPct}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      {isPaidInFull
                        ? "Repaid in full — advancing to settlement."
                        : `Checking every 5s · ${repayTxs.length} payment${repayTxs.length !== 1 ? "s" : ""} received`}
                    </div>
                  </div>
                  {settlement?.settlement_wallet && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        document
                          .getElementById("buyer-payment-route")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                    >
                      <RouteIcon className="size-4 mr-1.5" /> View Payment Route
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => openAction("send-notice")}
                    disabled={busy}
                  >
                    <Mail className="size-4 mr-1.5" /> Resend Payment Instructions
                  </Button>
                  {settlement?.payment_token && (
                    <DemoLink
                      href={`/pay/${settlement.payment_token}`}
                      label="Open Buyer Payment Page"
                      hint="Demo shortcut: the page the buyer opens from the email."
                    />
                  )}
                  <Button
                    className="w-full bg-brand-gradient text-white"
                    onClick={() =>
                      openAction(
                        method === "escrow" && escrow ? "release-escrow" : "record-repayment",
                      )
                    }
                    disabled={busy || !isPaidInFull}
                  >
                    <CheckCircle2 className="size-4 mr-1.5" /> Mark as Settlement Completed
                  </Button>
                </>
              )}

              {stage === "Settlement Completed" && (
                <>
                  <Button
                    className="w-full bg-brand-gradient text-white"
                    onClick={() => openAction("distribute")}
                    disabled={busy}
                  >
                    <CheckCircle2 className="size-4 mr-1.5" /> Close Case
                  </Button>
                  {settlement?.settlement_wallet && (
                    <Button
                      variant="outline"
                      className="w-full"
                      onClick={() =>
                        document
                          .getElementById("buyer-payment-route")
                          ?.scrollIntoView({ behavior: "smooth", block: "start" })
                      }
                    >
                      <RouteIcon className="size-4 mr-1.5" /> View Settlement
                    </Button>
                  )}
                </>
              )}

              {stage === "Closed" && (
                <div className="rounded-lg bg-success/10 border border-success/20 p-3 text-xs text-success text-center font-medium">
                  <CheckCircle2 className="size-3.5 inline mr-1" /> Lifecycle complete
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <Dialog
        open={action !== null}
        onOpenChange={(o) => {
          if (!o && !busy) closeDialog();
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {busy ? "Processing…" : (action && ACTION_COPY[action]?.title) || "Confirm action"}
            </DialogTitle>
            <DialogDescription>
              {busy
                ? "Please wait while the transaction is processed."
                : (action && ACTION_COPY[action]?.description) || next.hint}
            </DialogDescription>
          </DialogHeader>

          {busy && BLOCKCHAIN_STEPS[action ?? ""] ? (
            <BlockchainProgress
              active
              steps={BLOCKCHAIN_STEPS[action ?? ""]!}
              totalMs={ACTION_DURATION[action ?? ""] ?? 6000}
              meta={metaFor(action, escrow?.network)}
            />
          ) : (
            <>
              {action === "approve" && (
                <div className="grid gap-3 py-1">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label>Financing amount (USD)</Label>
                      <Input value={aFinancing} readOnly className="bg-muted/40 cursor-default" />
                      <p className="text-[10px] text-muted-foreground">80% of invoice</p>
                    </div>
                    <div className="space-y-1.5">
                      <Label>{poolPriced ? "Pool rate" : "Fee / APR (%)"}</Label>
                      <Input
                        value={
                          poolPriced ? `${aApr}% per year · ${ar.fee_term_days ?? "—"} days` : aApr
                        }
                        readOnly
                        className="bg-muted/40 cursor-default"
                      />
                      {poolPriced && (
                        <p className="text-[10px] text-muted-foreground">
                          {requestedPool?.name ?? "Pool"} · chosen by the seller
                        </p>
                      )}
                    </div>
                    <div className="space-y-1.5 col-span-2">
                      <Label>Due date</Label>
                      <Input
                        type="date"
                        value={aDue}
                        readOnly
                        className="bg-muted/40 cursor-default"
                      />
                    </div>
                  </div>
                  {approveQuote && (
                    <dl className="rounded-lg border divide-y text-xs">
                      <div className="flex items-center justify-between px-3 py-1.5">
                        <dt className="text-muted-foreground">Yield to pool investors</dt>
                        <dd className="font-medium tabular-nums">
                          {formatUsd(approveQuote.investorYield, 2)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between px-3 py-1.5">
                        <dt className="text-muted-foreground">
                          Platform fee ({PLATFORM_FEE_PCT}% of invoice)
                        </dt>
                        <dd className="font-medium tabular-nums">
                          {formatUsd(approveQuote.platformFee, 2)}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between px-3 py-1.5">
                        <dt className="font-medium">Total fee paid by seller</dt>
                        <dd className="font-semibold tabular-nums">
                          {formatUsd(approveQuote.totalFee, 2)}
                        </dd>
                      </div>
                    </dl>
                  )}
                  <div className="space-y-1.5">
                    <Label>Seller is paid to</Label>
                    <Input
                      value={data.merchant_payout?.label ?? aPayout}
                      readOnly
                      className="font-mono text-xs bg-muted/40 cursor-default"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Settlement method</Label>
                    <div className="rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
                      Controlled Payment Routing (default)
                    </div>
                  </div>
                </div>
              )}

              {(action === "reject" || action === "evidence" || action === "review-dispute") && (
                <Textarea
                  rows={4}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={
                    action === "reject"
                      ? "Reason for rejection…"
                      : action === "review-dispute"
                        ? "Notes on dispute review…"
                        : "List required documents…"
                  }
                />
              )}

              {action === "send-notice" && (
                <div className="text-sm text-muted-foreground py-1">
                  This will email the notice of assignment and payment instructions to{" "}
                  <b>{settlement?.buyer_email || ar.buyer_name}</b>.
                </div>
              )}

              {action === "distribute" && (
                <div className="py-1 space-y-3">
                  {fundedPool && (
                    <div className="rounded-lg border bg-muted/40 p-2.5 text-[11px] text-muted-foreground">
                      This invoice was funded from <b>{fundedPool.name}</b>. Principal and yield
                      return to the pool, and each investor's balance updates automatically.
                    </div>
                  )}
                  {!fundedPool && !walletConnected && (
                    <div className="rounded-lg border bg-amber-50/60 border-amber-200 p-2.5 flex flex-col gap-2">
                      <p className="text-[11px] text-amber-800">
                        Connect your wallet to send the residual USDC to the merchant.
                      </p>
                      <ConnectButton />
                    </div>
                  )}
                  {!fundedPool && walletConnected && (
                    <div
                      className={cn(
                        "rounded-lg border p-2 flex items-center justify-between text-[11px]",
                        walletUsdcBalance !== null && walletUsdcBalance < distResidual
                          ? "bg-rose-50 border-rose-200 text-rose-800"
                          : "bg-muted/50 border-border text-muted-foreground",
                      )}
                    >
                      <span>Wallet USDC</span>
                      <span className="font-semibold tabular-nums">
                        {walletUsdcBalance !== null
                          ? new Intl.NumberFormat("en-US", {
                              style: "currency",
                              currency: "USD",
                            }).format(walletUsdcBalance)
                          : "—"}
                      </span>
                    </div>
                  )}
                  <p className="text-sm text-muted-foreground">
                    Buyer paid the full invoice. Distribute as follows:
                  </p>
                  <div className="rounded-lg border divide-y text-sm">
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-muted-foreground">Buyer repayment received</span>
                      <span className="font-semibold">{distFmt(distTotal)}</span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-muted-foreground">
                        {fundedPool
                          ? "Principal returned to pool"
                          : "Financier recoups principal (sent at financing)"}
                      </span>
                      <span className="font-semibold text-muted-foreground">
                        − {distFmt(distPrincipal)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between px-3 py-2">
                      <span className="text-muted-foreground">
                        {poolPriced
                          ? `Yield to investors (${ar.apr}% / yr, ${ar.fee_term_days ?? "—"} days)`
                          : fundedPool
                            ? `Yield to pool investors (${ar.apr}%)`
                            : `APR fee (${ar.apr}%) retained by financier`}
                      </span>
                      <span className="font-semibold text-muted-foreground">
                        − {distFmt(distAprFee)}
                      </span>
                    </div>
                    {distPlatformFee > 0 && (
                      <div className="flex items-center justify-between px-3 py-2">
                        <span className="text-muted-foreground">
                          Platform fee to financier ({PLATFORM_FEE_PCT}% of invoice)
                        </span>
                        <span className="font-semibold text-muted-foreground">
                          − {distFmt(distPlatformFee)}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between px-3 py-2 bg-success/5 rounded-b-lg">
                      <span className="font-medium">Sent to merchant now</span>
                      <span className="font-bold text-success">{distFmt(distResidual)}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    Merchant already received {distFmt(distPrincipal)} at financing. Total merchant
                    payout: {distFmt(distPrincipal + distResidual)}.
                  </p>
                </div>
              )}
            </>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={closeDialog} disabled={busy}>
              Cancel
            </Button>
            <Button
              className="bg-brand-gradient text-white min-w-[110px]"
              onClick={confirm}
              disabled={
                busy ||
                (action === "distribute" &&
                  !fundedPool &&
                  (!walletConnected ||
                    (walletUsdcBalance !== null && walletUsdcBalance < distResidual)))
              }
            >
              {busy ? (
                <>
                  <Loader2 className="size-4 mr-1.5 animate-spin" />
                  {isSendingDistTx ? "Sending tx…" : "Processing…"}
                </>
              ) : action === "approve" ? (
                "Approve and Create Payment Route"
              ) : action === "distribute" ? (
                fundedPool ? (
                  "Distribute & Close Case"
                ) : (
                  "Send & Close Case"
                )
              ) : (
                "Confirm"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

const BLOCKCHAIN_STEPS: Record<string, string[]> = {
  approve: [
    "Confirming financing terms",
    "Provisioning settlement wallet on-chain",
    "Generating notice of assignment",
    "Creating buyer payment instruction",
    "Anchoring payment route",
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
  distribute: [
    "Computing distribution waterfall",
    "Signing financier settlement transfer",
    "Signing merchant residual transfer",
    "Posting platform fee",
    "Finalizing position",
  ],
};

const ACTION_DURATION: Record<string, number> = {
  approve: 6000,
  "send-notice": 3500,
  "send-financing": 8500,
  "record-repayment": 5500,
  "release-escrow": 7000,
  distribute: 4500,
};

function metaFor(_action: Action, escrowNetwork?: string | null): BlockchainMeta {
  const network = escrowNetwork ?? "Arc Testnet";
  const gasMap: Record<string, string> = {
    Ethereum: "~ 0.0042 ETH",
    "Arc Testnet": "~ 0.018 MATIC",
    Base: "~ 0.00009 ETH",
    Arbitrum: "~ 0.00021 ETH",
  };
  const gwei: Record<string, string> = {
    Ethereum: "24",
    "Arc Testnet": "82",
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
      <div
        className={cn("text-sm font-semibold text-foreground mt-0.5", mono && "font-mono text-xs")}
      >
        {value}
      </div>
    </div>
  );
}

function Party({
  icon,
  role,
  name,
  sub,
}: {
  icon: React.ReactNode;
  role: string;
  name: string;
  sub: string;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border p-3 bg-muted/20">
      <span className="size-9 rounded-lg bg-card grid place-items-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate text-sm">{name}</div>
        {sub && <div className="text-[11px] text-muted-foreground truncate">{sub}</div>}
      </div>
    </div>
  );
}

function PaymentRouteSteps({
  stage,
  noticeSentAt,
  busy,
  buyerLink,
  buyerEmail,
  hasNoticeDoc,
  hasInstructionDoc,
  onCopyLink,
  onSendNotice,
  onSendFinancing,
  onResendInstructions,
  financingAmount,
  settlementWallet,
  pools,
  selectedPool,
  poolLocked,
  onFundingPoolChange,
  onSendFinancingFromPool,
}: {
  stage: ARStage;
  noticeSentAt: string | null;
  busy: boolean;
  buyerLink: string;
  buyerEmail: string;
  hasNoticeDoc: boolean;
  hasInstructionDoc: boolean;
  onCopyLink: () => void;
  onSendNotice: () => void;
  onSendFinancing: (txHash: string) => Promise<void>;
  onResendInstructions: () => Promise<void>;
  financingAmount: number;
  settlementWallet: string | null;
  pools: PoolRow[];
  selectedPool: PoolRow | null;
  /** The seller picked this pool and the fee is priced from it, so it cannot be changed. */
  poolLocked: boolean;
  onFundingPoolChange: (id: string) => void;
  onSendFinancingFromPool: () => Promise<void>;
}) {
  const { isConnected, chainId, address } = useAccount();
  const { sendTransactionAsync, isPending: isSendingTx } = useSendTransaction();
  const { switchChainAsync } = useSwitchChain();
  const { data: balanceData } = useBalance({ address, chainId: arcTestnet.id });

  // Native USDC on Arc has 18 decimals
  const usdcBalance = balanceData ? Number(balanceData.value) / 1e18 : null;
  const hasInsufficientBalance =
    usdcBalance !== null && isConnected && usdcBalance < financingAmount;
  // Funding from an investor pool needs no wallet: the backend moves the capital.
  const usingPool = selectedPool !== null;
  const poolShort = usingPool && selectedPool.available_liquidity < financingAmount;

  async function handleSendFinancing() {
    if (!isConnected) {
      toast.error("Please connect your wallet first");
      return;
    }
    if (!settlementWallet) {
      toast.error("No settlement wallet configured");
      return;
    }
    try {
      if (chainId !== arcTestnet.id) {
        await switchChainAsync({ chainId: arcTestnet.id });
      }
      const amountUnits = parseUnits(financingAmount.toFixed(18), 18);
      const txHash = await sendTransactionAsync({
        to: settlementWallet as `0x${string}`,
        value: amountUnits,
        chainId: arcTestnet.id,
      });
      await onSendFinancing(txHash);
    } catch (e: any) {
      if (e?.code !== 4001 && e?.name !== "UserRejectedRequestError") {
        toast.error(e?.message ?? "Transaction failed");
      }
    }
  }

  const step1Done = stage === "Notice Sent" || stage === "Buyer Acknowledged" || !!noticeSentAt;
  const showStep2 = step1Done;

  function fakeDownload(name: string) {
    const blob = new Blob([`Mock document: ${name}\nGenerated ${new Date().toISOString()}\n`], {
      type: "text/plain",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    toast.success(`${name} downloaded`);
  }

  return (
    <div className="space-y-0">
      <StepCard
        index={1}
        title="Send Buyer Instructions"
        hint={
          buyerEmail
            ? `Will be emailed to ${buyerEmail}`
            : "Email the notice of assignment and repayment instructions to the buyer."
        }
        done={step1Done}
        active={!step1Done}
        actionLabel="Send Payment Details to Buyer"
        actionIcon={<Send className="size-4 mr-1.5" />}
        onAction={onSendNotice}
        busy={busy}
        extras={
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              size="sm"
              variant="outline"
              className="text-[11px] h-7"
              disabled={!hasNoticeDoc && !step1Done}
              onClick={() => fakeDownload("notice-of-assignment.pdf")}
            >
              <Download className="size-3 mr-1" /> Notice of Assignment
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-[11px] h-7"
              disabled={!hasInstructionDoc && !step1Done}
              onClick={() => fakeDownload("payment-instructions.pdf")}
            >
              <Download className="size-3 mr-1" /> Payment Instructions
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="text-[11px] h-7 col-span-2"
              onClick={onCopyLink}
            >
              <Link2 className="size-3 mr-1" /> Copy Buyer Confirmation Link
            </Button>
            {step1Done && (
              <Button
                size="sm"
                variant="outline"
                className="text-[11px] h-7 col-span-2"
                onClick={() => void onResendInstructions()}
                disabled={busy}
              >
                <Mail className="size-3 mr-1" /> Resend Instructions
              </Button>
            )}
          </div>
        }
      />
      {showStep2 && (
        <>
          <StepArrow />
          <StepCard
            index={2}
            title="Send Financing to Merchant"
            hint={
              usingPool
                ? `Fund ${formatUsd(financingAmount)} from ${selectedPool.name}. Idle liquidity: ${formatUsd(selectedPool.available_liquidity)}.${
                    poolShort ? " Not enough idle liquidity." : ""
                  }`
                : isConnected
                  ? `Send ${new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(financingAmount)} USDC to merchant on Arc Testnet.${
                      hasInsufficientBalance ? " Insufficient balance." : ""
                    }`
                  : "Connect your wallet to disburse the advance to the merchant."
            }
            done={false}
            active={step1Done}
            actionLabel={usingPool ? "Fund from Pool" : isSendingTx ? "Sending…" : "Send Financing"}
            actionIcon={
              isSendingTx ? (
                <Loader2 className="size-4 mr-1.5 animate-spin" />
              ) : (
                <Send className="size-4 mr-1.5" />
              )
            }
            onAction={() => {
              if (usingPool) {
                void onSendFinancingFromPool();
              } else {
                void handleSendFinancing();
              }
            }}
            busy={
              usingPool
                ? busy || poolShort
                : busy || isSendingTx || !isConnected || hasInsufficientBalance
            }
            extras={
              <div className="space-y-2">
                <div className="space-y-1">
                  <label
                    className="text-[11px] font-medium text-muted-foreground"
                    htmlFor="funding-source"
                  >
                    Funding source
                  </label>
                  <select
                    id="funding-source"
                    className="h-8 w-full rounded-md border border-input bg-transparent px-2 text-xs"
                    value={selectedPool?.id ?? ""}
                    disabled={poolLocked}
                    onChange={(e) => onFundingPoolChange(e.target.value)}
                  >
                    {pools
                      .filter((p) => (poolLocked ? p.id === selectedPool?.id : p.status === "Open"))
                      .map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} · {formatUsd(p.available_liquidity)} idle
                        </option>
                      ))}
                    {!poolLocked && <option value="">Own wallet (on-chain transfer)</option>}
                  </select>
                  {poolLocked && (
                    <p className="text-[10px] text-muted-foreground">
                      Chosen by the seller. The fee is priced from this pool.
                    </p>
                  )}
                </div>
                {!usingPool && !isConnected && (
                  <div className="rounded-lg border bg-amber-50/60 border-amber-200 p-2 flex flex-col items-start gap-2">
                    <p className="text-[11px] text-amber-800">
                      Connect your wallet to send USDC on Arc Testnet.
                    </p>
                    <ConnectButton />
                  </div>
                )}
                {!usingPool && isConnected && (
                  <div
                    className={cn(
                      "rounded-lg border p-2 flex items-center justify-between text-[11px]",
                      hasInsufficientBalance
                        ? "bg-rose-50 border-rose-200 text-rose-800"
                        : "bg-muted/50 border-border text-muted-foreground",
                    )}
                  >
                    <span>Wallet USDC</span>
                    <span className="font-semibold tabular-nums">
                      {usdcBalance !== null
                        ? new Intl.NumberFormat("en-US", {
                            style: "currency",
                            currency: "USD",
                          }).format(usdcBalance)
                        : "—"}
                    </span>
                  </div>
                )}
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[11px] h-7 w-full"
                  onClick={() => fakeDownload("disbursement-sheet.pdf")}
                >
                  <Download className="size-3 mr-1" /> Download Disbursement Sheet
                </Button>
              </div>
            }
          />
        </>
      )}
    </div>
  );
}

function StepArrow() {
  return (
    <div className="flex justify-center py-1.5" aria-hidden>
      <div className="flex flex-col items-center text-muted-foreground/60">
        <div className="w-px h-3 bg-border" />
        <ArrowRight className="size-3.5 rotate-90 -my-0.5" />
        <div className="w-px h-3 bg-border" />
      </div>
    </div>
  );
}

function StepCard({
  index,
  title,
  hint,
  done,
  active,
  actionLabel,
  actionIcon,
  onAction,
  busy,
  actionClass,
  extras,
}: {
  index: number;
  title: string;
  hint: string;
  done: boolean;
  active: boolean;
  actionLabel?: string;
  actionIcon?: React.ReactNode;
  onAction?: () => void;
  busy: boolean;
  actionClass?: string;
  extras?: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "rounded-lg border p-3 space-y-2",
        done
          ? "bg-success/5 border-success/30"
          : active
            ? "bg-card border-primary/40 shadow-soft"
            : "bg-muted/30 border-border opacity-70",
      )}
    >
      <div className="flex items-start gap-2.5">
        <div
          className={cn(
            "size-6 rounded-full grid place-items-center text-[11px] font-bold shrink-0",
            done
              ? "bg-success text-white"
              : active
                ? "bg-brand-gradient text-white"
                : "bg-muted text-muted-foreground",
          )}
        >
          {done ? <Check className="size-3.5" /> : index}
        </div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold leading-tight">{title}</div>
          <div className="text-[11px] text-muted-foreground mt-0.5">{hint}</div>
        </div>
      </div>
      {done ? (
        <Button
          className="w-full bg-success/10 text-success border border-success/30 cursor-default"
          disabled
        >
          <Check className="size-4 mr-1.5" /> Completed
        </Button>
      ) : actionLabel ? (
        <Button
          className={cn("w-full", actionClass ?? "bg-brand-gradient text-white")}
          disabled={!active || busy}
          onClick={onAction}
        >
          {actionIcon}
          {actionLabel}
        </Button>
      ) : active ? (
        <div className="flex items-center gap-2 rounded-lg border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">
          <Loader2 className="size-3.5 animate-spin shrink-0" />
          Waiting for buyer response…
        </div>
      ) : null}
      {extras && <div className="pt-1">{extras}</div>}
    </div>
  );
}

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function SubmittedBuyerConfirmation({
  arId,
  buyerEmail,
  sentAt,
  confirmToken,
  busy,
  onRequestDetails,
  onReject,
}: {
  arId: string;
  buyerEmail?: string;
  sentAt?: string;
  confirmToken?: string | null;
  busy: boolean;
  onRequestDetails: () => void;
  onReject: () => void;
}) {
  const [localSentAt, setLocalSentAt] = useState<string | undefined>(sentAt);
  const sent = !!localSentAt;
  const sendConfirmation = useSendBuyerConfirmation();

  async function handleSend() {
    try {
      const result = await sendConfirmation.mutateAsync(arId);
      setLocalSentAt(new Date().toISOString());
      toast.success(`Confirmation email sent to ${result.to}`);
    } catch (e: any) {
      toast.error(e?.message ?? "Failed to send confirmation email");
    }
  }

  return (
    <>
      <div className="rounded-lg bg-muted/40 border p-3 text-xs space-y-1.5">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
          Step · Buyer Confirmation
        </div>
        <div className="text-foreground">
          Merchant has submitted the receivable with invoice, shipment and buyer profile (verified
          merchant-side). Send a confirmation request to the buyer, then await their confirmation.
        </div>
        {buyerEmail && (
          <div className="flex items-center gap-1 text-muted-foreground pt-0.5">
            <Mail className="size-3 shrink-0" />
            <span className="truncate">{buyerEmail}</span>
          </div>
        )}
        {!buyerEmail && (
          <div className="flex items-center gap-1 text-amber-600 pt-0.5">
            <AlertTriangle className="size-3 shrink-0" />
            <span>No buyer contact email — add one to send</span>
          </div>
        )}
      </div>

      {sent && localSentAt && (
        <div className="rounded-lg border border-blue-200 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-800 p-3 text-xs space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-medium text-blue-700 dark:text-blue-400">
              <span className="relative flex size-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75" />
                <span className="relative inline-flex rounded-full size-2 bg-blue-500" />
              </span>
              Awaiting buyer response
            </div>
            <span className="text-blue-500 dark:text-blue-400 tabular-nums">
              {relativeTime(localSentAt)}
            </span>
          </div>
          <div className="text-blue-600/80 dark:text-blue-400/70 leading-relaxed">
            Email sent to <span className="font-medium">{buyerEmail}</span>. The buyer will receive
            a link to confirm or dispute the invoice. This page will update once they respond.
          </div>
          <div className="flex items-center gap-1 text-blue-500/70 dark:text-blue-400/50">
            <Calendar className="size-3 shrink-0" />
            <span>
              Sent{" "}
              {new Date(localSentAt).toLocaleString(undefined, {
                dateStyle: "medium",
                timeStyle: "short",
              })}
            </span>
          </div>
        </div>
      )}
      <Button
        className="w-full bg-brand-gradient text-white"
        disabled={busy || sendConfirmation.isPending || !buyerEmail}
        onClick={handleSend}
      >
        {sendConfirmation.isPending ? (
          <>
            <Loader2 className="size-4 mr-1.5 animate-spin" /> Sending…
          </>
        ) : sent ? (
          <>
            <Send className="size-4 mr-1.5" /> Resend Confirmation Email
          </>
        ) : (
          <>
            <Send className="size-4 mr-1.5" /> Send Verification to Buyer
          </>
        )}
      </Button>
      {sent && confirmToken && (
        <DemoLink
          href={`/buyer-confirm/${confirmToken}`}
          label="Open Buyer Confirmation Page"
          hint="Demo shortcut: the page the buyer opens from the email."
        />
      )}
      <Button variant="outline" className="w-full" onClick={onRequestDetails} disabled={busy}>
        <FileQuestion className="size-4 mr-1.5" /> Request Details to Merchant
      </Button>
      <Button
        variant="ghost"
        className="w-full text-destructive hover:bg-destructive/10"
        onClick={onReject}
        disabled={busy}
      >
        <X className="size-4 mr-1.5" /> Reject Receivable
      </Button>
    </>
  );
}

/** Opens one of the buyer's public pages in a new tab, for running the demo without email. */
function DemoLink({ href, label, hint }: { href: string; label: string; hint: string }) {
  return (
    <div className="space-y-1">
      <Button asChild variant="outline" className="w-full border-dashed">
        <a href={href} target="_blank" rel="noreferrer">
          <ExternalLink className="size-4 mr-1.5" /> {label}
        </a>
      </Button>
      <p className="text-[10px] text-muted-foreground text-center">{hint}</p>
    </div>
  );
}

function KycRow({
  label,
  value,
  children,
}: {
  label: string;
  value?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between py-2 gap-3">
      <span className="text-xs text-muted-foreground shrink-0">{label}</span>
      {children ? children : <span className="text-xs font-medium text-right">{value ?? "—"}</span>}
    </div>
  );
}
