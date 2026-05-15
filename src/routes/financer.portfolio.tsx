import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, KpiCard } from "@/components/portal-shell";
import { financerMerchants, buyerProfiles } from "@/lib/mock-data";

export const Route = createFileRoute("/financer/portfolio")({
  component: Portfolio,
});

function Portfolio() {
  const maxM = Math.max(...financerMerchants.map(m => m.exposure));
  const maxB = Math.max(...buyerProfiles.map(b => b.exposure));

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Portfolio Monitoring" subtitle="Live exposure, repayment health, and concentration." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Financed Volume" value="$12.8M" hint="YTD" />
        <KpiCard label="Overdue Financing" value="$420K" hint="3.3% of book" />
        <KpiCard label="Avg Tenor" value="62 days" />
        <KpiCard label="Active Merchants" value="38" />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        <ChartCard title="Exposure by Merchant">
          {financerMerchants.map(m => (
            <Bar key={m.name} label={m.name} value={m.exposure} max={maxM} />
          ))}
        </ChartCard>
        <ChartCard title="Exposure by Buyer">
          {buyerProfiles.map(b => (
            <Bar key={b.name} label={b.name} value={b.exposure} max={maxB} />
          ))}
        </ChartCard>
      </div>

      <ChartCard title="Repayment Health">
        <div className="grid grid-cols-3 gap-4 text-center">
          <Health label="On Time" pct={88} tone="bg-success" />
          <Health label="Late (<30d)" pct={9} tone="bg-warning" />
          <Health label="Overdue" pct={3} tone="bg-destructive" />
        </div>
      </ChartCard>
    </div>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border bg-card shadow-soft p-6">
      <h3 className="font-semibold mb-4">{title}</h3>
      <div className="space-y-3">{children}</div>
    </div>
  );
}

function Bar({ label, value, max }: { label: string; value: number; max: number }) {
  const pct = (value / max) * 100;
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-foreground/80">{label}</span>
        <span className="text-muted-foreground">${(value/1000).toFixed(0)}K</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className="h-full bg-brand-gradient" style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

function Health({ label, pct, tone }: { label: string; pct: number; tone: string }) {
  return (
    <div className="rounded-xl border p-4 bg-card-muted/40">
      <div className={`mx-auto size-16 rounded-full ${tone} grid place-items-center text-white font-bold`}>{pct}%</div>
      <div className="mt-2 text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
