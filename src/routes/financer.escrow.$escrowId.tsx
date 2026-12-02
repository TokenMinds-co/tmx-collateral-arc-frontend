import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { ArrowLeft, Lock, ShieldCheck, Clock, Banknote, Building2, Users, ExternalLink, Wallet, ArrowRight, Copy, Check } from "lucide-react";
import { useEscrow } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/escrow/$escrowId")({
  component: EscrowDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load escrow</h2>
          <p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : String(error)}</p>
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

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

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
          <Link to="/financer/escrow" className="text-primary text-sm mt-2 inline-block">Back to escrow</Link>
        </div>
      </div>
    );
  }

  const e: any = data;
  const ar = e.accounts_receivable;
  const merchant = e.merchant;
  const transactions = e.transactions ?? [];
  const principal = Number(ar?.financing_amount ?? 0);
  const buyerFunded = Number(e.buyer_funded_amount ?? 0);

  function copyAddr() { navigator.clipboard?.writeText(e.wallet_address); setCopied(true); setTimeout(() => setCopied(false), 1500); }

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto">
      <Link to="/financer/escrow" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5">
        <ArrowLeft className="size-4" /> Back to escrow
      </Link>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">Escrow Contract</div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{e.escrow_number}</h1>
          <p className="mt-2 text-sm max-w-xl text-muted-foreground">
            Smart-contract escrow for {ar?.ar_number ?? "—"} · {merchant?.company_name ?? "Merchant"}.
          </p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <StatusBadge status={e.escrow_status} />
          {ar?.ar_number && (
            <Button asChild size="sm" className="bg-brand-gradient text-primary-foreground">
              <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>
                Manage in pipeline <ArrowRight className="size-3.5 ml-1" />
              </Link>
            </Button>
          )}
        </div>
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-4 mb-6">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-1">Escrow wallet · share with buyer</div>
        <button onClick={copyAddr} className="w-full flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2 hover:bg-muted/60">
          <span className="font-mono text-xs truncate">{e.wallet_address}</span>
          {copied ? <Check className="size-3.5 text-success shrink-0" /> : <Copy className="size-3.5 text-muted-foreground shrink-0" />}
        </button>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-4 mb-6">
        <Kpi icon={<Banknote className="size-4" />} label="Buyer Funded" value={fmt(buyerFunded)} hint={`${e.stablecoin} · ${e.network}`} />
        <Kpi icon={<Wallet className="size-4" />} label="Financed Out" value={fmt(Number(e.financed_amount ?? 0))} hint="to merchant" />
        <Kpi icon={<Clock className="size-4" />} label="Maturity" value={e.maturity_date ?? "—"} hint={`Created ${new Date(e.created_at).toLocaleDateString()}`} />
        <Kpi icon={<ShieldCheck className="size-4" />} label="Network" value={e.network} hint={e.stablecoin} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Transactions" description="On-chain activity recorded against this escrow.">
            {transactions.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No transactions yet.</div>
            ) : (
              <div className="space-y-2">
                {transactions.map((tx: any) => (
                  <Link key={tx.id} to="/financer/transactions/$txId" params={{ txId: tx.tx_number }}
                    className="rounded-lg border bg-card p-3 flex items-center justify-between gap-3 text-sm hover:border-primary/40">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{tx.tx_type}</div>
                      <div className="font-mono text-[11px] text-muted-foreground truncate">
                        {tx.tx_hash.slice(0, 18)}…{tx.tx_hash.slice(-6)} · Block {tx.block_number ?? "—"}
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

          <SectionCard title="Lifecycle">
            <ol className="text-sm space-y-2">
              <Stage label="Created" t={new Date(e.created_at).toLocaleString()} done />
              <Stage label="Shared with buyer" t={e.shared_with_buyer_at ? new Date(e.shared_with_buyer_at).toLocaleString() : "—"} done={!!e.shared_with_buyer_at} />
              <Stage label="Buyer funded" t={e.buyer_funded_at ? new Date(e.buyer_funded_at).toLocaleString() : "—"} done={!!e.buyer_funded_at} />
              <Stage label="Released" t={e.released_at ? new Date(e.released_at).toLocaleString() : "—"} done={!!e.released_at} />
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Counterparties">
            <div className="space-y-3 text-sm">
              <Party icon={<Building2 className="size-4" />} role="Merchant" name={merchant?.company_name ?? "—"} sub={merchant?.email ?? ""} />
              <Party icon={<Users className="size-4" />} role="Buyer" name={ar?.buyer_name ?? "—"} sub="Funds escrow wallet directly" />
              <Party icon={<Wallet className="size-4" />} role="Financier" name="TMX Capital" sub="Sends financing on buyer payment" />
            </div>
          </SectionCard>

          <SectionCard title="Receivable">
            <div className="text-sm space-y-1.5">
              <Row k="AR" v={ar?.ar_number ?? "—"} mono />
              <Row k="Invoice value" v={fmt(Number(ar?.invoice_amount ?? 0))} />
              <Row k="Financing" v={fmt(Number(ar?.financing_amount ?? 0))} bold />
              <Row k="APR" v={`${ar?.apr ?? "—"}%`} />
              <Row k="Due" v={ar?.due_date ?? "—"} />
            </div>
            {ar?.ar_number && (
              <Button asChild size="sm" variant="outline" className="w-full mt-3">
                <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>
                  Open AR <ExternalLink className="size-3 ml-1" />
                </Link>
              </Button>
            )}
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        <span className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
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
      <span className={`${mono ? "font-mono " : ""}${bold ? "font-semibold " : ""}text-xs`}>{v}</span>
    </div>
  );
}
function Stage({ label, t, done }: { label: string; t: string; done?: boolean }) {
  return (
    <li className="flex items-center gap-3">
      <span className={`size-2.5 rounded-full ${done ? "bg-success" : "bg-muted-foreground/30"}`} />
      <span className={done ? "text-foreground" : "text-muted-foreground"}>{label}</span>
      <span className="ml-auto text-[11px] text-muted-foreground">{t}</span>
    </li>
  );
}
function Party({ icon, role, name, sub }: { icon: React.ReactNode; role: string; name: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/60 last:border-0">
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate">{name}</div>
        <div className="text-xs text-muted-foreground truncate">{sub}</div>
      </div>
    </div>
  );
}
