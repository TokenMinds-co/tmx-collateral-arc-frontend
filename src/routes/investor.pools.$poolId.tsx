import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { ArrowDownToLine, ArrowLeft, ArrowUpFromLine, Lock } from "lucide-react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { BlockchainProgress } from "@/components/blockchain-progress";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  FactRow,
  minDelay,
  parseAmount,
  poolInvoiceColumns,
  poolInvoiceRows,
} from "@/components/investor-ui";
import { useSession } from "@/lib/auth";
import { errorMessage, formatUsd } from "@/lib/utils";
import {
  useBankAccount,
  useInvestorPortfolio,
  usePool,
  usePoolDeposit,
  usePoolWithdraw,
} from "@/lib/ar-queries";

export const Route = createFileRoute("/investor/pools/$poolId")({
  component: InvestorPoolDetail,
});

const STEPS = {
  deposit: [
    "Approving USDC spend",
    "Depositing into pool contract",
    "Minting pool shares",
    "Confirming on-chain",
  ],
  withdraw: ["Burning pool shares", "Releasing USDC from pool contract", "Confirming on-chain"],
};
// A bank deposit, as a fiat-to-stablecoin provider handles it: the USD lands
// in the investor's funding account, is converted, and the USDC is sent
// straight to the pool. No wallet approval is involved.
const BANK_DEPOSIT_STEPS = [
  "USD received at your funding account",
  "Provider converts USD to USDC",
  "USDC sent to the pool contract",
  "Minting pool shares",
  "Confirming on-chain",
];
// Shown after the withdraw steps when the payout goes to the bank account.
const BANK_PAYOUT_STEPS = ["Provider converts USDC to USD", "USD paid to your bank account"];
const BANK_TRANSFER_LIMIT = 1_000_000;

/** Where a deposit comes from, or a withdrawal goes to. */
type Method = "bank" | "wallet";

function InvestorPoolDetail() {
  const { poolId } = Route.useParams(); // holds the pool number, e.g. "POOL-6001"
  const investorId = useSession()?.userId ?? "";
  const { data, isLoading } = usePool(poolId);
  const { data: portfolio } = useInvestorPortfolio(investorId);
  const { data: bank } = useBankAccount(investorId);
  const deposit = usePoolDeposit();
  const withdraw = usePoolWithdraw();

  const [dialog, setDialog] = useState<null | "deposit" | "withdraw">(null);
  const [chosenMethod, setMethod] = useState<Method>("bank");
  const [chosenBankId, setBankId] = useState("");
  const [amount, setAmount] = useState("");
  const [processing, setProcessing] = useState(false);

  if (isLoading) return <div className="p-8 text-sm text-muted-foreground">Loading…</div>;
  if (!data?.pool) {
    return (
      <div className="p-8">
        <div className="rounded-2xl border bg-card p-6 max-w-xl">
          <h2 className="text-xl font-semibold">Pool {poolId} not found</h2>
          <Link to="/investor/pools" className="text-primary text-sm mt-2 inline-block">
            Back to pools
          </Link>
        </div>
      </div>
    );
  }

  const { pool, invoices } = data;
  const mine = portfolio?.positions.find((p) => p.pool.id === pool.id);
  // The investor's own crypto wallet counts only while it is connected.
  const wallet = portfolio?.wallet?.connected_at ? portfolio.wallet : null;
  const walletBalance = Number(wallet?.balance ?? 0);
  const myValue = Number(mine?.current_value ?? 0);
  const bankAccounts = bank?.accounts ?? [];
  // A position that already holds money keeps the account it came from:
  // more deposits come from it and withdrawals go back to it.
  const fixed = mine?.funding_method ?? null;
  const method: Method = fixed ?? chosenMethod;
  const bankAccount =
    (fixed
      ? bankAccounts.find((a) => a.id === mine?.funding_bank_account_id)
      : bankAccounts.find((a) => a.id === chosenBankId)) ??
    bankAccounts[0] ??
    null;
  const canUse: Record<Method, boolean> = { bank: bankAccount !== null, wallet: wallet !== null };
  const hasMethod = canUse.bank || canUse.wallet;
  const viaBank = method === "bank";
  const room = Math.max(0, pool.max_size - pool.nav);
  const maxDeposit = viaBank ? Math.min(room, BANK_TRANSFER_LIMIT) : Math.min(walletBalance, room);
  const maxWithdraw = Math.min(
    myValue,
    pool.available_liquidity,
    viaBank ? BANK_TRANSFER_LIMIT : Infinity,
  );
  const limit = dialog === "withdraw" ? maxWithdraw : maxDeposit;
  const amt = parseAmount(amount);
  const invalid = !canUse[method] || amt <= 0 || amt > limit + 0.005;
  const steps =
    dialog === "withdraw"
      ? viaBank
        ? [...STEPS.withdraw, ...BANK_PAYOUT_STEPS]
        : STEPS.withdraw
      : viaBank
        ? BANK_DEPOSIT_STEPS
        : STEPS.deposit;
  const stepsMs = viaBank ? 5500 : 3500;

  function open(kind: "deposit" | "withdraw") {
    // Start on a method the investor has set up: the bank when there is one.
    setMethod(canUse.bank || !canUse.wallet ? "bank" : "wallet");
    setBankId(bankAccounts[0]?.id ?? "");
    setAmount("");
    setDialog(kind);
  }

  function close() {
    if (processing) return;
    setDialog(null);
    setAmount("");
  }

  async function submit() {
    if (!dialog || invalid) return;
    setProcessing(true);
    try {
      const input = { poolId: pool.id, investorId, amount: amt };
      if (dialog === "deposit") {
        await Promise.all([
          deposit.mutateAsync({
            ...input,
            fundingSource: method,
            bankAccountId: viaBank ? bankAccount?.id : undefined,
          }),
          minDelay(stepsMs),
        ]);
        toast.success(
          viaBank
            ? `${formatUsd(amt)} converted to USDC and deposited into ${pool.name}`
            : `${formatUsd(amt)} deposited into ${pool.name}`,
        );
      } else {
        await Promise.all([
          withdraw.mutateAsync({ ...input, payoutTo: method }),
          minDelay(stepsMs),
        ]);
        toast.success(
          viaBank
            ? `${formatUsd(amt)} converted to USD and sent to your bank account`
            : `${formatUsd(amt)} USDC sent to your wallet`,
        );
      }
      setDialog(null);
      setAmount("");
    } catch (e) {
      toast.error(errorMessage(e, "Transaction failed"));
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <Link
        to="/investor/pools"
        className="inline-flex items-center text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="size-4 mr-1" /> All pools
      </Link>

      <PageHeader
        eyebrow={pool.pool_number}
        title={pool.name}
        subtitle={pool.description ?? undefined}
        actions={
          <>
            <Button
              className="bg-brand-gradient text-white"
              onClick={() => open("deposit")}
              disabled={pool.status !== "Open"}
            >
              <ArrowDownToLine className="size-4 mr-1.5" /> Deposit
            </Button>
            <Button variant="outline" onClick={() => open("withdraw")} disabled={myValue <= 0}>
              <ArrowUpFromLine className="size-4 mr-1.5" /> Withdraw
            </Button>
          </>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard
          label="Target APY"
          value={`${pool.target_apy}%`}
          hint={`Lock period ${pool.lock_days} days`}
        />
        <KpiCard
          label="Pool size"
          value={formatUsd(pool.nav)}
          hint={`Maximum ${formatUsd(pool.max_size)}`}
        />
        <KpiCard
          label="Deployed in invoices"
          value={formatUsd(pool.deployed_capital)}
          hint={`${pool.utilization_pct}% of pool · ${formatUsd(pool.available_liquidity)} idle`}
        />
        <KpiCard
          label="Yield paid to pool"
          value={formatUsd(pool.total_yield_paid, 2)}
          hint={`Share price ${Number(pool.share_price).toFixed(4)}`}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard
            title="Invoices funded by this pool"
            description="Each invoice is reviewed and approved by the pool manager before funding."
          >
            <DataTable
              data={poolInvoiceRows(invoices)}
              searchKeys={["invoice", "buyer", "commodity"]}
              empty="No invoices funded yet."
              columns={poolInvoiceColumns}
            />
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="My position">
            {mine ? (
              <dl className="text-sm divide-y">
                <FactRow k="Deposited" v={formatUsd(mine.deposited_amount, 2)} />
                <FactRow k="Current value" v={formatUsd(mine.current_value, 2)} bold />
                <FactRow k="Yield earned" v={formatUsd(mine.earned_yield, 2)} />
                <FactRow k="Share of pool" v={`${mine.share_pct}%`} />
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">You have no deposit in this pool yet.</p>
            )}
          </SectionCard>

          <SectionCard title="Pool terms">
            <dl className="text-sm divide-y">
              <FactRow k="Currency" v={`${pool.stablecoin} · ${pool.network}`} />
              <FactRow k="Lock period" v={`${pool.lock_days} days`} />
              <FactRow k="Investors" v={String(pool.investor_count)} />
              <FactRow
                k="Pool contract"
                v={`${pool.contract_address.slice(0, 10)}…${pool.contract_address.slice(-6)}`}
                mono
              />
            </dl>
          </SectionCard>
        </div>
      </div>

      <Dialog open={dialog !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {dialog === "withdraw" ? "Withdraw from pool" : "Deposit into pool"}
            </DialogTitle>
            <DialogDescription>{pool.name}</DialogDescription>
          </DialogHeader>

          {processing && dialog ? (
            <BlockchainProgress
              active
              steps={steps}
              totalMs={stepsMs}
              meta={{ network: pool.network }}
            />
          ) : (
            <div className="space-y-3">
              <div className="space-y-1.5">
                <Label id="pool-method-label">
                  {dialog === "withdraw" ? "Send to" : "Pay from"}
                </Label>
                {fixed ? (
                  <div
                    id="pool-fixed-source"
                    className="flex items-start gap-2 rounded-lg border bg-muted/40 px-3 py-2.5 text-sm"
                  >
                    <Lock className="size-4 mt-0.5 shrink-0 text-muted-foreground" />
                    <div>
                      <div className="font-medium">
                        {mine?.funding_label ?? (viaBank ? "Bank account" : "Crypto wallet")}{" "}
                        {viaBank ? "(USD)" : "(USDC)"}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Your money in this pool came from here, so it goes in and out the same way.
                      </div>
                    </div>
                  </div>
                ) : (
                  <div
                    role="radiogroup"
                    aria-labelledby="pool-method-label"
                    className="grid grid-cols-2 gap-2"
                  >
                    <Button
                      type="button"
                      role="radio"
                      aria-checked={viaBank}
                      variant={viaBank ? "default" : "outline"}
                      onClick={() => setMethod("bank")}
                      disabled={!canUse.bank}
                    >
                      Bank account (USD)
                    </Button>
                    <Button
                      type="button"
                      role="radio"
                      aria-checked={!viaBank}
                      variant={!viaBank ? "default" : "outline"}
                      onClick={() => setMethod("wallet")}
                      disabled={!canUse.wallet}
                    >
                      Crypto wallet (USDC)
                    </Button>
                  </div>
                )}
                {!fixed && viaBank && dialog === "deposit" && bankAccounts.length > 1 && (
                  <select
                    id="pool-bank-account"
                    aria-label="Bank account to pay from"
                    value={bankAccount?.id ?? ""}
                    onChange={(e) => setBankId(e.target.value)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-2 text-sm"
                  >
                    {bankAccounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.bank_name} •••• {a.account_last4}
                        {a.is_default ? " (default)" : ""}
                      </option>
                    ))}
                  </select>
                )}
                {!hasMethod ? (
                  <p className="text-xs text-destructive">
                    Connect a bank account or a crypto wallet first.{" "}
                    <Link to="/investor/funding" className="font-medium underline">
                      Set up funding
                    </Link>
                  </p>
                ) : viaBank && bankAccount ? (
                  <div className="rounded-lg border bg-muted/40 p-3 text-xs text-muted-foreground space-y-1.5">
                    <div className="font-medium text-foreground">
                      {dialog === "withdraw"
                        ? "How a bank withdrawal works"
                        : "How a bank deposit works"}
                    </div>
                    {dialog === "withdraw" ? (
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>The USDC leaves the pool.</li>
                        <li>The payment provider converts it 1:1 to USD.</li>
                        <li>
                          The USD is paid to {bankAccount.bank_name} ••••{" "}
                          {bankAccount.account_last4}.
                        </li>
                      </ol>
                    ) : (
                      <ol className="list-decimal pl-4 space-y-1">
                        <li>
                          You send USD from {bankAccount.bank_name} •••• {bankAccount.account_last4}{" "}
                          to your funding account: {bankAccount.virtual_bank_name},{" "}
                          <span className="font-mono">{bankAccount.virtual_account_number}</span>,
                          reference{" "}
                          <span className="font-mono">{bankAccount.virtual_reference}</span>.
                        </li>
                        <li>The payment provider converts it 1:1 to USDC.</li>
                        <li>The USDC goes straight into this pool.</li>
                      </ol>
                    )}
                    <p>
                      Demo: the bank transfer is simulated when you click{" "}
                      {dialog === "withdraw" ? "Withdraw" : "Deposit"}.
                    </p>
                  </div>
                ) : wallet ? (
                  <p className="text-xs text-muted-foreground">
                    {dialog === "withdraw"
                      ? `USDC is sent to your wallet ${wallet.wallet_address.slice(0, 6)}…${wallet.wallet_address.slice(-4)}.`
                      : `USDC is paid from your wallet ${wallet.wallet_address.slice(0, 6)}…${wallet.wallet_address.slice(-4)}.`}
                  </p>
                ) : null}
                {!fixed && hasMethod && !(canUse.bank && canUse.wallet) && (
                  <p className="text-xs text-muted-foreground">
                    {canUse.bank ? "No crypto wallet connected." : "No bank account connected."}{" "}
                    <Link to="/investor/funding" className="text-primary font-medium">
                      Connect one
                    </Link>
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pool-amount">
                  {viaBank && dialog === "deposit" ? "Amount (USD)" : "Amount (USDC)"}
                </Label>
                <Input
                  id="pool-amount"
                  inputMode="decimal"
                  placeholder="50,000"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  {dialog === "withdraw"
                    ? `Available to withdraw: ${formatUsd(maxWithdraw, 2)}`
                    : viaBank
                      ? `Room left in pool: ${formatUsd(room)}`
                      : `Wallet balance: ${formatUsd(walletBalance, 2)}`}
                </span>
                <button
                  type="button"
                  className="text-primary font-medium"
                  onClick={() => setAmount(String(Math.floor(limit * 100) / 100))}
                >
                  Max
                </button>
              </div>
              {dialog === "withdraw" && myValue > pool.available_liquidity && (
                <p className="text-xs text-muted-foreground">
                  Part of your capital is deployed in invoices. It becomes available as buyers
                  repay.
                </p>
              )}
              {amt > limit + 0.005 && (
                <p className="text-xs text-destructive">
                  {dialog === "withdraw"
                    ? "Amount is more than you can withdraw right now."
                    : viaBank
                      ? "Amount is more than the room left in the pool or the transfer limit."
                      : "Amount is more than your wallet balance or the room left in the pool."}
                </p>
              )}
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={close} disabled={processing}>
              Cancel
            </Button>
            <Button
              className="bg-brand-gradient text-white"
              onClick={submit}
              disabled={processing || invalid}
            >
              {processing ? "Processing…" : dialog === "withdraw" ? "Withdraw" : "Deposit"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
