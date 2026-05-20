import { createFileRoute, Link, notFound, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { transactions, type TxnRecord } from "@/lib/mock-data";
import { ArrowLeft, Copy, ExternalLink, ArrowDownLeft, ArrowUpRight, ShieldCheck, CheckCircle2, AlertTriangle, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financer/transactions/$txId")({
  loader: ({ params }) => {
    const tx = transactions.find(t => t.id === params.txId);
    if (!tx) throw notFound();
    const related = transactions.filter(t => t.id !== tx.id && (t.hash === tx.hash || (tx.ref && t.ref === tx.ref))).slice(0, 6);
    return { tx, related };
  },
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
  const { tx, related } = Route.useLoaderData();
  const outflow = tx.amount < 0;
  const statusIcon = tx.status === "Confirmed" ? <CheckCircle2 className="size-4" /> : tx.status === "Pending" ? <Clock className="size-4" /> : <AlertTriangle className="size-4" />;

  const fee = Math.abs(Math.round(tx.amount * 0.0008));
  const blockNo = parseInt(tx.hash.slice(2, 10), 16) % 80_000_000;
  const confirmations = tx.status === "Confirmed" ? 124 : tx.status === "Pending" ? 2 : 0;

  return (
    <div className="p-6 lg:p-10 max-w-[1300px] mx-auto">
      <div className="mb-6">
        <Link to="/financer/transactions" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Transactions
        </Link>
      </div>

      {/* Header */}
      <div className="rounded-2xl border bg-card shadow-soft p-6 mb-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className={`size-11 rounded-xl grid place-items-center shrink-0 ${outflow ? "bg-destructive/10 text-destructive" : "bg-success/15 text-success"}`}>
              {outflow ? <ArrowUpRight className="size-5" /> : <ArrowDownLeft className="size-5" />}
            </div>
            <div>
              <div className="font-mono text-xs text-muted-foreground">{tx.id}</div>
              <h1 className="text-2xl font-bold tracking-tight mt-0.5">{tx.kind}</h1>
              <div className="text-sm text-muted-foreground mt-0.5">{tx.description}</div>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <StatusBadge status={tx.status} />
            <div className={`text-2xl font-bold ${outflow ? "text-foreground" : "text-success"}`}>
              {outflow ? "-" : "+"}${Math.abs(tx.amount).toLocaleString()} <span className="text-xs text-muted-foreground font-normal">{tx.asset}</span>
            </div>
            <div className="text-[11px] text-muted-foreground">{tx.timestamp}</div>
          </div>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="On-Chain Details">
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Fact label="Network" value={tx.network} />
              <Fact label="Asset" value={tx.asset} />
              <Fact label="Block" value={`#${blockNo.toLocaleString()}`} />
              <Fact label="Confirmations" value={String(confirmations)} />
              <Fact label="Network fee" value={`$${fee.toFixed(2)}`} />
              <Fact label="Gas used" value={`${(Math.random() * 80000 + 21000 | 0).toLocaleString()}`} />
            </dl>
            <div className="mt-4 space-y-2">
              <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Transaction hash</div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-3 py-2">
                <span className="font-mono text-xs truncate">{tx.hash}</span>
                <div className="flex gap-1 shrink-0">
                  <Button size="sm" variant="ghost" className="h-7" onClick={() => copy(tx.hash)}><Copy className="size-3.5" /></Button>
                  <Button size="sm" variant="ghost" className="h-7"><ExternalLink className="size-3.5" /></Button>
                </div>
              </div>
            </div>
            <div className="mt-3 grid sm:grid-cols-2 gap-3">
              <AddrRow label="From" addr={outflow ? "Treasury · 0x4d31…E812" : "0x" + tx.hash.slice(2, 42)} />
              <AddrRow label="To" addr={outflow ? "0x" + tx.hash.slice(2, 42) : "Treasury · 0x4d31…E812"} />
            </div>
          </SectionCard>

          {tx.ref && (
            <SectionCard title="Linked Record" description={`This transaction is part of the ${tx.ref.startsWith("AR") ? "AR pipeline" : tx.ref.startsWith("ESC") ? "escrow" : "position"} lifecycle.`}>
              <div className="flex items-center justify-between gap-3 rounded-lg bg-muted/40 px-4 py-3">
                <div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">Reference</div>
                  <div className="font-mono text-sm font-semibold mt-0.5">{tx.ref}</div>
                </div>
                {tx.ref.startsWith("AR") && (
                  <Link to="/financer/pipeline/$arId" params={{ arId: tx.ref }}>
                    <Button size="sm" variant="outline">Open in Pipeline <ArrowDownLeft className="size-3.5 rotate-180 ml-1" /></Button>
                  </Link>
                )}
                {tx.ref.startsWith("ESC") && (
                  <Link to="/financer/escrow/$escrowId" params={{ escrowId: tx.ref }}>
                    <Button size="sm" variant="outline">Open Escrow</Button>
                  </Link>
                )}
              </div>
            </SectionCard>
          )}

          {related.length > 0 && (
            <SectionCard title="Related Transactions" description="Same hash or same reference.">
              <div className="divide-y">
                {related.map((r: TxnRecord) => (
                  <Link key={r.id} to="/financer/transactions/$txId" params={{ txId: r.id }} className="flex items-center justify-between gap-3 py-2.5 hover:bg-muted/30 px-2 -mx-2 rounded">
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">{r.kind} · {r.description}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{r.id} · {r.timestamp}</div>
                    </div>
                    <div className={`text-sm font-semibold shrink-0 ${r.amount < 0 ? "text-foreground" : "text-success"}`}>
                      {r.amount < 0 ? "-" : "+"}${Math.abs(r.amount).toLocaleString()}
                    </div>
                  </Link>
                ))}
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
              <Step done label="Submitted" time={tx.timestamp} />
              <Step done={tx.status !== "Pending"} label="Broadcasted" time={tx.status !== "Pending" ? tx.timestamp : "—"} />
              <Step done={tx.status === "Confirmed"} fail={tx.status === "Failed"} label={tx.status === "Failed" ? "Failed" : "Confirmed on-chain"} time={tx.status === "Confirmed" ? tx.timestamp : "—"} />
              <div className="border-t pt-3 text-[10px] text-muted-foreground space-y-1">
                <div className="flex items-center gap-1.5"><ShieldCheck className="size-3" /> 3-of-5 MPC signature</div>
                <div className="flex items-center gap-1.5"><ExternalLink className="size-3" /> Verified on {tx.network} explorer</div>
              </div>
              {tx.status === "Failed" && (
                <Button size="sm" className="w-full bg-brand-gradient text-white mt-2">Retry Transaction</Button>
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
      <button onClick={() => copy(addr)} className="font-mono text-xs hover:text-primary inline-flex items-center gap-1.5">
        {addr.length > 28 ? `${addr.slice(0, 14)}…${addr.slice(-6)}` : addr} <Copy className="size-3" />
      </button>
    </div>
  );
}

function Step({ done, fail, label, time }: { done?: boolean; fail?: boolean; label: string; time: string }) {
  return (
    <div className="flex items-start gap-2.5">
      <div className={`size-5 rounded-full grid place-items-center shrink-0 mt-0.5 ${fail ? "bg-destructive/15 text-destructive" : done ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
        {fail ? <AlertTriangle className="size-3" /> : done ? <CheckCircle2 className="size-3" /> : <Clock className="size-3" />}
      </div>
      <div className="flex-1">
        <div className={`font-medium ${done || fail ? "text-foreground" : "text-muted-foreground"}`}>{label}</div>
        <div className="text-[10px] text-muted-foreground">{time}</div>
      </div>
    </div>
  );
}
