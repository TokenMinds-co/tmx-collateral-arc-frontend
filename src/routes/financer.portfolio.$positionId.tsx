import { createFileRoute, Link, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { ArrowLeft, Banknote, Clock, ShieldCheck, Activity, Building2, Users, Wallet, Scale, Globe2, FileCheck, ExternalLink, TrendingUp } from "lucide-react";

type Position = {
  id: string; merchant: string; buyer: string; collateral: number; funded: number; outstanding: number;
  risk: number; escrow: "Locked" | "Released" | "Completed"; repayment: "On Track" | "Late" | "Overdue" | "Completed";
  yield: string; tenor: string; maturity: string;
};

const positions: Position[] = [
  { id: "POS-7701", merchant: "Atlas Trading", buyer: "Global Imports Ltd", collateral: 75000, funded: 67500, outstanding: 67500, risk: 92, escrow: "Released", repayment: "On Track", yield: "8.5%", tenor: "60d", maturity: "Jun 10, 2026" },
  { id: "POS-7702", merchant: "Stratos Retail", buyer: "Vertex Wholesale", collateral: 89000, funded: 80100, outstanding: 56000, risk: 86, escrow: "Locked", repayment: "On Track", yield: "9.0%", tenor: "75d", maturity: "Jul 02, 2026" },
  { id: "POS-7703", merchant: "Helios Logistics", buyer: "Apex Distribution", collateral: 128000, funded: 115200, outstanding: 115200, risk: 78, escrow: "Locked", repayment: "Late", yield: "9.2%", tenor: "60d", maturity: "Jun 18, 2026" },
  { id: "POS-7704", merchant: "Pinnacle Industries", buyer: "Helix Trading Co", collateral: 64000, funded: 54400, outstanding: 54400, risk: 58, escrow: "Locked", repayment: "Overdue", yield: "10.1%", tenor: "45d", maturity: "May 24, 2026" },
  { id: "POS-7705", merchant: "Marlin Exports", buyer: "Nova Retail LLC", collateral: 210000, funded: 178500, outstanding: 0, risk: 94, escrow: "Completed", repayment: "Completed", yield: "8.2%", tenor: "90d", maturity: "Apr 30, 2026" },
];

export { positions };

export const Route = createFileRoute("/financer/portfolio/$positionId")({
  loader: ({ params }) => {
    const p = positions.find((x) => x.id === params.positionId);
    if (!p) throw notFound();
    return { pos: p };
  },
  component: PositionDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load position</h2>
          <p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : String(error)}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { positionId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Position {positionId} not found</h2>
          <Link to="/financer/portfolio" className="text-primary text-sm mt-2 inline-block">Back to portfolio</Link>
        </div>
      </div>
    );
  },
});

function PositionDetail() {
  const { pos } = Route.useLoaderData();
  const navigate = useNavigate();
  const utilization = Math.round((pos.outstanding / pos.collateral) * 100);
  const ltv = Math.round((pos.funded / pos.collateral) * 100);
  const interestAccrued = Math.round(pos.outstanding * 0.014);

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <button onClick={() => navigate({ to: "/financer/portfolio" })} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
        <ArrowLeft className="size-4" /> Back to portfolio
      </button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">Funded Position</div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-[1.1]">{pos.id}</h1>
          <p className="mt-2 text-sm max-w-xl text-muted-foreground">${pos.funded.toLocaleString()} financed to {pos.merchant} against receivable from {pos.buyer}.</p>
        </div>
        <div className="flex gap-2 items-center">
          <StatusBadge status={pos.repayment} />
          <StatusBadge status={pos.escrow} />
          <Button variant="outline" size="sm"><ExternalLink className="size-3.5 mr-1.5" /> Audit trail</Button>
          <Button size="sm" className="bg-brand-gradient text-primary-foreground">Manage position</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <Kpi icon={<Banknote className="size-4" />} label="Collateral" value={`$${pos.collateral.toLocaleString()}`} hint="Invoice face value" />
        <Kpi icon={<Wallet className="size-4" />} label="Funded" value={`$${pos.funded.toLocaleString()}`} hint={`Advance ${Math.round((pos.funded / pos.collateral) * 100)}%`} />
        <Kpi icon={<Activity className="size-4" />} label="Outstanding" value={`$${pos.outstanding.toLocaleString()}`} hint={`Utilization ${utilization}%`} />
        <Kpi icon={<TrendingUp className="size-4" />} label="Yield (APR)" value={pos.yield} hint={`Accrued $${interestAccrued.toLocaleString()}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Financing Terms">
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <Row k="Tenor" v={pos.tenor} />
              <Row k="Maturity" v={pos.maturity} />
              <Row k="Advance rate" v={`${ltv}%`} />
              <Row k="Haircut" v={`${100 - ltv}%`} />
              <Row k="Rate" v={pos.yield} />
              <Row k="Day-count" v="Actual/360" />
              <Row k="Origination fee" v="0.50%" />
              <Row k="Late fee" v="3.00% p.a." />
            </div>
          </SectionCard>

          <SectionCard title="Risk Profile" description="Live signals contributing to the underwriting score.">
            <div className="space-y-3">
              <RiskRow label="Underwriting score" value={pos.risk} max={100} />
              <RiskRow label="Buyer credit (Coface)" value={pos.risk - 4} max={100} />
              <RiskRow label="Merchant performance" value={pos.risk + 2 > 100 ? 100 : pos.risk + 2} max={100} />
              <RiskRow label="Collateral coverage" value={ltv} max={100} />
            </div>
            <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
              <Row k="Concentration" v="Top-5 buyer · 12%" />
              <Row k="Insurance" v="Coface (90%)" />
              <Row k="Net at-risk" v={`$${Math.round(pos.outstanding * 0.1).toLocaleString()}`} />
            </div>
          </SectionCard>

          <SectionCard title="Lifecycle">
            <ol className="relative border-l border-border ml-3 space-y-4">
              <Time t="Originated" label={`AR pledged & verified (score ${pos.risk})`} />
              <Time t="Funded" label={`$${pos.funded.toLocaleString()} disbursed to merchant wallet`} />
              <Time t="Escrow" label={`Buyer notified · escrow ${pos.escrow.toLowerCase()}`} />
              <Time t="Repayment" label={`Status: ${pos.repayment} · matures ${pos.maturity}`} />
              <Time t="Settlement" label="Auto-release principal + interest to financer" />
            </ol>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Counterparties">
            <div className="space-y-3 text-sm">
              <Party icon={<Building2 className="size-4" />} role="Merchant" name={pos.merchant} sub="KYB Tier 1 · Singapore" />
              <Party icon={<Users className="size-4" />} role="Buyer/Obligor" name={pos.buyer} sub="Credit A- · 4 active AR" />
              <Party icon={<Wallet className="size-4" />} role="Financer" name="TMX Treasury" sub="Fireblocks · 3-of-5" />
            </div>
          </SectionCard>

          <SectionCard title="Compliance & Jurisdiction">
            <ul className="space-y-2 text-sm">
              <ComplianceRow icon={<ShieldCheck className="size-4" />} label="AML (Chainalysis)" val="Clear" tone="text-success" />
              <ComplianceRow icon={<Scale className="size-4" />} label="Sanctions" val="Clear" tone="text-success" />
              <ComplianceRow icon={<Globe2 className="size-4" />} label="Jurisdiction" val="MAS · SG" tone="text-foreground" />
              <ComplianceRow icon={<FileCheck className="size-4" />} label="Policy" val="COL-AR-001" tone="text-foreground" />
            </ul>
          </SectionCard>

          <SectionCard title="Linked Records">
            <ul className="space-y-2 text-sm">
              <DocRow name="AR Verification" id="AR-9921" />
              <DocRow name="Escrow contract" id="ESC-3301" />
              <DocRow name="Settlement" id="STL-8801" />
              <DocRow name="Pledge agreement" id="CTR-2210" />
            </ul>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        <span className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
      </div>
      <div className="mt-3 text-[22px] font-bold tracking-tight">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>
    </div>
  );
}
function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-muted-foreground text-xs">{k}</span>
      <span className="text-xs">{v}</span>
    </div>
  );
}
function RiskRow({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = (value / max) * 100;
  const tone = value >= 80 ? "bg-success" : value >= 65 ? "bg-warning" : "bg-destructive";
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{value}/{max}</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}
function Time({ t, label }: { t: string; label: string }) {
  return (
    <li className="ml-4">
      <div className="absolute -left-1.5 size-3 rounded-full bg-primary" />
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t}</div>
      <div className="text-sm">{label}</div>
    </li>
  );
}
function Party({ icon, role, name, sub }: { icon: React.ReactNode; role: string; name: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/60 last:border-0">
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium">{name}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}
function ComplianceRow({ icon, label, val, tone }: { icon: React.ReactNode; label: string; val: string; tone: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="flex items-center gap-2"><span className="text-primary">{icon}</span>{label}</span>
      <span className={"font-semibold " + tone}>{val}</span>
    </li>
  );
}
function DocRow({ name, id }: { name: string; id: string }) {
  return (
    <li className="flex items-center justify-between py-1.5 border-b border-border/60 last:border-0">
      <span>{name}</span>
      <code className="text-xs text-muted-foreground">{id}</code>
    </li>
  );
}
