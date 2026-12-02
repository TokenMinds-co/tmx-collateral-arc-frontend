import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { poolInvoiceColumns, poolInvoiceRows, shortHash } from "@/components/investor-ui";
import { formatUsd } from "@/lib/utils";
import { usePool } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/pools/$poolId")({
  component: FinancerPoolDetail,
});

function FinancerPoolDetail() {
  const { poolId } = Route.useParams(); // holds the pool number, e.g. "POOL-6001"
  const navigate = useNavigate();
  const { data, isLoading } = usePool(poolId);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data?.pool) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Pool {poolId} not found</h2>
          <Link to="/financer/pools" className="text-primary text-sm mt-2 inline-block">
            Back to pools
          </Link>
        </div>
      </div>
    );
  }

  const { pool, investors, invoices, transactions } = data;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Link
        to="/financer/pools"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="size-4 mr-1" /> All pools
      </Link>

      <PageHeader
        eyebrow={pool.pool_number}
        title={pool.name}
        subtitle={pool.description ?? undefined}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard
          label="Pool size"
          value={formatUsd(pool.nav)}
          hint={`Maximum ${formatUsd(pool.max_size)}`}
        />
        <KpiCard
          label="Deployed in invoices"
          value={formatUsd(pool.deployed_capital)}
          hint={`${pool.utilization_pct}% utilization`}
        />
        <KpiCard
          label="Idle liquidity"
          value={formatUsd(pool.available_liquidity)}
          hint="Available to fund invoices"
        />
        <KpiCard
          label="Yield paid to investors"
          value={formatUsd(pool.total_yield_paid, 2)}
          hint={`Share price ${Number(pool.share_price).toFixed(4)}`}
        />
      </div>

      <div className="space-y-6">
        <SectionCard
          title="Investors"
          description="Approved investors and their share of the pool."
        >
          <DataTable
            data={investors}
            searchKeys={["company_name", "email"]}
            empty="No investors yet."
            columns={[
              { key: "company_name", header: "Investor" },
              { key: "email", header: "Email" },
              {
                key: "deposited_amount",
                header: "Deposited",
                render: (r) => formatUsd(r.deposited_amount, 2),
                sortValue: (r) => r.deposited_amount,
              },
              {
                key: "current_value",
                header: "Current value",
                render: (r) => formatUsd(r.current_value, 2),
                sortValue: (r) => r.current_value,
              },
              {
                key: "earned_yield",
                header: "Yield earned",
                render: (r) => formatUsd(r.earned_yield, 2),
                sortValue: (r) => r.earned_yield,
              },
              { key: "share_pct", header: "Share", render: (r) => `${r.share_pct}%` },
            ]}
          />
        </SectionCard>

        <SectionCard
          title="Funded invoices"
          description="Invoices you approved and funded from this pool."
        >
          <DataTable
            data={poolInvoiceRows(invoices)}
            searchKeys={["invoice", "buyer", "commodity"]}
            empty="No invoices funded yet."
            onRowClick={(r) => {
              if (r.invoice !== "—")
                navigate({ to: "/financer/pipeline/$arId", params: { arId: r.invoice } });
            }}
            columns={poolInvoiceColumns}
          />
        </SectionCard>

        <SectionCard title="Pool activity">
          <DataTable
            data={transactions}
            searchKeys={["tx_number", "tx_type"]}
            empty="No activity yet."
            columns={[
              { key: "tx_number", header: "Reference" },
              { key: "tx_type", header: "Type" },
              {
                key: "amount",
                header: "Amount",
                render: (t) => formatUsd(t.amount, 2),
                sortValue: (t) => Number(t.amount),
              },
              {
                key: "created_at",
                header: "Date",
                render: (t) => new Date(t.created_at).toLocaleString(),
                sortValue: (t) => t.created_at,
              },
              {
                key: "tx_hash",
                header: "Tx hash",
                render: (t) => <span className="font-mono text-xs">{shortHash(t.tx_hash)}</span>,
              },
            ]}
          />
        </SectionCard>
      </div>
    </div>
  );
}
