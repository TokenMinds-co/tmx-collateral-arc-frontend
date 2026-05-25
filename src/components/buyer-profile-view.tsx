import { Link } from "@tanstack/react-router";
import { useMemo } from "react";
import { SectionCard, StatusBadge, PageHeader, KpiCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import {
  ArrowLeft, Building2, Globe, Phone, Mail, ShieldCheck, BadgeCheck,
  TrendingUp, AlertTriangle, FileCheck, Banknote, Activity, MapPin,
  Calendar, CheckCircle2, Wallet, Users,
} from "lucide-react";
import { useARList } from "@/lib/ar-queries";
import { merchantStageLabel, type ARStage } from "@/lib/lifecycle";

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function profileFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  const r = (n: number) => Math.abs(h + n * 31) % 100;
  const jurisdictions = ["Singapore", "United Kingdom", "Germany", "United States", "UAE", "Hong Kong"];
  const sectors = ["Industrial Equipment", "Consumer Electronics", "Logistics & Freight", "Pharmaceuticals", "Apparel", "Energy & Commodities"];
  const sizes = ["Mid-Market", "Enterprise", "Large Corporate", "Multinational"];
  const ratings = ["AA-", "A+", "A", "A-", "BBB+", "BBB"];
  return {
    legalName: name,
    incorporated: 2000 + (r(1) % 24),
    jurisdiction: jurisdictions[r(2) % jurisdictions.length],
    sector: sectors[r(3) % sectors.length],
    size: sizes[r(4) % sizes.length],
    creditRating: ratings[r(5) % ratings.length],
    employees: 200 + r(6) * 47,
    annualRevenue: 50_000_000 + r(7) * 2_500_000,
    duns: `${15 + r(8)}-${100 + r(9)}-${1000 + r(10)}`,
    lei: `549300${(r(11) * 17).toString(36).toUpperCase().padStart(6, "0").slice(0, 6)}0000ABCD`,
    website: `${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com`,
    contact: `procurement@${name.toLowerCase().replace(/[^a-z0-9]+/g, "")}.com`,
    phone: `+${1 + (r(12) % 80)} ${100 + r(13)} ${1000 + r(14)}`,
    address: `${100 + r(15)} Commerce Tower, Floor ${5 + (r(16) % 40)}`,
    riskScore: 18 + (r(17) % 25),
    paymentReliability: 88 + (r(18) % 11),
    avgDPD: r(19) % 6,
    disputeRate: (r(20) % 4) * 0.5,
    lastReviewed: new Date(Date.now() - r(21) * 86400000).toLocaleDateString(),
    onTimePayments: 40 + r(22),
    totalContracts: 50 + r(23),
  };
}

export type BuyerProfileViewProps = {
  buyerName: string;
  backHref: "/merchant/buyers" | "/financer/pipeline";
  backLabel: string;
  arDetailFor: "merchant" | "financer";
};

export function BuyerProfileView({ buyerName, backHref, backLabel, arDetailFor }: BuyerProfileViewProps) {
  const { data: ars = [] } = useARList();
  const buyerArs = useMemo(() => ars.filter(a => a.buyer_name === buyerName), [ars, buyerName]);
  const profile = profileFor(buyerName);

  const totalFinanced = buyerArs.reduce((s, a) => s + Number(a.financing_amount), 0);
  const totalInvoiced = buyerArs.reduce((s, a) => s + Number(a.invoice_amount), 0);
  const settled = buyerArs.filter(a => ["Closed", "Settlement Completed"].includes(a.current_stage as string)).length;
  const active = buyerArs.length - settled;

  const riskTone = profile.riskScore <= 25 ? "text-success" : profile.riskScore <= 40 ? "text-warning-foreground" : "text-destructive";
  const riskLabel = profile.riskScore <= 25 ? "Low" : profile.riskScore <= 40 ? "Medium" : "High";

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1500px] mx-auto">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link to={backHref} className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> {backLabel}
        </Link>
      </div>

      <PageHeader
        eyebrow="Buyer Profile · Counterparty Due Diligence"
        title={buyerName}
        subtitle={`${profile.sector} · ${profile.jurisdiction} · Credit ${profile.creditRating}`}
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Risk Score" value={`${profile.riskScore}/100`} hint={`${riskLabel} risk band`} icon={<ShieldCheck className="size-4" />} />
        <KpiCard label="Payment Reliability" value={`${profile.paymentReliability}%`} hint={`Avg DPD ${profile.avgDPD}d`} icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Financed Volume" value={fmt(totalFinanced)} hint={`across ${buyerArs.length} receivables`} icon={<Banknote className="size-4" />} />
        <KpiCard label="Active / Settled" value={`${active} / ${settled}`} hint="this counterparty" icon={<Activity className="size-4" />} />
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <main className="space-y-6 min-w-0">
          <SectionCard title="Corporate Identity" description="Legal registry, jurisdiction, and authorized signatories.">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Fact label="Legal name" value={profile.legalName} />
              <Fact label="Incorporated" value={String(profile.incorporated)} />
              <Fact label="Jurisdiction" value={profile.jurisdiction} />
              <Fact label="Sector" value={profile.sector} />
              <Fact label="Size band" value={profile.size} />
              <Fact label="Credit rating" value={profile.creditRating} />
              <Fact label="Employees" value={profile.employees.toLocaleString()} />
              <Fact label="Annual revenue" value={fmt(profile.annualRevenue)} />
              <Fact label="D-U-N-S" value={profile.duns} mono />
              <Fact label="LEI" value={profile.lei} mono />
              <Fact label="Website" value={profile.website} />
              <Fact label="Last reviewed" value={profile.lastReviewed} />
            </div>
          </SectionCard>

          <SectionCard title="KYB / AML Verification" description="Counterparty due diligence — registry, screening, ongoing monitoring.">
            <div className="grid sm:grid-cols-2 gap-3 mb-4">
              <CheckRow label="KYB — registry verified" ok detail="ACRA / Companies House" />
              <CheckRow label="AML screening — sanctions" ok detail="OFAC, EU, UN · No hits" />
              <CheckRow label="PEP screening" ok detail="No politically-exposed persons" />
              <CheckRow label="Adverse media" ok detail="No adverse findings · 12mo lookback" />
              <CheckRow label="UBO verified" ok detail="3 ultimate beneficial owners on file" />
              <CheckRow label="Ongoing monitoring" ok detail="Perpetual · alerts active" />
            </div>
            <div className="rounded-lg border bg-muted/30 p-3 text-xs flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BadgeCheck className="size-4 text-success" />
                <div>
                  <div className="font-semibold">Verification cleared</div>
                  <div className="text-muted-foreground">Risk score {profile.riskScore}/100 · {riskLabel}</div>
                </div>
              </div>
              <StatusBadge status="Verified" />
            </div>
          </SectionCard>

          <SectionCard title="Payment Reliability" description="Historical repayment performance across all financed receivables.">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-4">
              <Fact label="On-time payments" value={`${profile.onTimePayments}`} />
              <Fact label="Avg days past due" value={`${profile.avgDPD}d`} />
              <Fact label="Dispute rate" value={`${profile.disputeRate.toFixed(1)}%`} />
              <Fact label="Total contracts" value={String(profile.totalContracts)} />
            </div>
            <Bar label="Reliability index" value={profile.paymentReliability} />
            <Bar label="Confirmation responsiveness" value={Math.min(100, profile.paymentReliability + 4)} />
            <Bar label="Assignment acknowledgement" value={Math.min(100, profile.paymentReliability - 2)} />
          </SectionCard>

          <SectionCard title="Financing History With This Buyer" description="All receivables submitted against this counterparty.">
            {buyerArs.length === 0 ? (
              <div className="text-sm text-muted-foreground italic">No receivables yet.</div>
            ) : (
              <ul className="divide-y">
                {buyerArs.map(a => {
                  const inner = (
                    <div className="flex items-center justify-between gap-3 py-2.5 hover:bg-muted/30 rounded -mx-2 px-2 transition">
                      <div className="min-w-0">
                        <div className="font-medium text-sm">{a.ar_number}</div>
                        <div className="text-[11px] text-muted-foreground">Due {a.due_date} · {merchantStageLabel(a.current_stage as ARStage)}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="text-sm font-semibold">{fmt(Number(a.financing_amount))}</div>
                        <div className="text-[10px] text-muted-foreground">of {fmt(Number(a.invoice_amount))} invoice</div>
                      </div>
                    </div>
                  );
                  return (
                    <li key={a.id}>
                      {arDetailFor === "financer" ? (
                        <Link to="/financer/pipeline/$arId" params={{ arId: a.ar_number }}>{inner}</Link>
                      ) : (
                        <Link to="/merchant/receivables/$arId" params={{ arId: a.ar_number }}>{inner}</Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
            <div className="mt-3 flex items-center justify-between rounded-lg bg-muted/30 p-3 text-xs">
              <span className="text-muted-foreground">Total invoiced</span>
              <span className="font-semibold">{fmt(totalInvoiced)}</span>
            </div>
          </SectionCard>

          <SectionCard title="Dispute & Exception History">
            <ul className="space-y-2 text-sm">
              <li className="flex items-center justify-between rounded-lg border bg-card p-3">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 text-success" />
                  <span>No active disputes</span>
                </div>
                <span className="text-[11px] text-muted-foreground">Last 24 months</span>
              </li>
              <li className="flex items-center justify-between rounded-lg border bg-card p-3">
                <div className="flex items-center gap-2">
                  <FileCheck className="size-4 text-primary" />
                  <span>Assignment notice acknowledged on all prior receivables</span>
                </div>
                <StatusBadge status="Verified" />
              </li>
            </ul>
          </SectionCard>
        </main>

        <aside className="space-y-6 min-w-0">
          <SectionCard title="Contact">
            <ul className="space-y-2.5 text-sm">
              <li className="flex items-start gap-2"><MapPin className="size-3.5 text-muted-foreground mt-0.5" /><span>{profile.address}, {profile.jurisdiction}</span></li>
              <li className="flex items-center gap-2"><Globe className="size-3.5 text-muted-foreground" /><span>{profile.website}</span></li>
              <li className="flex items-center gap-2"><Mail className="size-3.5 text-muted-foreground" /><span>{profile.contact}</span></li>
              <li className="flex items-center gap-2"><Phone className="size-3.5 text-muted-foreground" /><span>{profile.phone}</span></li>
            </ul>
          </SectionCard>

          <SectionCard title="Risk Snapshot">
            <div className="text-center py-3">
              <div className={`text-4xl font-bold ${riskTone}`}>{profile.riskScore}</div>
              <div className="text-[11px] uppercase tracking-wider text-muted-foreground mt-1">{riskLabel} risk band</div>
            </div>
            <ul className="text-xs space-y-2 pt-2 border-t">
              <li className="flex items-center justify-between"><span className="text-muted-foreground">Sanctions</span><StatusBadge status="Cleared" /></li>
              <li className="flex items-center justify-between"><span className="text-muted-foreground">PEP</span><StatusBadge status="Cleared" /></li>
              <li className="flex items-center justify-between"><span className="text-muted-foreground">Adverse media</span><StatusBadge status="Cleared" /></li>
              <li className="flex items-center justify-between"><span className="text-muted-foreground">Insurance</span><span className="font-medium">Coface · 90%</span></li>
            </ul>
          </SectionCard>

          <SectionCard title="Counterparties Linked">
            <Party icon={<Users className="size-4" />} role="Buyer" name={buyerName} sub={profile.contact} />
            <Party icon={<Building2 className="size-4" />} role="Merchants" name={`${new Set(buyerArs.map(a => a.merchant_id)).size} sellers`} sub="via TMX platform" />
            <Party icon={<Wallet className="size-4" />} role="Financier" name="TMX Treasury" sub="Fireblocks · 3-of-5" last />
          </SectionCard>

          <SectionCard title="Quick Actions">
            <div className="grid gap-2">
              <Button asChild className="bg-brand-gradient text-white">
                <Link to={backHref}><ShieldCheck className="size-4 mr-1.5" /> {backLabel}</Link>
              </Button>
              <Button variant="outline"><Calendar className="size-4 mr-1.5" /> Schedule annual review</Button>
              <Button variant="outline"><AlertTriangle className="size-4 mr-1.5" /> Flag for re-screening</Button>
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-sm font-semibold text-foreground mt-0.5 ${mono ? "font-mono text-xs" : ""}`}>{value}</div>
    </div>
  );
}

function CheckRow({ label, ok, detail }: { label: string; ok: boolean; detail?: string }) {
  return (
    <div className="flex items-start gap-2 text-sm rounded-lg border bg-muted/20 p-2.5">
      <span className={`size-5 rounded-full grid place-items-center shrink-0 mt-0.5 ${ok ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
        <CheckCircle2 className="size-3" />
      </span>
      <div className="min-w-0">
        <div className="font-medium">{label}</div>
        {detail && <div className="text-[11px] text-muted-foreground">{detail}</div>}
      </div>
    </div>
  );
}

function Bar({ label, value }: { label: string; value: number }) {
  const tone = value >= 85 ? "bg-success" : value >= 70 ? "bg-warning" : "bg-destructive";
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{value}%</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}

function Party({ icon, role, name, sub, last }: { icon: React.ReactNode; role: string; name: string; sub: string; last?: boolean }) {
  return (
    <div className={`flex items-start gap-3 py-2 ${last ? "" : "border-b border-border/60"}`}>
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div className="min-w-0">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium truncate">{name}</div>
        {sub && <div className="text-xs text-muted-foreground truncate">{sub}</div>}
      </div>
    </div>
  );
}
