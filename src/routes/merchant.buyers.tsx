import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo } from "react";
import { PageHeader, SectionCard, KpiCard, StatusBadge } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Users, BadgeCheck, ShieldCheck, TrendingUp, AlertTriangle, ArrowRight, Building2 } from "lucide-react";
import { useARList } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";

export const Route = createFileRoute("/merchant/buyers")({
  component: MerchantBuyers,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

// Same deterministic mock as financer-side profile.
function quickProfile(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = ((h << 5) - h + name.charCodeAt(i)) | 0;
  const r = (n: number) => Math.abs(h + n * 31) % 100;
  const jurisdictions = ["Singapore", "United Kingdom", "Germany", "United States", "UAE", "Hong Kong"];
  const sectors = ["Industrial", "Electronics", "Logistics", "Pharma", "Apparel", "Energy"];
  const ratings = ["AA-", "A+", "A", "A-", "BBB+", "BBB"];
  return {
    jurisdiction: jurisdictions[r(2) % jurisdictions.length],
    sector: sectors[r(3) % sectors.length],
    rating: ratings[r(5) % ratings.length],
    riskScore: 18 + (r(17) % 25),
    reliability: 88 + (r(18) % 11),
    avgDPD: r(19) % 6,
  };
}

function MerchantBuyers() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;
  const { data: ars = [], isLoading } = useARList(merchantId);

  const buyers = useMemo(() => {
    const grouped = new Map<string, { name: string; count: number; financed: number; invoiced: number; active: number }>();
    ars.forEach(a => {
      const cur = grouped.get(a.buyer_name) ?? { name: a.buyer_name, count: 0, financed: 0, invoiced: 0, active: 0 };
      cur.count++;
      cur.financed += Number(a.financing_amount);
      cur.invoiced += Number(a.invoice_amount);
      if (!["Closed", "Settlement Completed"].includes(a.current_stage as string)) cur.active++;
      grouped.set(a.buyer_name, cur);
    });
    return Array.from(grouped.values()).sort((a, b) => b.financed - a.financed);
  }, [ars]);

  const totalFinanced = buyers.reduce((s, b) => s + b.financed, 0);
  const avgReliability = buyers.length
    ? Math.round(buyers.reduce((s, b) => s + quickProfile(b.name).reliability, 0) / buyers.length)
    : 0;

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Counterparty Intelligence"
        title="Buyer Profiles"
        subtitle="Verified buyer identities, payment reliability, and dispute history across your receivables."
      />

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Total Buyers" value={String(buyers.length)} hint="across all receivables" icon={<Users className="size-4" />} />
        <KpiCard label="Verified" value={String(buyers.length)} hint="KYB / AML cleared" icon={<BadgeCheck className="size-4" />} />
        <KpiCard label="Avg Reliability" value={`${avgReliability}%`} hint="weighted across buyers" icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Financed Volume" value={fmt(totalFinanced)} hint="lifetime" icon={<ShieldCheck className="size-4" />} />
      </div>

      <SectionCard title="Your Buyers" description="Click a buyer to inspect their verification status, payment history, and prior financing.">
        {isLoading ? (
          <div className="text-sm text-muted-foreground py-6">Loading buyers…</div>
        ) : buyers.length === 0 ? (
          <div className="text-sm text-muted-foreground py-6 italic">No buyers yet — submit a receivable to begin.</div>
        ) : (
          <ul className="divide-y">
            {buyers.map(b => {
              const p = quickProfile(b.name);
              const riskTone = p.riskScore <= 25 ? "text-success" : p.riskScore <= 40 ? "text-warning-foreground" : "text-destructive";
              const riskLabel = p.riskScore <= 25 ? "Low" : p.riskScore <= 40 ? "Medium" : "High";
              return (
                <li key={b.name}>
                  <Link to="/financer/buyers/$buyer" params={{ buyer: encodeURIComponent(b.name) }}
                    className="flex items-center justify-between gap-3 py-3 hover:bg-muted/30 -mx-2 px-2 rounded-md transition">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="size-10 rounded-lg bg-card-muted grid place-items-center shrink-0">
                        <Building2 className="size-4 text-primary" />
                      </span>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <div className="font-semibold truncate">{b.name}</div>
                          <BadgeCheck className="size-3.5 text-success" />
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {p.sector} · {p.jurisdiction} · Credit {p.rating}
                        </div>
                      </div>
                    </div>
                    <div className="hidden sm:flex items-center gap-6 text-xs shrink-0">
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Risk</div>
                        <div className={`font-bold ${riskTone}`}>{p.riskScore} · {riskLabel}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Reliability</div>
                        <div className="font-semibold">{p.reliability}%</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Financed</div>
                        <div className="font-semibold">{fmt(b.financed)}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Active</div>
                        <div className="font-semibold">{b.active} / {b.count}</div>
                      </div>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground shrink-0" />
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </SectionCard>

      <div className="mt-6 rounded-xl border bg-muted/20 p-4 text-xs text-muted-foreground flex items-center gap-2">
        <AlertTriangle className="size-3.5 shrink-0" />
        Buyer profiles surface verification status and historical performance — they influence financier review speed and approval likelihood.
      </div>

      <span className="hidden" onClick={() => navigate({ to: "/merchant/buyers" })} />
    </div>
  );
}
