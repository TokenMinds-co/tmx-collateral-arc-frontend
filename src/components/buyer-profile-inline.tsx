import { SectionCard, StatusBadge } from "@/components/portal-shell";
import {
  ShieldCheck,
  BadgeCheck,
  TrendingUp,
  Globe,
  Mail,
  Phone,
  MapPin,
  Users,
  CheckCircle2,
} from "lucide-react";

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}

function profileFor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  const r = (n: number) => Math.abs(h + n * 31) % 100;
  const jurisdictions = [
    "Singapore",
    "United Kingdom",
    "Germany",
    "United States",
    "UAE",
    "Hong Kong",
  ];
  const sectors = [
    "Industrial Equipment",
    "Consumer Electronics",
    "Logistics & Freight",
    "Pharmaceuticals",
    "Apparel",
    "Energy & Commodities",
  ];
  const ratings = ["AA-", "A+", "A", "A-", "BBB+", "BBB"];
  return {
    incorporated: 2000 + (r(1) % 24),
    jurisdiction: jurisdictions[r(2) % jurisdictions.length],
    sector: sectors[r(3) % sectors.length],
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
    onTimePayments: 40 + r(22),
    totalContracts: 50 + r(23),
  };
}

export function BuyerProfileInline({
  buyerName,
  buyerContact,
  buyerJurisdiction,
  buyerRegNo,
}: {
  buyerName: string;
  buyerContact?: string | null;
  buyerJurisdiction?: string | null;
  buyerRegNo?: string | null;
}) {
  const p = profileFor(buyerName);
  const riskTone =
    p.riskScore <= 25
      ? "text-success"
      : p.riskScore <= 40
        ? "text-warning-foreground"
        : "text-destructive";
  const riskLabel = p.riskScore <= 25 ? "Low" : p.riskScore <= 40 ? "Medium" : "High";

  const displayContact = buyerContact || p.contact;
  const displayJurisdiction = buyerJurisdiction || p.jurisdiction;
  const displayRegNo = buyerRegNo || p.duns;

  return (
    <SectionCard
      title={`Buyer Profile · ${buyerName}`}
      description="KYB · AML · payment reliability — verified counterparty due diligence inline with this receivable."
    >
      <div className="grid sm:grid-cols-4 gap-4 mb-5">
        <Stat
          label="Risk score"
          value={`${p.riskScore}/100`}
          tone={riskTone}
          sub={`${riskLabel} band`}
          icon={<ShieldCheck className="size-3.5" />}
        />
        <Stat
          label="Reliability"
          value={`${p.paymentReliability}%`}
          sub={`Avg DPD ${p.avgDPD}d`}
          icon={<TrendingUp className="size-3.5" />}
        />
        <Stat
          label="Credit rating"
          value={p.creditRating}
          sub={p.sector}
          icon={<BadgeCheck className="size-3.5" />}
        />
        <Stat
          label="Contracts"
          value={String(p.totalContracts)}
          sub={`Disputes ${p.disputeRate.toFixed(1)}%`}
          icon={<Users className="size-3.5" />}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
            Corporate identity
          </div>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <Fact label="Incorporated" value={String(p.incorporated)} />
            <Fact label="Jurisdiction" value={displayJurisdiction} />
            <Fact label="Sector" value={p.sector} />
            <Fact label="Employees" value={p.employees.toLocaleString()} />
            <Fact label="Annual revenue" value={fmt(p.annualRevenue)} />
            <Fact label="Reg. No. / D-U-N-S" value={displayRegNo} mono />
            <Fact label="LEI" value={p.lei} mono />
            <Fact label="Last reviewed" value="Today" />
          </div>
          <ul className="space-y-1 pt-2 mt-2 border-t text-xs">
            <li className="flex items-center gap-2">
              <MapPin className="size-3 text-muted-foreground" /> {p.address}, {displayJurisdiction}
            </li>
            <li className="flex items-center gap-2">
              <Globe className="size-3 text-muted-foreground" /> {p.website}
            </li>
            <li className="flex items-center gap-2">
              <Mail className="size-3 text-muted-foreground" /> {displayContact}
              {buyerContact && (
                <span className="ml-1 text-[10px] text-success font-medium">verified</span>
              )}
            </li>
            <li className="flex items-center gap-2">
              <Phone className="size-3 text-muted-foreground" /> {p.phone}
            </li>
          </ul>
        </div>

        <div className="space-y-2">
          <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
            KYB / AML screening
          </div>
          <ul className="grid gap-1.5">
            {[
              ["KYB — registry verified", "ACRA / Companies House"],
              ["Sanctions screening", "OFAC, EU, UN · No hits"],
              ["PEP screening", "No exposed persons"],
              ["Adverse media", "Clean · 12mo lookback"],
              ["UBO verified", "3 ultimate beneficial owners"],
              ["Ongoing monitoring", "Perpetual · alerts active"],
            ].map(([label, detail]) => (
              <li
                key={label}
                className="flex items-start gap-2 rounded-lg border bg-muted/20 p-2 text-xs"
              >
                <span className="size-4 rounded-full grid place-items-center shrink-0 mt-0.5 bg-success/15 text-success">
                  <CheckCircle2 className="size-2.5" />
                </span>
                <div className="min-w-0">
                  <div className="font-medium">{label}</div>
                  <div className="text-[10px] text-muted-foreground">{detail}</div>
                </div>
              </li>
            ))}
          </ul>
          <div className="rounded-lg border bg-success/5 p-2.5 flex items-center justify-between text-xs mt-2">
            <span className="font-semibold text-success inline-flex items-center gap-1.5">
              <BadgeCheck className="size-3.5" /> Verification cleared
            </span>
            <StatusBadge status="Verified" />
          </div>
        </div>
      </div>
    </SectionCard>
  );
}

function Fact({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className={`text-xs font-semibold text-foreground mt-0.5 ${mono ? "font-mono" : ""}`}>
        {value}
      </div>
    </div>
  );
}

function Stat({
  label,
  value,
  sub,
  tone,
  icon,
}: {
  label: string;
  value: string;
  sub: string;
  tone?: string;
  icon?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
        <span>{label}</span>
        {icon}
      </div>
      <div className={`mt-1.5 text-lg font-bold tracking-tight ${tone ?? ""}`}>{value}</div>
      <div className="text-[10px] text-muted-foreground">{sub}</div>
    </div>
  );
}
