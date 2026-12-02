import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowRight, Building2, CheckCircle2, Loader2, Send, Wallet } from "lucide-react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { shortHash } from "@/components/investor-ui";
import {
  BankAccountsCard,
  ConnectWalletCard,
  ConnectedWalletCard,
  DisconnectDialog,
  HowItWorks,
  type DisconnectTarget,
  type MoneyMethod,
} from "@/components/money-methods";
import { useSession } from "@/lib/auth";
import { errorMessage } from "@/lib/utils";
import { payoutLabel, useMoneySetup, useSetPayoutMethod } from "@/lib/ar-queries";

export const Route = createFileRoute("/merchant/payouts")({
  component: MerchantPayouts,
});

// How the seller is paid, one tab each: bank accounts (the USDC is converted
// to USD by the payment provider) or the seller's own crypto wallet (USDC).
// The platform does not hold a wallet for the seller.
//
// The seller picks where each invoice is paid when submitting it, and both
// payments of that invoice go there. What is set here is the default offered
// for a new invoice. An account that an open invoice still uses cannot be
// removed.
function MerchantPayouts() {
  const merchantId = useSession()?.userId ?? "";
  const { data: setup, isLoading } = useMoneySetup(merchantId);
  const setMethod = useSetPayoutMethod();

  const [tab, setTab] = useState<MoneyMethod>("bank");
  const [confirm, setConfirm] = useState<DisconnectTarget>(null);

  const banks = setup?.banks ?? [];
  const wallet = setup?.wallet ?? null;
  const method = setup?.method ?? null;
  const label = payoutLabel(setup);

  async function choosePayout(next: MoneyMethod) {
    try {
      await setMethod.mutateAsync({ userId: merchantId, method: next });
      toast.success(
        next === "bank"
          ? "New invoices are paid to your bank account"
          : "New invoices are paid to your wallet",
      );
    } catch (err) {
      toast.error(errorMessage(err, "Could not change the payout method"));
    }
  }

  /** In use as the default for new invoices, or a button to switch to it. */
  function payoutControl(target: MoneyMethod) {
    return (
      <div className="mt-4 pt-4 border-t">
        {method === target ? (
          <div className="flex items-center gap-2 text-sm font-medium text-success">
            <CheckCircle2 className="size-4" /> Default for new invoices
          </div>
        ) : (
          <Button
            size="sm"
            variant="outline"
            onClick={() => choosePayout(target)}
            disabled={setMethod.isPending}
          >
            {setMethod.isPending ? (
              <Loader2 className="size-3.5 mr-1.5 animate-spin" />
            ) : (
              <Send className="size-3.5 mr-1.5" />
            )}
            {target === "bank" ? "Pay new invoices to my bank" : "Pay new invoices to this wallet"}
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Bank & Payouts"
        subtitle="Choose how you are paid: to a bank account in USD, or to your own crypto wallet in USDC."
      />

      {!merchantId || isLoading ? (
        <div className="text-sm text-muted-foreground">Loading…</div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 mb-6">
            <KpiCard
              label="New invoices are paid to"
              value={
                method === "bank"
                  ? "Bank account"
                  : method === "wallet"
                    ? "Crypto wallet"
                    : "Not set up"
              }
              hint={label ?? "Connect a bank account or a wallet"}
              icon={<Send className="size-4" />}
            />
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
                  ? "Get paid in USD"
                  : `Default: ${banks[0].bank_name} •••• ${banks[0].account_last4}`
              }
              icon={<Building2 className="size-4" />}
            />
            <KpiCard
              label="Crypto wallet"
              value={wallet ? shortHash(wallet.wallet_address) : "Not connected"}
              hint={wallet ? wallet.network : "Get paid in USDC"}
              icon={<Wallet className="size-4" />}
            />
          </div>

          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3.5 shadow-soft">
            <p className="text-sm text-muted-foreground">
              {method ? (
                <>
                  <span className="font-medium text-foreground">You are ready.</span> You choose
                  where each invoice is paid when you submit it, and both payments go there.
                </>
              ) : (
                <>
                  <span className="font-medium text-foreground">Set this up first.</span> You need a
                  bank account or a wallet before you can submit an invoice.
                </>
              )}
            </p>
            {method && (
              <Button asChild size="sm" className="bg-brand-gradient text-white">
                <Link to="/merchant/receivables">
                  Add a receivable <ArrowRight className="size-3.5 ml-1.5" />
                </Link>
              </Button>
            )}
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
              <div className="grid gap-6 lg:grid-cols-3">
                <BankAccountsCard
                  userId={merchantId}
                  accounts={banks}
                  formDescription="We pay your invoices to this account in USD."
                  defaultHint="An invoice keeps the account it was submitted with."
                  onRemove={(account) => setConfirm({ type: "bank", account })}
                  footer={payoutControl("bank")}
                  className="lg:col-span-2"
                />
                <SectionCard title="How it works">
                  <HowItWorks
                    steps={[
                      "Connect the bank accounts you want to be paid to.",
                      "When you submit an invoice, you choose the account. Both payments go there.",
                      "The pool sends USDC to the payment provider, which converts it 1:1 to USD and pays your account.",
                      "An account can be removed once no open invoice uses it.",
                    ]}
                  />
                </SectionCard>
              </div>
            </TabsContent>

            <TabsContent value="wallet">
              <div className="grid gap-6 lg:grid-cols-3">
                {wallet ? (
                  <ConnectedWalletCard
                    wallet={wallet}
                    usage={setup?.wallet_in_use}
                    onDisconnect={() => setConfirm({ type: "wallet" })}
                    footer={payoutControl("wallet")}
                    className="lg:col-span-2"
                  />
                ) : (
                  <ConnectWalletCard
                    userId={merchantId}
                    description="Get paid in USDC to a wallet you control. You keep the keys. The platform never holds your wallet."
                    demoNote="Demo: this connects a test wallet. No real wallet is opened."
                    className="lg:col-span-2"
                  />
                )}
                <SectionCard title="How it works">
                  <HowItWorks
                    steps={[
                      "Connect the wallet you want to be paid to.",
                      "When you submit an invoice, you can choose this wallet. Both payments are sent to it in USDC.",
                      "It can be disconnected once no open invoice uses it.",
                    ]}
                  />
                </SectionCard>
              </div>
            </TabsContent>
          </Tabs>
        </>
      )}

      <DisconnectDialog
        userId={merchantId}
        target={confirm}
        wallet={wallet}
        note="Payments you already received are not affected."
        onClose={() => setConfirm(null)}
      />
    </div>
  );
}
