import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowRight, Building2, RefreshCw, Wallet } from "lucide-react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { FactRow, shortHash } from "@/components/investor-ui";
import {
  BankAccountsCard,
  ConnectWalletCard,
  ConnectedWalletCard,
  CopyButton,
  DisconnectDialog,
  HowItWorks,
  type DisconnectTarget,
  type MoneyMethod,
} from "@/components/money-methods";
import { useSession } from "@/lib/auth";
import { formatUsd } from "@/lib/utils";
import {
  useInvestorPortfolio,
  useMoneySetup,
  type BankAccountRow,
  type TxRow,
} from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/funding")({
  component: InvestorFunding,
});

// Two ways to fund a pool, one tab each: bank accounts (USD, converted to
// USDC on the way in and out) or the investor's own crypto wallet (USDC).
// The platform does not hold a wallet for the investor. Money in a pool goes
// back to the account it came from, so an account that still has money in a
// pool cannot be removed.
function InvestorFunding() {
  const investorId = useSession()?.userId ?? "";
  const { data: setup, isLoading: setupLoading } = useMoneySetup(investorId);
  const { data: portfolio } = useInvestorPortfolio(investorId);

  const [tab, setTab] = useState<MoneyMethod>("bank");
  const [confirm, setConfirm] = useState<DisconnectTarget>(null);

  const banks = setup?.banks ?? [];
  const wallet = setup?.wallet ?? null;
  const walletBalance = Number(wallet?.balance ?? 0);
  const bankTransfers = (portfolio?.transactions ?? []).filter((t) => t.tx_type.startsWith("Bank"));

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Bank & Funding"
        subtitle="Fund your pool deposits from a bank account or from your own crypto wallet."
      />

      {!investorId || setupLoading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
            <KpiCard
              label="Bank accounts"
              value={
                banks.length === 0
                  ? "Not connected"
                  : banks.length === 1
                    ? banks[0].bank_name
                    : `${banks.length} connected`
              }
              hint={
                banks.length === 0
                  ? "Pay and get paid in USD"
                  : `Default: ${banks[0].bank_name} •••• ${banks[0].account_last4}`
              }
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
              <span className="font-medium text-foreground">Ready to invest?</span> Open a pool and
              click Deposit. Withdrawals go back to the account the money came from.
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
                banks={banks}
                transfers={bankTransfers}
                onRemove={(account) => setConfirm({ type: "bank", account })}
              />
            </TabsContent>

            <TabsContent value="wallet">
              <div className="grid gap-6 lg:grid-cols-3">
                {wallet ? (
                  <ConnectedWalletCard
                    wallet={wallet}
                    usage={setup?.wallet_in_use}
                    onDisconnect={() => setConfirm({ type: "wallet" })}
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
        wallet={wallet}
        note="Your pool positions are not affected."
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}

function BankTab({
  investorId,
  banks,
  transfers,
  onRemove,
}: {
  investorId: string;
  banks: BankAccountRow[];
  transfers: TxRow[];
  onRemove: (account: BankAccountRow) => void;
}) {
  // The funding account at the provider belongs to the investor, so every
  // bank account shows the same one.
  const funding = banks[0] ?? null;
  return (
    <div className="space-y-6">
      <div className="grid gap-6 lg:grid-cols-3">
        <BankAccountsCard
          userId={investorId}
          accounts={banks}
          formDescription="We use it to receive your USD and to pay your withdrawals."
          defaultHint="You choose the account each time you start a pool deposit."
          onRemove={onRemove}
          className="lg:col-span-2"
        />

        <div className="space-y-6">
          {funding && (
            <SectionCard
              title="Your funding account"
              description="A bank account in your name at the payment provider. USD you send here is converted to USDC."
            >
              <dl className="text-sm divide-y">
                <FactRow k="Bank" v={funding.virtual_bank_name} />
                <FactRow
                  k="Account number"
                  v={funding.virtual_account_number}
                  mono
                  action={
                    <CopyButton
                      value={funding.virtual_account_number}
                      label="Copy account number"
                    />
                  }
                />
                <FactRow
                  k="Reference"
                  v={funding.virtual_reference}
                  mono
                  action={<CopyButton value={funding.virtual_reference} label="Copy reference" />}
                />
                <FactRow k="Currency" v="USD" />
              </dl>
            </SectionCard>
          )}

          <SectionCard title="How it works">
            <HowItWorks
              steps={[
                "Connect a bank account. You get a funding account at the payment provider.",
                "To deposit, send USD from your bank to the funding account.",
                "The provider converts it 1:1 to USDC and sends it straight into the pool you chose.",
                "To withdraw, the pool sends USDC to the provider. It is converted to USD and paid back to the same bank account.",
              ]}
            />
          </SectionCard>
        </div>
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
