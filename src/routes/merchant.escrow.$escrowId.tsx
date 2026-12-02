import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import {
  ArrowLeft,
  Banknote,
  Clock,
  ShieldCheck,
  Wallet,
  ExternalLink,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useEscrow } from "@/lib/ar-queries";
import { merchantStageLabel, type ARStage } from "@/lib/lifecycle";

export const Route = createFileRoute("/merchant/escrow/$escrowId")({
  component: EscrowDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load escrow</h2>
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
    const { escrowId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Escrow {escrowId} not found</h2>
          <Link to="/merchant/escrow" className="text-primary text-sm mt-2 inline-block">
            Back to escrow
          </Link>
        </div>
      </div>
    );
  },
});

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}

function EscrowDetail() {
  const { escrowId } = Route.useParams();
  const { data, isLoading } = useEscrow(escrowId);
  const [copied, setCopied] = useState(false);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data) {
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Escrow {escrowId} not found</h2>
          <Link to="/merchant/escrow" className="text-primary text-sm mt-2 inline-block">
            Back to escrow
          </Link>
        </div>
      </div>
    );
  }

  const e: any = data;
  const ar = e.accounts_receivable;
  const transactions = e.transactions ?? [];
  const buyerFunded = Number(e.buyer_funded_amount ?? 0);
  const merchantStage = ar?.current_stage ? merchantStageLabel(ar.current_stage as ARStage) : "—";

  function copyAddr() {
    navigator.clipboard?.writeText(e.wallet_address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  const steps = [
    { label: "Escrow Created", done: !!e.created_at, t: e.created_at },
    { label: "Shared With Buyer", done: !!e.shared_with_buyer_at, t: e.shared_with_buyer_at },
    { label: "Buyer Funded", done: !!e.buyer_funded_at, t: e.buyer_funded_at },
    {
      label: "Financing Sent",
      done: ["Financed", "Released", "Closed"].includes(e.escrow_status),
      t: null,
    },
    {
      label: "Awaiting Shipment Completion",
      done:
        ["Released", "Closed"].includes(e.escrow_status) ||
        ar?.current_stage === "Awaiting Shipment Completion",
      t: null,
    },
    { label: "Released", done: !!e.released_at, t: e.released_at },
    {
      label: "Closed",
      done: e.escrow_status === "Closed" || ar?.current_stage === "Closed",
      t: null,
    },
  ];

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Link
        to="/merchant/escrow"
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5"
      >
        <ArrowLeft className="size-4" /> Back to escrow accounts
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div className="min-w-0">
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">
            Escrow Lifecycle
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight truncate">
            {e.escrow_number}
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            For {ar?.ar_number ?? "—"} · buyer {ar?.buyer_name ?? "—"}
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <StatusBadge status={e.escrow_status} />
        </div>
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-4 mb-6">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">
          Escrow wallet · share with buyer
        </div>
        <button
          onClick={copyAddr}
          className="w-full flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 hover:bg-muted/60"
        >
          <span className="font-mono text-xs truncate">{e.wallet_address}</span>
          {copied ? (
            <Check className="size-3.5 text-success shrink-0" />
          ) : (
            <Copy className="size-3.5 text-muted-foreground shrink-0" />
          )}
        </button>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-4 mb-6">
        <Kpi
          icon={<Banknote className="size-4" />}
          label="Buyer Funded"
          value={fmt(buyerFunded)}
          hint={`${e.stablecoin} · ${e.network}`}
        />
        <Kpi
          icon={<Wallet className="size-4" />}
          label="Financed Out"
          value={fmt(Number(e.financed_amount ?? 0))}
          hint="to merchant"
        />
        <Kpi
          icon={<Clock className="size-4" />}
          label="Maturity"
          value={e.maturity_date ?? "—"}
          hint={`Created ${new Date(e.created_at).toLocaleDateString()}`}
        />
        <Kpi
          icon={<ShieldCheck className="size-4" />}
          label="Stage"
          value={merchantStage}
          hint={e.escrow_status}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard
            title="Escrow Lifecycle"
            description="Synced with the financier in real time."
          >
            <ol className="space-y-2 text-sm">
              {steps.map((s, i) => (
                <li key={i} className="flex items-center gap-3">
                  <span
                    className={`size-2.5 rounded-full ${s.done ? "bg-success" : "bg-muted-foreground/30"}`}
                  />
                  <span className={s.done ? "text-foreground" : "text-muted-foreground"}>
                    {s.label}
                  </span>
                  {s.t && (
                    <span className="ml-auto text-[11px] text-muted-foreground">
                      {new Date(s.t).toLocaleString()}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard
            title="Linked Transactions"
            description="Buyer funding, financing transfer and settlement payouts."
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
                        {tx.tx_hash.slice(0, 18)}…{tx.tx_hash.slice(-6)} · Block{" "}
                        {tx.block_number ?? "—"}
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
        </div>

        <div className="space-y-6">
          <SectionCard title="Receivable">
            <div className="text-sm space-y-1.5">
              <Row k="AR" v={ar?.ar_number ?? "—"} mono />
              <Row k="Buyer" v={ar?.buyer_name ?? "—"} />
              <Row k="Invoice value" v={fmt(Number(ar?.invoice_amount ?? 0))} />
              <Row k="Financing" v={fmt(Number(ar?.financing_amount ?? 0))} bold />
              <Row k="APR" v={`${ar?.apr ?? "—"}%`} />
              <Row k="Due" v={ar?.due_date ?? "—"} />
              <Row k="Stage" v={merchantStage} />
            </div>
            {ar?.ar_number && (
              <div className="space-y-2 mt-3">
                <Button asChild size="sm" variant="outline" className="w-full">
                  <Link to="/merchant/receivables/$arId" params={{ arId: ar.ar_number }}>
                    View Receivable <ExternalLink className="size-3 ml-1" />
                  </Link>
                </Button>
                <Button asChild size="sm" variant="outline" className="w-full">
                  <Link to="/merchant/transactions">
                    View All Transactions <ArrowRight className="size-3 ml-1" />
                  </Link>
                </Button>
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Kpi({
  icon,
  label,
  value,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
}) {
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
          {label}
        </div>
        <span className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">
          {icon}
        </span>
      </div>
      <div className="mt-3 text-lg sm:text-xl font-bold tracking-tight truncate">{value}</div>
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
