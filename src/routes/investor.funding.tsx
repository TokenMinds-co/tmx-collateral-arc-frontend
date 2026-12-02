import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Building2, RefreshCw, Wallet } from "lucide-react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FactRow, shortHash } from "@/components/investor-ui";
import {
  ConnectWalletCard,
  ConnectedWalletCard,
  CopyButton,
  DisconnectDialog,
  HowItWorks,
  LinkBankForm,
  LinkedBankCard,
  type MoneyMethod,
} from "@/components/money-methods";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import {
  useBankAccount,
  useInvestorPortfolio,
  type BankAccountRow,
  type TxRow,
} from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/funding")({
  component: InvestorFunding,
});

// Two ways to fund a pool, one tab each: a bank account (USD, converted to
// USDC on the way in and out) or the investor's own crypto wallet (USDC).
// The platform does not hold a wallet for the investor.
function InvestorFunding() {
  const investorId = useSession()?.userId ?? "";
  const { data: bank, isLoading: bankLoading } = useBankAccount(investorId);
  const { data: portfolio, isLoading: portfolioLoading } = useInvestorPortfolio(investorId);

  const [tab, setTab] = useState<MoneyMethod>("bank");
  const [confirm, setConfirm] = useState<MoneyMethod | null>(null);

  const account = bank?.account ?? null;
  // The investor's own wallet counts only while it is connected.
  const wallet = portfolio?.wallet?.connected_at ? portfolio.wallet : null;
  const walletBalance = Number(wallet?.balance ?? 0);
  const bankTransfers = (portfolio?.transactions ?? []).filter((t) => t.tx_type.startsWith("Bank"));
  const loading = !investorId || bankLoading || portfolioLoading;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Bank & Funding"
        subtitle="Fund your pool deposits from a bank account or from your own crypto wallet."
      />

      {loading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
            <KpiCard
              label="Bank account"
              value={account ? account.bank_name : "Not connected"}
              hint={account ? `Account ending ${account.account_last4}` : "Pay and get paid in USD"}
              icon={<Building2 className="size-4" />}
            />
            <KpiCard
              label="Crypto wallet"
              value={wallet ? shortHash(wallet.wallet_address) : "Not connected"}
              hint={
                wallet
                  ? `${formatUsd(walletBalance, 2)} USDC available`
                  : "Pay and get paid in USDC"
              }
              icon={<Wallet className="size-4" />}
            />
            <KpiCard
              label="Conversion"
              value="1 USD = 1 USDC"
              hint="Automatic on bank payments"
              icon={<RefreshCw className="size-4" />}
            />
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3.5 shadow-soft">
            <p className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">Ready to invest?</span> Open a pool,
              click Deposit, and choose bank or wallet.
            </p>
            <Button asChild size="sm" className="bg-brand-gradient text-white">
              <Link to="/investor/pools">
                Deposit into a pool <ArrowRight className="size-3.5 ml-1.5" />
              </Link>
            </Button>
          </div>

          <Tabs value={tab} onValueChange={(v) => setTab(v as MoneyMethod)}>
            <TabsList className="mb-4">
              <TabsTrigger value="bank">
                <Building2 className="size-4 mr-1.5" /> Bank account
              </TabsTrigger>
              <TabsTrigger value="wallet">
                <Wallet className="size-4 mr-1.5" /> Crypto wallet
              </TabsTrigger>
            </TabsList>

            <TabsContent value="bank">
              <BankTab
                investorId={investorId}
                account={account}
                transfers={bankTransfers}
                onDisconnect={() => setConfirm("bank")}
              />
            </TabsContent>

            <TabsContent value="wallet">
              <div className="grid gap-6 lg:grid-cols-3">
                {wallet ? (
                  <ConnectedWalletCard
                    wallet={wallet}
                    onDisconnect={() => setConfirm("wallet")}
                    className="lg:col-span-2"
                  />
                ) : (
                  <ConnectWalletCard
                    userId={investorId}
                    description="Pay in USDC from a wallet you control. You keep the keys. The platform never holds your wallet."
                    demoNote="Demo: this connects a test wallet that holds USDC. No real wallet is opened."
                    className="lg:col-span-2"
                  />
                )}
                <SectionCard title="How it works">
                  <HowItWorks
                    steps={[
                      "Connect the wallet that holds your USDC.",
                      "On a pool page, deposit USDC from this wallet. You approve each payment in your wallet.",
                      "When you withdraw, the USDC is sent back to this wallet.",
                    ]}
                  />
                </SectionCard>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      <DisconnectDialog
        userId={investorId}
        target={confirm}
        bank={account}
        wallet={wallet}
        note="Your pool positions are not affected."
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

function BankTab({
  investorId,
  account,
  transfers,
  onDisconnect,
}: {
  investorId: string;
  account: BankAccountRow | null;
  transfers: TxRow[];
  onDisconnect: () => void;
}) {
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        {!account ? (
          <LinkBankForm
            userId={investorId}
            description="We use it to receive your USD and to pay your withdrawals."
            className="lg:col-span-2"
          />
        ) : (
          <>
            <LinkedBankCard account={account} onDisconnect={onDisconnect} />

            <SectionCard
              title="Your funding account"
              description="A bank account in your name at the payment provider. USD you send here is converted to USDC."
            >
              <dl className="text-sm divide-y">
                <FactRow k="Bank" v={account.virtual_bank_name} />
                <FactRow
                  k="Account number"
                  v={account.virtual_account_number}
                  mono
                  action={
                    <CopyButton
                      value={account.virtual_account_number}
                      label="Copy account number"
                    />
                  }
                />
                <FactRow
                  k="Reference"
                  v={account.virtual_reference}
                  mono
                  action={<CopyButton value={account.virtual_reference} label="Copy reference" />}
                />
                <FactRow k="Currency" v="USD" />
              </dl>
            </SectionCard>
          </>
        )}

        <SectionCard title="How it works">
          <HowItWorks
            steps={[
              "Connect your bank account. You get a funding account at the payment provider.",
              "To deposit, send USD from your bank to the funding account.",
              "The provider converts it 1:1 to USDC and sends it straight into the pool you chose.",
              "To withdraw, the pool sends USDC to the provider. It is converted to USD and paid to your bank.",
            ]}
          />
        </SectionCard>
      </div>

      <SectionCard title="Bank transfers">
        <DataTable
          data={transfers}
          searchKeys={["tx_number", "tx_type"]}
          empty="No bank transfers yet."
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
              key: "status",
              header: "Status",
              render: (t) => <StatusBadge status={t.status} />,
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
  );
}
