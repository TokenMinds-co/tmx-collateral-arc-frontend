import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import {
  ArrowLeft,
  ShieldCheck,
  FileCheck,
  Building2,
  Users,
  Wallet,
  Banknote,
  Activity,
  ArrowRight,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Check,
  AlertTriangle,
} from "lucide-react";
import { useAR, useBuyerAcknowledge, useBuyerDispute } from "@/lib/ar-queries";
import { AR_STAGES, normalizeStage, STAGE_TONE } from "@/lib/lifecycle";
import { toast } from "sonner";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/ar-verification/$arId")({
  component: ARVerificationPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load AR verification</h2>
          <p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : String(error)}</p>
          <Button
            onClick={() => {
              router.invalidate();
              reset();
            }}
          >
            Retry
          </Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { arId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">AR {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">
            Back to pipeline
          </Link>
        </div>
      </div>
    );
  },
});

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}

function copy(s: string) {
  navigator.clipboard?.writeText(s);
  toast.success("Copied");
}

function ARVerificationPage() {
  const { arId } = Route.useParams();
  const router = useRouter();
  const { data, isLoading } = useAR(arId);
  const ack = useBuyerAcknowledge();
  const dispute = useBuyerDispute();
  const [disputeOpen, setDisputeOpen] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");

  if (isLoading)
    return <div className="p-8 text-sm text-muted-foreground">Loading verification…</div>;
  if (!data?.ar) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">AR {arId} not found</h2>
          <Link to="/financer/pipeline" className="text-primary text-sm mt-2 inline-block">
            Back to pipeline
          </Link>
        </div>
      </div>
    );
  }

  const { ar, escrow, transactions, merchant, events, settlement, kyc } = data;
  const stage = normalizeStage(ar.current_stage as string);
  const stageIdx = AR_STAGES.indexOf(stage);
  const tone = STAGE_TONE[stage];
  const canAct = stage === "Notice Sent";

  async function onAck() {
    try {
      await ack.mutateAsync(ar.id);
      toast.success("Receivable acknowledged");
      router.invalidate();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  }
  async function onDispute() {
    try {
      await dispute.mutateAsync({ arId: ar.id, reason: disputeReason });
      toast.success("Dispute raised");
      setDisputeOpen(false);
      setDisputeReason("");
      router.invalidate();
    } catch (e: any) {
      toast.error(e?.message ?? "Failed");
    }
  }

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/financer/pipeline"
          className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" /> AR Pipeline
        </Link>
        <Link
          to="/financer/pipeline/$arId"
          params={{ arId: ar.ar_number }}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
        >
          Open in pipeline <ArrowRight className="size-4" />
        </Link>
      </div>

      <div className="rounded-3xl border bg-card shadow-elevated overflow-hidden mb-6">
        <div className="bg-brand-gradient text-white p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:28px_28px]" />
          <div className="relative flex flex-col lg:flex-row gap-6 lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">
                  Due Diligence View
                </span>
                <span className="rounded-full bg-white/15 ring-1 ring-white/20 px-2.5 py-0.5 text-xs">
                  {stage}
                </span>
              </div>
              <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">
                {ar.ar_number} · {merchant?.company_name ?? "Merchant"}
              </h1>
              <p className="mt-2 text-sm text-white/75 max-w-2xl">
                Read-only verification snapshot for invoice from <b>{ar.buyer_name}</b>. All
                lifecycle controls live in the AR pipeline.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-3 lg:w-[320px]">
              <HeroMetric label="Invoice value" value={fmt(Number(ar.invoice_amount))} />
              <HeroMetric label="Financing" value={fmt(Number(ar.financing_amount))} />
              <HeroMetric label="APR" value={`${ar.apr}%`} />
              <HeroMetric label="Due" value={ar.due_date} />
            </div>
          </div>
        </div>

        <div className="p-5 border-t bg-card-muted/30">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-2">
            Lifecycle progress
          </div>
          <div className="flex items-center gap-1 overflow-x-auto">
            {AR_STAGES.map((s, idx) => {
              const reached = idx <= stageIdx;
              const current = idx === stageIdx;
              return (
                <div key={s} className="flex items-center gap-1 shrink-0">
                  <div
                    className={cn(
                      "px-2.5 py-1 rounded-md text-[10px] font-medium whitespace-nowrap ring-1",
                      current
                        ? "bg-brand-gradient text-white ring-transparent"
                        : reached
                          ? "bg-success/15 text-success ring-success/30"
                          : "bg-muted/40 text-muted-foreground ring-border",
                    )}
                  >
                    {reached && !current && <CheckCircle2 className="size-2.5 inline mr-1" />}
                    {s}
                  </div>
                  {idx < AR_STAGES.length - 1 && (
                    <ArrowRight className="size-3 text-muted-foreground/50" />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <main className="space-y-6 min-w-0">
          <SectionCard title="Invoice Details">
            <Grid>
              <Row k="AR Number" v={ar.ar_number} mono />
              <Row k="Buyer" v={ar.buyer_name} />
              <Row k="Invoice value" v={fmt(Number(ar.invoice_amount))} />
              <Row k="Financing amount" v={fmt(Number(ar.financing_amount))} />
              <Row
                k="Advance rate"
                v={`${Math.round((Number(ar.financing_amount) / Number(ar.invoice_amount)) * 100)}%`}
              />
              <Row k="Due date" v={ar.due_date} />
              <Row k="Submitted" v={new Date(ar.created_at).toLocaleDateString()} />
              <Row k="Updated" v={new Date(ar.updated_at).toLocaleDateString()} />
            </Grid>
          </SectionCard>

          <SectionCard
            title="Risk Analysis"
            description="Underwriting score derived from buyer credit, merchant performance, and exposure."
          >
            <RiskBar label="Underwriting score" value={ar.risk_score} />
            <RiskBar label="Buyer credit proxy" value={Math.max(0, ar.risk_score - 4)} />
            <RiskBar
              label="Collateral coverage"
              value={Math.min(
                100,
                Math.round((Number(ar.financing_amount) / Number(ar.invoice_amount)) * 100),
              )}
            />
            <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <Row
                k="Risk band"
                v={ar.risk_score >= 80 ? "Low" : ar.risk_score >= 65 ? "Medium" : "High"}
              />
              <Row k="Insurance" v="Coface (90%)" />
              <Row k="Net at-risk" v={fmt(Math.round(Number(ar.financing_amount) * 0.1))} />
            </div>
          </SectionCard>

          <SectionCard
            title="Uploaded Documents"
            description="Source documents and verification engines."
          >
            <ul className="divide-y text-sm">
              {[
                {
                  name: "Invoice PDF",
                  source: "Merchant upload",
                  check: "Hash anchored",
                  status: "Verified",
                },
                {
                  name: "Bill of Lading",
                  source: "Carrier API (Maersk)",
                  check: "OCR matched",
                  status: "Verified",
                },
                {
                  name: "Purchase Order",
                  source: "Buyer EDI",
                  check: "Acknowledged",
                  status: "Verified",
                },
                { name: "KYB Pack", source: "Sumsub", check: "ACRA + UBO", status: "Cleared" },
                {
                  name: "Pledge agreement",
                  source: "DocuSign",
                  check: "Counter-signed",
                  status: "Sealed",
                },
              ].map((doc) => (
                <li key={doc.name} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <FileCheck className="size-4 text-primary shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">{doc.name}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {doc.source} · {doc.check}
                      </div>
                    </div>
                  </div>
                  <StatusBadge status={doc.status} />
                </li>
              ))}
            </ul>
          </SectionCard>

          {escrow && (
            <SectionCard title="Escrow Snapshot">
              <Grid>
                <Row k="Escrow" v={escrow.escrow_number} mono />
                <Row k="Status" v={escrow.escrow_status} />
                <Row k="Stablecoin" v={`${escrow.stablecoin} · ${escrow.network}`} />
                <Row k="Maturity" v={escrow.maturity_date ?? "—"} />
                <Row k="Buyer funded" v={fmt(Number(escrow.buyer_funded_amount))} />
                <Row k="Financed" v={fmt(Number(escrow.financed_amount))} />
              </Grid>
              <div className="mt-3 rounded-lg border bg-muted/30 p-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  Buyer payment address
                </div>
                <button
                  onClick={() => copy(escrow.wallet_address)}
                  className="font-mono text-xs hover:text-primary inline-flex items-center gap-2"
                >
                  {escrow.wallet_address}
                  <Copy className="size-3" />
                </button>
              </div>
            </SectionCard>
          )}

          <SectionCard
            title="Transaction History"
            description="On-chain activity for this receivable."
          >
            {transactions.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No transactions yet.</div>
            ) : (
              <ul className="divide-y text-sm">
                {transactions.map((tx) => (
                  <li key={tx.id} className="py-2.5 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{tx.tx_type}</div>
                      <div className="text-[11px] text-muted-foreground font-mono truncate">
                        {tx.tx_number} · {tx.tx_hash.slice(0, 16)}…
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold">{fmt(Number(tx.amount))}</div>
                      <div className="text-[10px] text-success">{tx.status}</div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </SectionCard>
        </main>

        <aside className="space-y-6 min-w-0">
          <SectionCard title="Counterparties">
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
                ar.buyer_wallet
                  ? `${ar.buyer_wallet.slice(0, 10)}…${ar.buyer_wallet.slice(-6)}`
                  : ""
              }
            />
            <Party
              icon={<Wallet className="size-4" />}
              role="Financier"
              name="TMX Treasury"
              sub="Fireblocks · 3-of-5"
              last
            />
          </SectionCard>

          <SectionCard title="Financing Terms">
            <ul className="space-y-1.5 text-sm">
              <Row k="Face value" v={fmt(Number(ar.invoice_amount))} />
              <Row k="Advance" v={fmt(Number(ar.financing_amount))} />
              <Row k="APR" v={`${ar.apr}%`} />
              <Row
                k="Tenor"
                v={`${Math.max(1, Math.round((new Date(ar.due_date).getTime() - new Date(ar.created_at).getTime()) / 86400000))}d`}
              />
            </ul>
          </SectionCard>

          <SectionCard title="Stage Audit Trail">
            {events.length === 0 ? (
              <div className="text-xs text-muted-foreground italic">No stage events yet.</div>
            ) : (
              <ol className="relative border-l border-border ml-2 space-y-3">
                {events.map((ev) => (
                  <li key={ev.id} className="ml-3 relative">
                    <span
                      className={`absolute -left-[14px] top-1 size-2.5 rounded-full ${tone.chip.includes("muted") ? "bg-muted-foreground" : "bg-primary"}`}
                    />
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(ev.created_at).toLocaleString()}
                    </div>
                    <div className="text-sm font-medium">
                      {ev.from_stage ? `${ev.from_stage} → ` : ""}
                      {ev.to_stage}
                    </div>
                    {ev.note && <div className="text-xs text-muted-foreground">{ev.note}</div>}
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          <SectionCard
            title="Buyer Confirmation"
            description={
              canAct
                ? "Confirm or dispute the receivable and repayment instruction."
                : `Status: ${stage}`
            }
          >
            {settlement?.buyer_payment_instruction && (
              <div className="rounded-lg border bg-muted/30 p-3 text-xs mb-3">
                <div className="font-semibold mb-1">Payment instruction</div>
                {settlement.buyer_payment_instruction}
              </div>
            )}
            {settlement?.settlement_wallet && (
              <div className="rounded-lg border bg-muted/30 p-3 mb-3">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                  Payment destination
                </div>
                <button
                  onClick={() => copy(settlement.settlement_wallet ?? "")}
                  className="font-mono text-[11px] hover:text-primary inline-flex items-center gap-2 break-all"
                >
                  {settlement.settlement_wallet}
                  <Copy className="size-3 shrink-0" />
                </button>
              </div>
            )}
            <div className="grid gap-2">
              <Button
                className="bg-success text-white hover:bg-success/90"
                disabled={!canAct || ack.isPending}
                onClick={onAck}
              >
                <Check className="size-4 mr-1.5" />{" "}
                {stage === "Buyer Acknowledged" ? "Acknowledged" : "Acknowledge"}
              </Button>
              <Button
                variant="outline"
                className="text-destructive border-destructive/30 hover:bg-destructive/10"
                disabled={!canAct}
                onClick={() => setDisputeOpen(true)}
              >
                <AlertTriangle className="size-4 mr-1.5" /> Raise Dispute
              </Button>
            </div>
          </SectionCard>

          {kyc && (
            <SectionCard
              title="Buyer KYC"
              description="Identity verified during buyer confirmation flow"
            >
              <div className="divide-y text-sm">
                <div className="flex items-center justify-between py-2 gap-3">
                  <span className="text-xs text-muted-foreground">KYC Status</span>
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
                </div>
                {[
                  ["Full Name", kyc.full_name],
                  ["Date of Birth", kyc.date_of_birth],
                  ["Nationality", kyc.nationality],
                  ["Document Type", kyc.document_type],
                  ["Document Number", kyc.document_number],
                  ...(kyc.verified_at
                    ? [["Verified At", new Date(kyc.verified_at).toLocaleString()]]
                    : []),
                ].map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between py-2 gap-3">
                    <span className="text-xs text-muted-foreground shrink-0">{label}</span>
                    <span className="text-xs font-medium text-right">{value}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}

          <SectionCard title="Internal Actions">
            <div className="grid gap-2">
              <Button asChild variant="outline">
                <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>
                  <ShieldCheck className="size-4 mr-1.5" /> Open in Pipeline
                </Link>
              </Button>
              {escrow && (
                <Button asChild variant="outline">
                  <Link to="/financer/escrow/$escrowId" params={{ escrowId: escrow.escrow_number }}>
                    <Banknote className="size-4 mr-1.5" /> View Escrow
                  </Link>
                </Button>
              )}
            </div>
          </SectionCard>
        </aside>
      </div>

      <Dialog open={disputeOpen} onOpenChange={setDisputeOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Raise a dispute</DialogTitle>
          </DialogHeader>
          <Textarea
            rows={4}
            value={disputeReason}
            onChange={(e) => setDisputeReason(e.target.value)}
            placeholder="Describe the issue with this receivable or payment instruction…"
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setDisputeOpen(false)}>
              Cancel
            </Button>
            <Button
              className="bg-destructive text-destructive-foreground"
              onClick={onDispute}
              disabled={dispute.isPending}
            >
              Submit dispute
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white/10 ring-1 ring-white/15 backdrop-blur-sm px-3 py-2.5">
      <div className="text-[10px] uppercase tracking-wider text-white/65">{label}</div>
      <div className="text-base font-bold mt-0.5">{value}</div>
    </div>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-sm">{children}</div>;
}

function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-2 border-b border-border/60 last:border-0 py-1.5">
      <span className="text-[11px] text-muted-foreground">{k}</span>
      <span className={`text-xs ${mono ? "font-mono" : ""}`}>{v}</span>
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
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Party({
  icon,
  role,
  name,
  sub,
  last,
}: {
  icon: React.ReactNode;
  role: string;
  name: string;
  sub: string;
  last?: boolean;
}) {
  return (
    <div className={`flex items-start gap-3 py-2 ${last ? "" : "border-b border-border/60"}`}>
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">
        {icon}
      </span>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate">{name}</div>
        {sub && <div className="text-xs text-muted-foreground truncate">{sub}</div>}
      </div>
    </div>
  );
}

// Suppress unused imports lint by referencing
void Clock;
