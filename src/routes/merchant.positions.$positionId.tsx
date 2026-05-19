import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { PageHeader, StatusBadge, SectionCard, KpiCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { merchantPositions, merchantReceivables, merchantEscrowAccounts } from "@/lib/mock-data";
import { ArrowLeft, FileText, Lock, Wallet as WalletIcon, CalendarClock, TrendingUp, Layers, Banknote, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/merchant/positions/$positionId")({
  component: PositionDetail,
});

function fmt(n: number) { return "$" + n.toLocaleString(); }

function PositionDetail() {
  const { positionId } = Route.useParams();
  const navigate = useNavigate();
  const pos = merchantPositions.find(p => p.id === positionId);

  if (!pos) {
    return (
      <div className="p-10 max-w-3xl mx-auto">
        <PageHeader eyebrow="Position" title="Position not found" subtitle={`No position with id ${positionId}`} />
        <Button asChild variant="outline"><Link to="/merchant/positions"><ArrowLeft className="size-4 mr-1" /> Back to Positions</Link></Button>
      </div>
    );
  }

  const invoice = merchantReceivables.find(r => r.id === pos.invoice);
  const escrow = merchantEscrowAccounts.find(e => e.invoice === pos.invoice);
  const apr = ((pos.interest / pos.financed) * 12 * 100).toFixed(2) + "%";
  const repaid = pos.financed - pos.outstanding;
  const repaidPct = pos.financed ? Math.round((repaid / pos.financed) * 100) : 0;

  const lifecycle = [
    { label: "AR Submitted", done: true, date: "May 26, 2026" },
    { label: "Verified", done: true, date: "May 27, 2026" },
    { label: "Financing Approved", done: true, date: "May 28, 2026" },
    { label: "Escrow Created", done: !!escrow, date: "May 28, 2026" },
    { label: "Funds Disbursed", done: true, date: "May 29, 2026" },
    { label: "Repayment", done: pos.status === "Closed", date: pos.due },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <button onClick={() => navigate({ to: "/merchant/positions" })} className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mb-3">
        <ArrowLeft className="size-3" /> Back to Positions
      </button>

      <PageHeader
        eyebrow={`Position · ${pos.id}`}
        title={`Financing against ${pos.collateral}`}
        subtitle={`Backed by ${pos.invoice}${invoice ? ` · ${invoice.buyer}` : ""}`}
        actions={
          <>
            <StatusBadge status={pos.status} />
            {pos.status === "Active" && (
              <Button asChild className="bg-brand-gradient text-primary-foreground">
                <Link to="/merchant/positions"><WalletIcon className="size-4 mr-1" /> Early Repayment</Link>
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Financed" value={fmt(pos.financed)} hint="Disbursed to wallet" icon={<Layers className="size-4" />} />
        <KpiCard label="Outstanding" value={fmt(pos.outstanding)} hint={`${repaidPct}% repaid`} icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Interest Rate" value={apr} hint={`${fmt(pos.interest)} accrued`} icon={<Banknote className="size-4" />} />
        <KpiCard label="Maturity" value={pos.due} hint="Auto-debit from escrow" icon={<CalendarClock className="size-4" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Position Terms" description="Economic terms agreed at financing.">
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <Term label="Position ID" value={pos.id} mono />
              <Term label="Status" value={<StatusBadge status={pos.status} />} />
              <Term label="Financed Amount" value={fmt(pos.financed)} />
              <Term label="Outstanding Principal" value={fmt(pos.outstanding)} />
              <Term label="Accrued Interest" value={fmt(pos.interest)} />
              <Term label="Effective APR" value={apr} />
              <Term label="Advance Rate" value={invoice ? `${Math.round((pos.financed / invoice.amount) * 100)}%` : "—"} />
              <Term label="Maturity" value={pos.due} />
              <Term label="Total Due at Maturity" value={fmt(pos.outstanding + pos.interest)} />
              <Term label="Repayment Source" value="Escrow auto-settlement" />
            </dl>
          </SectionCard>

          <SectionCard title="Linked Collateral" description="The AR / invoice backing this position.">
            <div className="rounded-xl border bg-card-muted/40 p-4 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="text-[11px] uppercase tracking-wider text-muted-foreground">Collateral</div>
                  <div className="font-semibold text-foreground mt-0.5 flex items-center gap-2">
                    <FileText className="size-4 text-primary" /> {pos.collateral}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">Invoice {pos.invoice}{invoice ? ` · ${invoice.buyer}` : ""}</div>
                </div>
                <Button asChild variant="outline" size="sm">
                  <Link to="/ar-verification/$arId" params={{ arId: pos.collateral }}>Open AR</Link>
                </Button>
              </div>
              {invoice && (
                <dl className="grid grid-cols-2 gap-3 text-xs pt-3 border-t border-border/60">
                  <Term small label="Face Value" value={fmt(invoice.amount)} />
                  <Term small label="Buyer" value={invoice.buyer} />
                  <Term small label="Buyer Due" value={invoice.due} />
                  <Term small label="AR Status" value={<StatusBadge status={invoice.status} />} />
                </dl>
              )}
            </div>
          </SectionCard>

          <SectionCard title="Lifecycle" description="From submission to settlement.">
            <ol className="space-y-3">
              {lifecycle.map((s, i) => (
                <li key={s.label} className="flex items-start gap-3">
                  <div className={`mt-0.5 size-5 rounded-full grid place-items-center text-[10px] font-bold ${s.done ? "bg-success text-success-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</div>
                  <div className="flex-1 flex items-center justify-between">
                    <div className={`text-sm ${s.done ? "text-foreground" : "text-muted-foreground"}`}>{s.label}</div>
                    <div className="text-[11px] text-muted-foreground">{s.date}</div>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Repayment Schedule">
            <ul className="text-sm space-y-2">
              <li className="flex justify-between"><span className="text-muted-foreground">Principal</span><span className="font-semibold">{fmt(pos.outstanding)}</span></li>
              <li className="flex justify-between"><span className="text-muted-foreground">Interest</span><span className="font-semibold">{fmt(pos.interest)}</span></li>
              <li className="flex justify-between border-t pt-2"><span className="text-muted-foreground">Total Due</span><span className="font-semibold">{fmt(pos.outstanding + pos.interest)}</span></li>
              <li className="flex justify-between"><span className="text-muted-foreground">Due Date</span><span>{pos.due}</span></li>
            </ul>
            {pos.status === "Active" && (
              <Button asChild className="w-full mt-4 bg-brand-gradient text-primary-foreground">
                <Link to="/merchant/positions"><WalletIcon className="size-4 mr-1" /> Repay Early</Link>
              </Button>
            )}
          </SectionCard>

          <SectionCard title="Linked Escrow">
            {escrow ? (
              <div className="space-y-2 text-sm">
                <div className="flex items-center gap-2 font-semibold"><Lock className="size-4 text-primary" /> {escrow.id}</div>
                <div className="text-[11px] text-muted-foreground">{escrow.network}</div>
                <div className="text-[10px] font-mono text-muted-foreground break-all">{escrow.wallet}</div>
                <div className="grid grid-cols-3 gap-1 pt-2">
                  <StatusBadge status={escrow.funding} />
                  <StatusBadge status={escrow.payment} />
                  <StatusBadge status={escrow.release} />
                </div>
                <Button asChild variant="outline" size="sm" className="w-full mt-2"><Link to="/merchant/escrow">View Escrow</Link></Button>
              </div>
            ) : <div className="text-xs text-muted-foreground">No escrow attached.</div>}
          </SectionCard>

          <SectionCard title="Risk & Compliance">
            <ul className="text-xs space-y-2">
              <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-success" /> KYB verified</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-success" /> Buyer credit confirmed</li>
              <li className="flex items-center gap-2"><ShieldCheck className="size-3.5 text-success" /> Pledge agreement on file</li>
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Term({ label, value, mono, small }: { label: string; value: React.ReactNode; mono?: boolean; small?: boolean }) {
  return (
    <div>
      <dt className={`uppercase tracking-wider text-muted-foreground ${small ? "text-[10px]" : "text-[11px]"}`}>{label}</dt>
      <dd className={`mt-0.5 ${mono ? "font-mono" : ""} ${small ? "text-xs" : "text-sm"} font-medium text-foreground`}>{value}</dd>
    </div>
  );
}
