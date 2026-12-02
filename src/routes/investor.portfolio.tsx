import { createFileRoute } from "@tanstack/react-router";
import { Coins, PiggyBank, TrendingUp } from "lucide-react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { InvestorInvoicesTable, PositionsTable } from "@/components/investor-ui";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { useInvestorPortfolio } from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/portfolio")({
  component: InvestorPortfolio,
});

function InvestorPortfolio() {
  const investorId = useSession()?.userId ?? "";
  const { data: portfolio } = useInvestorPortfolio(investorId);
  const totals = portfolio?.totals ?? {
    deposited: 0,
    current_value: 0,
    earned_yield: 0,
    wallet_balance: 0,
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Portfolio"
        subtitle="Your positions and the invoices your capital is funding."
      />

      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <KpiCard
          label="Deposited"
          value={formatUsd(totals.deposited)}
          hint="Net principal in pools"
          icon={<PiggyBank className="size-4" />}
        />
        <KpiCard
          label="Current value"
          value={formatUsd(totals.current_value, 2)}
          hint="Including yield"
          icon={<Coins className="size-4" />}
        />
        <KpiCard
          label="Yield earned"
          value={formatUsd(totals.earned_yield, 2)}
          hint="Since first deposit"
          icon={<TrendingUp className="size-4" />}
        />
      </div>

      <div className="space-y-6">
        <SectionCard title="Positions">
          <PositionsTable positions={portfolio?.positions ?? []} />
        </SectionCard>
        <SectionCard
          title="Funded invoices"
          description="Your exposure is your share of each invoice the pool financed."
        >
          <InvestorInvoicesTable invoices={portfolio?.invoices ?? []} />
        </SectionCard>
      </div>
    </div>
  );
}
