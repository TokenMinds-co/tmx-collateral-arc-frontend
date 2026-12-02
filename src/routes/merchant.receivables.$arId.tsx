import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { ArrowLeft, FileText, ExternalLink, Wallet } from "lucide-react";
import { useAR } from "@/lib/ar-queries";
import { AR_STAGES, merchantStageLabel, type ARStage } from "@/lib/lifecycle";
import { BuyerProfileInline } from "@/components/buyer-profile-inline";

export const Route = createFileRoute("/merchant/receivables/$arId")({
  component: ARDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load receivable</h2>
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
          <h2 className="text-xl font-semibold">Receivable {arId} not found</h2>
          <Link to="/merchant/receivables" className="text-primary text-sm mt-2 inline-block">
            Back to receivables
          </Link>
        </div>
      </div>
    );
  },
});

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}
/** Dollars with cents, for fee amounts. */
function fmtCents(n: number) {
  return Number(n || 0).toLocaleString("en-US", { style: "currency", currency: "USD" });
}

function ARDetail() {
  const { arId } = Route.useParams();
  const { data, isLoading } = useAR(arId);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data) {
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Receivable {arId} not found</h2>
          <Link to="/merchant/receivables" className="text-primary text-sm mt-2 inline-block">
            Back to receivables
          </Link>
        </div>
      </div>
    );
  }

  const { ar, escrow, transactions, events, kyc } = data as any;
  const stage = ar.current_stage as ARStage;
  const currentIdx = AR_STAGES.indexOf(stage);

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Link
        to="/merchant/receivables"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5"
      >
        <ArrowLeft className="size-4" /> Back to receivables
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">
            Receivable
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{ar.ar_number}</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            {ar.buyer_name} · due {new Date(ar.due_date).toLocaleDateString()}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <StatusBadge status={merchantStageLabel(stage)} />
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-4 mb-6">
        <Kpi label="Invoice" value={fmt(Number(ar.invoice_amount))} hint="face value" />
        <Kpi label="Financing" value={fmt(Number(ar.financing_amount))} hint={`${ar.apr}% APR`} />
        <Kpi label="Risk score" value={String(ar.risk_score)} hint="lower is better" />
        <Kpi
          label="Submitted"
          value={new Date(ar.created_at).toLocaleDateString()}
          hint="lifecycle start"
        />
      </div>

      <div className="mb-6">
        <BuyerProfileInline
          buyerName={ar.buyer_name}
          buyerContact={ar.buyer_contact}
          buyerJurisdiction={ar.buyer_jurisdiction}
          buyerRegNo={ar.buyer_reg_no}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard
            title="Lifecycle Tracker"
            description="Live state from the shared financing engine."
          >
            <ol className="space-y-2 text-sm">
              {AR_STAGES.map((s, i) => {
                const done = i < currentIdx;
                const active = i === currentIdx;
                return (
                  <li key={s} className="flex items-center gap-3">
                    <span
                      className={`size-2.5 rounded-full ${done ? "bg-success" : active ? "bg-primary" : "bg-muted-foreground/30"}`}
                    />
                    <span
                      className={
                        done || active ? "text-foreground font-medium" : "text-muted-foreground"
                      }
                    >
                      {merchantStageLabel(s)}
                    </span>
                    {active && (
                      <span className="ml-auto text-[10px] uppercase tracking-wider text-primary font-semibold">
                        Now
                      </span>
                    )}
                  </li>
                );
              })}
            </ol>
          </SectionCard>

          <SectionCard
            title="Transaction Feed"
            description="All on-chain activity for this receivable."
          >
            {transactions.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No transactions yet.</div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx: any) => (
                  <Link
                    key={tx.id}
                    to="/merchant/transactions/$txId"
                    params={{ txId: tx.tx_number }}
                    className="rounded-lg border bg-card p-3 flex items-center justify-between gap-3 text-sm hover:border-primary/40"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{tx.tx_type}</div>
                      <div className="font-mono text-[11px] text-muted-foreground truncate">
                        {tx.tx_number} · {tx.tx_hash.slice(0, 14)}…{tx.tx_hash.slice(-6)}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold">${Number(tx.amount).toLocaleString()}</div>
                      <div className="text-[10px] text-success">{tx.status}</div>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </SectionCard>

          {(ar.cargo_commodity ||
            ar.cargo_bl_number ||
            ar.cargo_trade_ref ||
            ar.cargo_shipment_id) && (
            <SectionCard
              title="Cargo Details"
              description="The cargo trade this receivable comes from."
            >
              <div className="grid sm:grid-cols-2 gap-x-6">
                <Row k="Trade reference" v={ar.cargo_trade_ref ?? "—"} />
                <Row k="Bill of lading" v={ar.cargo_bl_number ?? "—"} mono />
                <Row k="Commodity" v={ar.cargo_commodity ?? "—"} />
                <Row k="Carrier" v={ar.cargo_carrier ?? "—"} />
                <Row k="Shipment ID" v={ar.cargo_shipment_id ?? "—"} mono />
                <Row k="Origin" v={ar.cargo_origin ?? "—"} />
                <Row k="Destination" v={ar.cargo_destination ?? "—"} />
                <Row
                  k="Delivery date"
                  v={ar.cargo_delivery_date ? String(ar.cargo_delivery_date).slice(0, 10) : "—"}
                />
              </div>
            </SectionCard>
          )}

          <SectionCard title="Lifecycle Audit Trail">
            {!events || events.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No events yet.</div>
            ) : (
              <ol className="space-y-2 text-xs">
                {events.map((ev: any) => (
                  <li
                    key={ev.id}
                    className="flex gap-3 border-b border-border/60 pb-2 last:border-0"
                  >
                    <span className="text-muted-foreground shrink-0 w-32">
                      {new Date(ev.created_at).toLocaleString()}
                    </span>
                    <div className="min-w-0">
                      <div className="font-medium">
                        {ev.from_stage ?? "Start"} → {ev.to_stage}
                      </div>
                      {ev.note && <div className="text-muted-foreground">{ev.note}</div>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </SectionCard>
        </div>

        <div className="space-y-6">
          {/* Escrow is not used in the pool flow: this card only shows for an old escrow invoice. */}
          {escrow && (
          <SectionCard title="Escrow Summary">
              <div className="space-y-2 text-sm">
                <Row k="Escrow" v={escrow.escrow_number} mono />
                <Row k="Status" v={escrow.escrow_status} />
                <Row k="Buyer funded" v={fmt(Number(escrow.buyer_funded_amount))} />
                <Row k="Released" v={fmt(Number(escrow.financed_amount))} />
                <div className="rounded-lg bg-muted/40 px-3 py-2 mt-2">
                  <div className="text-[10px] uppercase text-muted-foreground font-semibold mb-1">
                    Wallet
                  </div>
                  <div className="font-mono text-[11px] truncate">{escrow.wallet_address}</div>
                </div>
                <Button asChild size="sm" variant="outline" className="w-full mt-2">
                  <Link to="/merchant/escrow/$escrowId" params={{ escrowId: escrow.escrow_number }}>
                    View Escrow <ExternalLink className="size-3 ml-1" />
                  </Link>
                </Button>
              </div>
          </SectionCard>
          )}

          <SectionCard title="Financing Summary">
            <div className="space-y-2 text-sm">
              <Row k="Amount" v={fmt(Number(ar.financing_amount))} bold />
              {typeof ar.investor_yield === "number" ? (
                <>
                  <Row k="Pool rate" v={`${ar.apr}% per year · ${ar.fee_term_days ?? "—"} days`} />
                  <Row k="Investor yield" v={fmtCents(ar.investor_yield)} />
                  <Row k="Platform fee" v={fmtCents(Number(ar.platform_fee ?? 0))} />
                  <Row
                    k="You receive when buyer pays"
                    v={fmtCents(
                      Number(ar.invoice_amount) -
                        Number(ar.financing_amount) -
                        ar.investor_yield -
                        Number(ar.platform_fee ?? 0),
                    )}
                    bold
                  />
                </>
              ) : (
                <Row k="APR" v={`${ar.apr}%`} />
              )}
              <Row k="Funding status" v={merchantStageLabel(stage)} />
              <Row k="Settlement ETA" v={new Date(ar.due_date).toLocaleDateString()} />
            </div>
            <Button asChild size="sm" variant="outline" className="w-full mt-3">
              <Link to="/merchant/wallet">
                <Wallet className="size-3 mr-1" /> Open Wallet
              </Link>
            </Button>
          </SectionCard>

          <SectionCard title="Documents">
            <ul className="text-sm space-y-1.5">
              <Doc label="Invoice PDF" />
              <Doc label="Bill of Lading" />
              <Doc label="Packing List" />
              <Doc label="KYC / AML Report" />
            </ul>
          </SectionCard>

          {kyc && (
            <SectionCard title="Buyer KYC" description="Identity verification completed by buyer">
              <div className="divide-y text-sm">
                <div className="flex items-center justify-between py-2 gap-3">
                  <span className="text-xs text-muted-foreground">KYC Status</span>
                  <span
                    className={[
                      "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium",
                      kyc.kyc_status === "Passed"
                        ? "bg-green-100 text-green-700"
                        : kyc.kyc_status === "Failed"
                          ? "bg-red-100 text-red-700"
                          : "bg-yellow-100 text-yellow-700",
                    ].join(" ")}
                  >
                    {kyc.kyc_status === "Passed" ? "✅" : kyc.kyc_status === "Failed" ? "❌" : "⏳"}{" "}
                    {kyc.kyc_status}
                  </span>
                </div>
                {(
                  [
                    ["Full Name", kyc.full_name],
                    ["Date of Birth", kyc.date_of_birth],
                    ["Nationality", kyc.nationality],
                    ["Document Type", kyc.document_type],
                    ["Document Number", kyc.document_number],
                    ...(kyc.verified_at
                      ? [["Verified At", new Date(kyc.verified_at).toLocaleString()]]
                      : []),
                  ] as [string, string][]
                ).map(([label, value]) => (
                  <div key={label} className="flex items-center justify-between py-2 gap-3">
                    <span className="text-xs text-muted-foreground shrink-0">{label}</span>
                    <span className="text-xs font-medium text-right">{value}</span>
                  </div>
                ))}
              </div>
            </SectionCard>
          )}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, hint }: { label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-soft">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
        {label}
      </div>
      <div className="mt-2 text-lg sm:text-xl font-bold tracking-tight truncate">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5 truncate">{hint}</div>
    </div>
  );
}
function Row({ k, v, mono, bold }: { k: string; v: string; mono?: boolean; bold?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-muted-foreground text-xs">{k}</span>
      <span className={`${mono ? "font-mono " : ""}${bold ? "font-semibold " : ""}text-xs`}>
        {v}
      </span>
    </div>
  );
}
function Doc({ label }: { label: string }) {
  return (
    <li className="flex items-center justify-between gap-2 py-1.5 border-b border-border/60 last:border-0">
      <span className="inline-flex items-center gap-2 text-xs">
        <FileText className="size-3.5 text-muted-foreground" /> {label}
      </span>
      <span className="text-[10px] uppercase font-semibold text-success">Verified</span>
    </li>
  );
}
