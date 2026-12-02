import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Building2,
  Coins,
  Landmark,
  ShieldCheck,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { InvestorInvoicesTable, PositionsTable } from "@/components/investor-ui";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import { useBankAccount, useInvestorPortfolio, usePoolList } from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/dashboard")({
  component: InvestorDashboard,
});

function InvestorDashboard() {
  const investorId = useSession()?.userId ?? "";
  const { data: portfolio, isLoading } = useInvestorPortfolio(investorId);
  const { data: bank, isLoading: bankLoading } = useBankAccount(investorId);
  const { data: pools = [] } = usePoolList();

  const totals = portfolio?.totals ?? {
    deposited: 0,
    current_value: 0,
    earned_yield: 0,
    wallet_balance: 0,
  };
  const positions = portfolio?.positions ?? [];
  const invoices = portfolio?.invoices ?? [];
  const openPools = pools.filter((p) => p.status === "Open").length;
  // Two ways to fund deposits: a bank account, or the investor's own wallet.
  const hasBank = !!bank?.account;
  const hasWallet = !!portfolio?.wallet?.connected_at;
  const fundingLabel =
    hasBank && hasWallet
      ? "Bank + wallet"
      : hasBank
        ? "Bank account"
        : hasWallet
          ? "Crypto wallet"
          : "Not set up";
  const needsFunding =
    !!investorId && !isLoading && !bankLoading && !hasBank && !hasWallet && positions.length === 0;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Investor Dashboard"
        subtitle="Your capital in cargo-linked receivables pools."
        actions={
          <Button asChild className="bg-brand-gradient text-white">
            <Link to="/investor/pools">
              <Landmark className="size-4 mr-1.5" /> Browse pools
            </Link>
          </Button>
        }
      />

      <div className="-mt-5 mb-6 flex items-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5 text-success" />
        Approved investor · onboarding verified by the pool manager
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard
          label="Funding"
          value={fundingLabel}
          hint={
            hasWallet
              ? `${formatUsd(totals.wallet_balance)} USDC in your wallet`
              : hasBank
                ? "Deposits are paid in USD"
                : "Connect a bank or a wallet"
          }
          icon={<Wallet className="size-4" />}
        />
        <KpiCard
          label="Invested"
          value={formatUsd(totals.current_value)}
          hint="Current value across pools"
          icon={<Coins className="size-4" />}
        />
        <KpiCard
          label="Yield earned"
          value={formatUsd(totals.earned_yield, 2)}
          hint="Since first deposit"
          icon={<TrendingUp className="size-4" />}
        />
        <KpiCard
          label="Active pools"
          value={String(positions.length)}
          hint={`${openPools} pools open`}
          icon={<Landmark className="size-4" />}
        />
      </div>

      {needsFunding && (
        <div className="mb-8 rounded-2xl border bg-card shadow-soft p-5 flex flex-col sm:flex-row sm:items-center gap-4">
          <div className="size-10 rounded-xl bg-brand-gradient grid place-items-center text-white shrink-0">
            <Building2 className="size-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="font-semibold">Set up funding to start investing</div>
            <p className="text-sm text-muted-foreground">
              Connect a bank account to pay in USD, or your own crypto wallet to pay in USDC.
            </p>
          </div>
          <Button asChild className="bg-brand-gradient text-white shrink-0">
            <Link to="/investor/funding">
              Set up funding <ArrowRight className="size-4 ml-1.5" />
            </Link>
          </Button>
        </div>
      )}

      <div className="space-y-6">
        <SectionCard title="My pools">
          <PositionsTable positions={positions} />
        </SectionCard>

        <SectionCard
          title="Invoices my capital is funding"
          description="Receivables financed by the pools you are in."
          action={
            <Button asChild size="sm" variant="outline">
              <Link to="/investor/portfolio">View all</Link>
            </Button>
          }
        >
          <InvestorInvoicesTable invoices={invoices} pageSize={5} />
        </SectionCard>
      </div>
    </div>
  );
}
