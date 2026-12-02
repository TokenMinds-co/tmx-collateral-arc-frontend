import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, SectionCard, KpiCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft,
  FileText,
  Lock,
  CalendarClock,
  TrendingUp,
  Layers,
  Banknote,
  ShieldCheck,
  ExternalLink,
} from "lucide-react";
import { usePosition } from "@/lib/ar-queries";
import { positionStageFor, merchantStageLabel, type ARStage } from "@/lib/lifecycle";

export const Route = createFileRoute("/merchant/positions/$positionId")({
  component: PositionDetail,
});

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}

function PositionDetail() {
  const { positionId } = Route.useParams();
  const navigate = useNavigate();
  const { data: pos, isLoading } = usePosition(positionId);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;

  if (!pos) {
    return (
      <div className="p-10 max-w-3xl mx-auto">
        <PageHeader
          eyebrow="Position"
          title="Position not found"
          subtitle={`No position with id ${positionId}`}
        />
        <Button asChild variant="outline">
          <Link to="/merchant/positions">
            <ArrowLeft className="size-4 mr-1" /> Back to Positions
          </Link>
        </Button>
      </div>
    );
  }

  const ar = (pos as any).accounts_receivable;
  const escrow = (pos as any).escrow;
  const txs = (pos as any).transactions ?? [];
  const events = (pos as any).events ?? [];
  const stage = (ar?.current_stage ?? "Submitted") as ARStage;
  const lifecycle = positionStageFor(stage);
  const principal = Number(pos.principal_amount ?? 0);
  const outstanding = ["Settled", "Closed"].includes(pos.financing_status) ? 0 : principal;
  const apr = `${Number(pos.apr ?? 0)}%`;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <button
        onClick={() => navigate({ to: "/merchant/positions" })}
        className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3"
      >
        <ArrowLeft className="size-3" /> Back to Positions
      </button>

      <PageHeader
        eyebrow={`Position · ${pos.position_number}`}
        title={`Financing against ${ar?.ar_number ?? "—"}`}
        subtitle={`Backed by ${ar?.buyer_name ?? "buyer"} · ${merchantStageLabel(stage)}`}
        actions={
          <>
            <StatusBadge status={lifecycle} />
            {ar?.ar_number && (
              <Button asChild variant="outline">
                <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>
                  View lifecycle <ExternalLink className="size-3.5 ml-1" />
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
        <KpiCard
          label="Financed"
          value={fmt(principal)}
          hint="Disbursed"
          icon={<Layers className="size-4" />}
        />
        <KpiCard
          label="Outstanding"
          value={fmt(outstanding)}
          hint={pos.financing_status}
          icon={<TrendingUp className="size-4" />}
        />
        <KpiCard label="APR" value={apr} hint="Annualised" icon={<Banknote className="size-4" />} />
        <KpiCard
          label="Maturity"
          value={ar?.due_date ?? "—"}
          hint="Auto-debit from escrow"
          icon={<CalendarClock className="size-4" />}
        />
      </div>

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-4 sm:space-y-6">
          <SectionCard title="Position Terms">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <Term label="Position ID" value={pos.position_number} mono />
              <Term label="Status" value={<StatusBadge status={pos.financing_status} />} />
              <Term label="Lifecycle Stage" value={<StatusBadge status={lifecycle} />} />
              <Term label="AR Stage (Merchant)" value={merchantStageLabel(stage)} />
              <Term label="Financed Amount" value={fmt(principal)} />
              <Term label="APR" value={apr} />
              <Term
                label="Sent At"
                value={pos.sent_at ? new Date(pos.sent_at).toLocaleDateString() : "—"}
              />
              <Term
                label="Closed At"
                value={pos.closed_at ? new Date(pos.closed_at).toLocaleDateString() : "—"}
              />
            </dl>
          </SectionCard>

          <SectionCard title="Linked Collateral" description="Receivable backing this position.">
            <div className="rounded-xl border bg-card-muted/40 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                    Receivable
                  </div>
                  <div className="font-semibold mt-0.5 flex items-center gap-2">
                    <FileText className="size-4 text-primary" /> {ar?.ar_number ?? "—"}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">{ar?.buyer_name}</div>
                </div>
                {ar?.ar_number && (
                  <Button asChild variant="outline" size="sm">
                    <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>
                      Open AR
                    </Link>
                  </Button>
                )}
              </div>
              {ar && (
                <dl className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-border/60">
                  <Term small label="Invoice Amount" value={fmt(Number(ar.invoice_amount))} />
                  <Term small label="Financing Amount" value={fmt(Number(ar.financing_amount))} />
                  <Term small label="Buyer Due" value={ar.due_date} />
                  <Term small label="Stage" value={merchantStageLabel(stage)} />
                </dl>
              )}
            </div>
          </SectionCard>

          <SectionCard
            title="Lifecycle Activity"
            description="Audit trail from the shared lifecycle engine."
          >
            {events.length === 0 ? (
              <div className="text-xs text-muted-foreground">No lifecycle events recorded.</div>
            ) : (
              <ol className="space-y-3">
                {events.map((e: any) => (
                  <li key={e.id} className="flex items-start gap-3">
                    <div className="mt-0.5 size-5 rounded-full grid place-items-center text-[10px] font-bold bg-success text-success-foreground">
                      ✓
                    </div>
                    <div className="flex-1 flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm">
                        {e.to_stage}{" "}
                        <span className="text-xs text-muted-foreground">· {e.actor_role}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(e.created_at).toLocaleString()}
                      </div>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>

          {txs.length > 0 && (
            <SectionCard title="On-Chain Transactions">
              <ul className="space-y-2 text-sm">
                {txs.map((t: any) => (
                  <li
                    key={t.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-card-muted/30 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <div className="font-medium text-xs">{t.tx_type}</div>
                      <div className="font-mono text-[10px] text-muted-foreground">
                        {t.tx_number}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-sm">{fmt(Number(t.amount))}</span>
                      <Link
                        to="/financer/transactions/$txId"
                        params={{ txId: t.tx_number }}
                        target="_blank"
                        className="text-xs text-primary inline-flex items-center gap-1"
                      >
                        Open <ExternalLink className="size-3" />
                      </Link>
                    </div>
                  </li>
                ))}
              </ul>
            </SectionCard>
          )}
        </div>

        <div className="space-y-4 sm:space-y-6">
          {/* Escrow is not used in the pool flow, so this card only shows for an old escrow invoice. */}
          {escrow && (
          <SectionCard title="Linked Escrow">
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 font-semibold">
                  <Lock className="size-4 text-primary" /> {escrow.escrow_number}
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {escrow.stablecoin} · {escrow.network}
                </div>
                <div className="text-[10px] font-mono text-muted-foreground break-all">
                  {escrow.wallet_address}
                </div>
                <div className="pt-1">
                  <StatusBadge status={escrow.escrow_status} />
                </div>
                <Button asChild variant="outline" size="sm" className="w-full mt-2">
                  <Link to="/merchant/escrow">View Escrow</Link>
                </Button>
              </div>
          </SectionCard>
          )}

          <SectionCard title="Compliance">
            <ul className="text-xs space-y-2">
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-3.5 text-success" /> KYB verified
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-3.5 text-success" /> Buyer credit confirmed
              </li>
              <li className="flex items-center gap-2">
                <ShieldCheck className="size-3.5 text-success" /> Pledge on file
              </li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Term({
  label,
  value,
  mono,
  small,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
  small?: boolean;
}) {
  return (
    <div>
      <dt
        className={`uppercase tracking-wider text-muted-foreground ${small ? "text-[10px]" : "text-[11px]"}`}
      >
        {label}
      </dt>
      <dd
        className={`mt-0.5 ${mono ? "font-mono" : ""} ${small ? "text-xs" : "text-sm"} font-medium text-foreground`}
      >
        {value}
      </dd>
    </div>
  );
}
