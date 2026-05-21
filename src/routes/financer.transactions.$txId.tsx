import { createFileRoute, Link, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { ArrowLeft, Copy, ExternalLink, ArrowDownLeft, ArrowUpRight, ShieldCheck, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";
import { useTransaction } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/transactions/$txId")({
  component: TxDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load transaction</h2>
          <p className="text-sm text-muted-foreground mb-4">{error.message}</p>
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

  const outflow = tx.tx_type === "Financing Sent to Merchant";
  const statusIcon = tx.status === "Confirmed" ? <CheckCircle2 className="size-4" /> : tx.status === "Pending" ? <Clock className="size-4" /> : <AlertTriangle className="size-4" />;
  const amount = Number(tx.amount);
  const ts = new Date(tx.created_at).toLocaleString();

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
              {outflow ? "-" : "+"}${amount.toLocaleString()}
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

          {tx.ar_id && (
            <SectionCard title="Linked Records">
              <div className="text-sm text-muted-foreground">This transaction is part of an AR lifecycle. View the AR or escrow for the full context.</div>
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
