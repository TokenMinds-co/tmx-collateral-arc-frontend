import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import {
  ArrowLeft, Copy, ExternalLink, ArrowDownLeft, ArrowUpRight, ShieldCheck,
  CheckCircle2, AlertTriangle, Clock, Banknote, Activity, Building2,
} from "lucide-react";
import { toast } from "sonner";
import { useTransaction } from "@/lib/ar-queries";
import type { ARStage } from "@/lib/lifecycle";

export const Route = createFileRoute("/financer/transactions/$txId")({
  component: TxDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load transaction</h2>
          <p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : String(error)}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { txId } = Route.useParams();
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Transaction {txId} not found</h2>
          <Link to="/financer/transactions" className="text-primary text-sm mt-2 inline-block">Back to transactions</Link>
        </div>
      </div>
    );
  },
});

function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }
function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function TxDetail() {
  const { txId } = Route.useParams();
  const { data: tx, isLoading } = useTransaction(txId);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!tx) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Transaction {txId} not found</h2>
          <Link to="/financer/transactions" className="text-primary text-sm mt-2 inline-block">Back to transactions</Link>
        </div>
      </div>
    );
  }

  const outflow = tx.tx_type === "Financing Sent to Merchant" || tx.tx_type === "Wallet Withdrawal" || tx.tx_type === "Wallet Transfer";
  const statusIcon = tx.status === "Confirmed" ? <CheckCircle2 className="size-4" /> : tx.status === "Pending" ? <Clock className="size-4" /> : <AlertTriangle className="size-4" />;
  const amount = Number(tx.amount);
  const ts = new Date(tx.created_at).toLocaleString();

  // Synthetic on-chain extras
  const gasFee = tx.network === "Ethereum" ? "$2.40" : tx.network === "Base" ? "$0.001" : "$0.01";
  const confirmations = tx.status === "Confirmed" ? Math.floor(120 + Math.random() * 800) : 0;

  const ar = (tx as any).ar;
  const escrow = (tx as any).escrow;
  const position = (tx as any).position;
  const merchant = (tx as any).merchant;
  const stage = ar?.current_stage as ARStage | undefined;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1300px] mx-auto">
      <div className="mb-6">
        <Link to="/financer/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Transactions
        </Link>
      </div>

      <div className="rounded-2xl border bg-card shadow-soft p-5 sm:p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div className={`size-11 rounded-xl grid place-items-center shrink-0 ${outflow ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success"}`}>
              {outflow ? <ArrowUpRight className="size-5" /> : <ArrowDownLeft className="size-5" />}
            </div>
            <div className="min-w-0">
              <div className="font-mono text-xs text-muted-foreground">{tx.tx_number}</div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">{tx.tx_type}</h1>
              <div className="text-sm text-muted-foreground mt-0.5">{ts}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={tx.status} />
            <div className={`text-2xl font-bold ${outflow ? "text-foreground" : "text-success"}`}>
              {outflow ? "-" : "+"}{fmt(amount)}
            </div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="On-Chain Details">
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Fact label="Network" value={tx.network ?? "—"} />
              <Fact label="Block" value={tx.block_number ? `#${Number(tx.block_number).toLocaleString()}` : "—"} />
              <Fact label="Status" value={tx.status} />
              <Fact label="Gas fee" value={gasFee} />
              <Fact label="Confirmations" value={confirmations ? confirmations.toLocaleString() : "—"} />
              <Fact label="Token" value="USDC" />
            </dl>
            <div className="mt-4 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Transaction hash</div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2">
                <span className="font-mono text-xs truncate">{tx.tx_hash}</span>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => copy(tx.tx_hash)}><Copy className="size-3.5" /></Button>
                  <Button size="sm" variant="ghost" className="h-7"><ExternalLink className="size-3.5" /></Button>
                </div>
              </div>
            </div>
            <div className="mt-3 grid sm:grid-cols-2 gap-3">
              <AddrRow label="From" addr={tx.from_address ?? "—"} />
              <AddrRow label="To" addr={tx.to_address ?? "—"} />
            </div>
          </SectionCard>

          {(ar || escrow || position) && (
            <SectionCard title="Linked Lifecycle" description="This transaction is anchored to the following operational records.">
              <div className="grid gap-3 sm:grid-cols-2">
                {ar && (
                  <LinkCard
                    icon={<ShieldCheck className="size-4" />}
                    title="Accounts Receivable"
                    id={ar.ar_number}
                    primary={ar.buyer_name}
                    secondary={`${fmt(Number(ar.financing_amount))} · ${stage}`}
                    to="/financer/pipeline/$arId"
                    params={{ arId: ar.ar_number }}
                    cta="View AR Pipeline"
                  />
                )}
                {escrow && (
                  <LinkCard
                    icon={<Banknote className="size-4" />}
                    title="Escrow"
                    id={escrow.escrow_number}
                    primary={`${escrow.stablecoin} · ${escrow.network}`}
                    secondary={`Buyer funded ${fmt(Number(escrow.buyer_funded_amount))} · ${escrow.escrow_status}`}
                    to="/financer/escrow/$escrowId"
                    params={{ escrowId: escrow.escrow_number }}
                    cta="View Escrow"
                  />
                )}
                {position && (
                  <LinkCard
                    icon={<Activity className="size-4" />}
                    title="Financing Position"
                    id={position.position_number}
                    primary={`${fmt(Number(position.principal_amount))} principal`}
                    secondary={`${position.apr}% APR · ${position.financing_status}`}
                    to="/financer/portfolio/$positionId"
                    params={{ positionId: position.position_number }}
                    cta="View Position"
                  />
                )}
                {merchant && (
                  <LinkCard
                    icon={<Building2 className="size-4" />}
                    title="Merchant"
                    id={merchant.company_name}
                    primary={merchant.email ?? ""}
                    secondary={merchant.wallet_address ? `${merchant.wallet_address.slice(0, 10)}…${merchant.wallet_address.slice(-6)}` : ""}
                  />
                )}
              </div>
            </SectionCard>
          )}
        </div>

        <div className="space-y-4">
          <div className="rounded-2xl border bg-card shadow-soft overflow-hidden sticky top-6">
            <div className="bg-brand-gradient text-white px-5 py-4">
              <div className="text-[10px] uppercase tracking-wider font-semibold opacity-80">Status</div>
              <div className="text-base font-bold mt-0.5 inline-flex items-center gap-1.5">{statusIcon} {tx.status}</div>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div className="text-[11px] text-muted-foreground">Recorded {ts}</div>
              <div className="border-t pt-3 text-[10px] text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5"><ShieldCheck className="size-3" /> Persisted to Lovable Cloud</div>
                <div className="flex items-center gap-1.5"><ExternalLink className="size-3" /> Network: {tx.network ?? "—"}</div>
              </div>
              {ar && (
                <Button asChild className="w-full bg-brand-gradient text-white mt-2">
                  <Link to="/financer/pipeline/$arId" params={{ arId: ar.ar_number }}>Open AR Pipeline</Link>
                </Button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className="text-sm font-semibold mt-0.5">{value}</div>
    </div>
  );
}

function AddrRow({ label, addr }: { label: string; addr: string }) {
  return (
    <div className="rounded-lg bg-muted/40 px-3 py-2">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold mb-0.5">{label}</div>
      <button onClick={() => copy(addr)} className="font-mono text-xs hover:text-primary inline-flex items-center gap-1.5 max-w-full">
        <span className="truncate">{addr.length > 28 ? `${addr.slice(0, 14)}…${addr.slice(-6)}` : addr}</span>
        <Copy className="size-3 shrink-0" />
      </button>
    </div>
  );
}

function LinkCard({ icon, title, id, primary, secondary, to, params, cta }: {
  icon: React.ReactNode; title: string; id: string; primary: string; secondary: string;
  to?: any; params?: any; cta?: string;
}) {
  return (
    <div className="rounded-xl border bg-card p-4 shadow-soft">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">
        <span className="size-7 rounded-md bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
        {title}
      </div>
      <div className="mt-2 font-mono text-xs text-muted-foreground">{id}</div>
      <div className="font-semibold text-sm mt-0.5 truncate">{primary}</div>
      <div className="text-xs text-muted-foreground mt-0.5 truncate">{secondary}</div>
      {to && cta && (
        <Button asChild size="sm" variant="outline" className="mt-3 w-full">
          <Link to={to} params={params}>{cta} →</Link>
        </Button>
      )}
    </div>
  );
}
