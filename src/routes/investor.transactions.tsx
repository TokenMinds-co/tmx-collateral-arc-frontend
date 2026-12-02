import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, SectionCard } from "@/components/portal-shell";
import { InvestorTransactionsTable } from "@/components/investor-ui";
import { useSession } from "@/lib/auth";
import { useInvestorPortfolio } from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/transactions")({
  component: InvestorTransactions,
});

function InvestorTransactions() {
  const investorId = useSession()?.userId ?? "";
  const { data: portfolio } = useInvestorPortfolio(investorId);

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Transactions" subtitle="Bank transfers, pool deposits and withdrawals." />
      <SectionCard title="All activity">
        <InvestorTransactionsTable transactions={portfolio?.transactions ?? []} />
      </SectionCard>
    </div>
  );
}
