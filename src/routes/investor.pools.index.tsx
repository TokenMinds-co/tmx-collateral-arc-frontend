import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { useInvestorPortfolio, usePoolList } from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/pools/")({
  component: InvestorPools,
});

function InvestorPools() {
  const investorId = useSession()?.userId ?? "";
  const { data: pools = [], isLoading } = usePoolList();
  const { data: portfolio } = useInvestorPortfolio(investorId);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Pools"
        subtitle="Choose a pool by target yield and lock period. The pool manager approves every invoice before it is funded."
      />

      {isLoading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : pools.length === 0 ? (
        <div className="rounded-2xl border bg-card p-6 text-sm text-muted-foreground">
          No pools are open yet.
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {pools.map((pool) => {
            const mine = portfolio?.positions.find((p) => p.pool.id === pool.id);
            return (
              <Link
                key={pool.id}
                to="/investor/pools/$poolId"
                params={{ poolId: pool.pool_number }}
                className="rounded-2xl border bg-card shadow-soft p-6 hover:shadow-elevated transition block space-y-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {pool.pool_number}
                    </div>
                    <div className="font-semibold text-lg leading-tight">{pool.name}</div>
                  </div>
                  <StatusBadge status={pool.status} />
                </div>
                {pool.description && (
                  <p className="text-sm text-muted-foreground">{pool.description}</p>
                )}

                <div className="grid grid-cols-3 gap-3 text-sm">
                  <Fact label="Target APY" value={`${pool.target_apy}%`} />
                  <Fact label="Lock period" value={`${pool.lock_days} days`} />
                  <Fact
                    label="Pool size"
                    value={formatUsd(pool.nav)}
                    sub={`of ${formatUsd(pool.max_size)}`}
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="text-muted-foreground">Deployed in invoices</span>
                    <span className="font-medium">{pool.utilization_pct}%</span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full bg-brand-gradient"
                      style={{ width: `${Math.min(100, pool.utilization_pct)}%` }}
                    />
                  </div>
                </div>

                <div className="text-xs text-muted-foreground">
                  Idle liquidity {formatUsd(pool.available_liquidity)} · {pool.investor_count}{" "}
                  investors · {pool.active_invoice_count} active invoices
                </div>

                {mine && (
                  <div className="text-sm font-medium text-primary">
                    Your position: {formatUsd(mine.current_value, 2)}
                  </div>
                )}
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Fact({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="min-w-0">
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="font-semibold tabular-nums">{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}
