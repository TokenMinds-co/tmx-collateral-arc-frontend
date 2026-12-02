// The two ways money moves for a user: bank accounts (USD, converted to and
// from USDC by the payment provider) or the user's own crypto wallet (USDC).
// The platform does not hold a wallet for anyone.
//
// Investors use these to fund pool deposits, sellers to be paid. Both pages
// are built from the pieces in this file so they behave the same way.
//
// A user can connect several bank accounts. Each invoice and pool position
// keeps the account it started with, so an account that is still in use
// cannot be removed.

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Copy, Loader2, Lock, Plus, Trash2, Unlink, Wallet } from "lucide-react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { FactRow, minDelay, shortHash } from "@/components/investor-ui";
import { errorMessage, formatUsd } from "@/lib/utils";
import {
  bankLabel,
  isInUse,
  useConnectOwnWallet,
  useDisconnectOwnWallet,
  useLinkBankAccount,
  useSetDefaultBank,
  useUnlinkBankAccount,
  type AccountUsage,
  type BankAccountRow,
  type WalletRow,
} from "@/lib/ar-queries";

export type MoneyMethod = "bank" | "wallet";

/** What the disconnect dialog is asking about, or null when it is closed. */
export type DisconnectTarget =
  | { type: "bank"; account: BankAccountRow }
  | { type: "wallet" }
  | null;

export function copyText(value: string) {
  navigator.clipboard?.writeText(value).then(
    () => toast.success("Copied"),
    () => toast.error("Could not copy"),
  );
}

export function CopyButton({ value, label }: { value: string; label: string }) {
  return (
    <Button
      size="sm"
      variant="ghost"
      className="h-7 px-2"
      aria-label={label}
      onClick={() => copyText(value)}
    >
      <Copy className="size-3.5" />
    </Button>
  );
}

export function HowItWorks({ steps }: { steps: string[] }) {
  return (
    <ol className="space-y-2 text-sm text-muted-foreground list-decimal pl-4">
      {steps.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ol>
  );
}

/** "1 invoice in progress and 2 pool positions" */
function usageText(u: AccountUsage): string {
  const parts: string[] = [];
  if (u.invoices > 0) parts.push(`${u.invoices} invoice${u.invoices === 1 ? "" : "s"} in progress`);
  if (u.pools > 0) parts.push(`${u.pools} pool position${u.pools === 1 ? "" : "s"}`);
  return parts.join(" and ");
}

/** Why an account cannot be removed right now. Renders nothing when it is free. */
export function UsageNote({ usage }: { usage: AccountUsage | undefined }) {
  if (!usage || !isInUse(usage)) return null;
  return (
    <div className="mt-1 flex items-start gap-1.5 text-xs text-amber-800">
      <Lock className="size-3.5 mt-px shrink-0" />
      <span>
        In use by {usageText(usage)}. It can be removed when{" "}
        {usage.invoices > 0 ? "the invoice is closed" : "the money is withdrawn"}.
      </span>
    </div>
  );
}

// ---------- Bank accounts ----------

function BankForm({
  userId,
  onDone,
  onCancel,
}: {
  userId: string;
  onDone?: () => void;
  /** Shows a Cancel button, for the "add another account" form. */
  onCancel?: () => void;
}) {
  const link = useLinkBankAccount();
  const [bankName, setBankName] = useState("");
  const [holder, setHolder] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [country, setCountry] = useState("");
  const [verifying, setVerifying] = useState(false);

  const valid =
    bankName.trim() !== "" && holder.trim() !== "" && accountNumber.replace(/\s+/g, "").length >= 4;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || verifying) return;
    setVerifying(true);
    try {
      await Promise.all([
        link.mutateAsync({
          userId,
          bankName,
          accountHolder: holder,
          accountNumber: accountNumber.replace(/\s+/g, ""),
          country,
        }),
        minDelay(2500),
      ]);
      toast.success("Bank account connected");
      onDone?.();
    } catch (err) {
      toast.error(errorMessage(err, "Could not connect the bank account"));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <fieldset disabled={verifying} className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="bank-name">
            Bank name<span className="text-destructive ml-0.5">*</span>
          </Label>
          <Input
            id="bank-name"
            placeholder="DBS Bank"
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-holder">
            Account holder<span className="text-destructive ml-0.5">*</span>
          </Label>
          <Input
            id="bank-holder"
            placeholder="Company or person on the account"
            value={holder}
            onChange={(e) => setHolder(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-number">
            Account number or IBAN<span className="text-destructive ml-0.5">*</span>
          </Label>
          <Input
            id="bank-number"
            placeholder="0123456789"
            autoComplete="off"
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
          />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="bank-country">Country</Label>
          <Input
            id="bank-country"
            placeholder="Singapore"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
          />
        </div>
      </fieldset>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="submit"
          className="bg-brand-gradient text-white"
          disabled={!valid || verifying}
        >
          {verifying ? (
            <>
              <Loader2 className="size-4 mr-1.5 animate-spin" /> Verifying…
            </>
          ) : (
            "Connect bank account"
          )}
        </Button>
        {onCancel && (
          <Button type="button" variant="outline" onClick={onCancel} disabled={verifying}>
            Cancel
          </Button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Only the last four digits of your account number are kept.
      </p>
    </form>
  );
}

/**
 * The user's bank accounts: connect the first one, add more, choose the
 * default, and remove one that nothing uses any more.
 */
export function BankAccountsCard({
  userId,
  accounts,
  formDescription,
  defaultHint,
  onRemove,
  footer,
  className,
}: {
  userId: string;
  accounts: BankAccountRow[];
  /** Extra content under the list, for example a "pay new invoices here" control. */
  footer?: ReactNode;
  /** Shown above the form for the first account. */
  formDescription: string;
  /** What "default" means on this page, for example "Used for new invoices". */
  defaultHint: string;
  onRemove: (account: BankAccountRow) => void;
  className?: string;
}) {
  const setDefault = useSetDefaultBank();
  const [adding, setAdding] = useState(false);

  if (accounts.length === 0) {
    return (
      <SectionCard
        title="Connect your bank account"
        description={formDescription}
        className={className}
      >
        <BankForm userId={userId} />
      </SectionCard>
    );
  }

  async function makeDefault(account: BankAccountRow) {
    try {
      await setDefault.mutateAsync({ userId, accountId: account.id });
      toast.success(`${bankLabel(account)} is now the default`);
    } catch (err) {
      toast.error(errorMessage(err, "Could not change the default account"));
    }
  }

  return (
    <SectionCard
      title="Bank accounts"
      description={`The default account is offered first. ${defaultHint}`}
      action={
        !adding && (
          <Button
            size="sm"
            variant="outline"
            className="h-8 shrink-0"
            onClick={() => setAdding(true)}
          >
            <Plus className="size-3.5 mr-1.5" /> Add bank account
          </Button>
        )
      }
      className={className}
    >
      <ul className="divide-y text-sm">
        {accounts.map((a) => {
          const locked = isInUse(a.in_use);
          return (
            <li key={a.id} className="py-3 first:pt-0 last:pb-0" data-bank={a.account_last4}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium">{a.bank_name}</span>
                    <span className="font-mono text-xs text-muted-foreground">
                      •••• {a.account_last4}
                    </span>
                    {a.is_default && (
                      <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-primary">
                        Default
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {a.account_holder}
                    {a.country ? ` · ${a.country}` : ""} · {a.currency}
                  </div>
                  <UsageNote usage={a.in_use} />
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {!a.is_default && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-8"
                      onClick={() => makeDefault(a)}
                      disabled={setDefault.isPending}
                    >
                      Set as default
                    </Button>
                  )}
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 text-destructive hover:text-destructive"
                    onClick={() => onRemove(a)}
                    disabled={locked}
                    aria-label={`Remove ${bankLabel(a)}`}
                  >
                    <Trash2 className="size-3.5 mr-1.5" /> Remove
                  </Button>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {adding && (
        <div className="mt-4 pt-4 border-t">
          <div className="font-medium text-sm mb-3">Add another bank account</div>
          <BankForm
            userId={userId}
            onDone={() => setAdding(false)}
            onCancel={() => setAdding(false)}
          />
        </div>
      )}
      {footer}
    </SectionCard>
  );
}

// ---------- Crypto wallet (mock connect) ----------

export function ConnectWalletCard({
  userId,
  description,
  demoNote,
  className,
}: {
  userId: string;
  description: string;
  /** What the simulated connection does, shown under the button. */
  demoNote: string;
  className?: string;
}) {
  const connect = useConnectOwnWallet();
  const [connecting, setConnecting] = useState(false);

  async function connectWallet() {
    if (connecting) return;
    setConnecting(true);
    try {
      await Promise.all([connect.mutateAsync({ userId }), minDelay(1500)]);
      toast.success("Wallet connected");
    } catch (err) {
      toast.error(errorMessage(err, "Could not connect the wallet"));
    } finally {
      setConnecting(false);
    }
  }

  return (
    <SectionCard title="Connect your crypto wallet" description={description} className={className}>
      <Button
        className="bg-brand-gradient text-white"
        onClick={connectWallet}
        disabled={connecting}
      >
        {connecting ? (
          <>
            <Loader2 className="size-4 mr-1.5 animate-spin" /> Connecting…
          </>
        ) : (
          <>
            <Wallet className="size-4 mr-1.5" /> Connect wallet
          </>
        )}
      </Button>
      <p className="mt-3 text-xs text-muted-foreground">{demoNote}</p>
    </SectionCard>
  );
}

export function ConnectedWalletCard({
  wallet,
  usage,
  onDisconnect,
  footer,
  className,
}: {
  wallet: WalletRow;
  /** What still depends on this wallet. It cannot be disconnected while in use. */
  usage?: AccountUsage;
  onDisconnect: () => void;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <SectionCard
      title="Connected wallet"
      action={
        <Button
          size="sm"
          variant="outline"
          className="h-8 shrink-0 text-destructive hover:text-destructive"
          onClick={onDisconnect}
          disabled={isInUse(usage)}
        >
          <Unlink className="size-3.5 mr-1.5" /> Disconnect
        </Button>
      }
      className={className}
    >
      <dl className="text-sm divide-y">
        <FactRow
          k="Address"
          v={shortHash(wallet.wallet_address)}
          mono
          action={<CopyButton value={wallet.wallet_address} label="Copy wallet address" />}
        />
        <FactRow k="Network" v={wallet.network} />
        <FactRow k="USDC balance" v={formatUsd(wallet.balance, 2)} bold />
        <FactRow k="Keys held by" v="You" />
        <FactRow k="Status" v={<StatusBadge status="Connected" />} />
      </dl>
      <UsageNote usage={usage} />
      {footer}
    </SectionCard>
  );
}

// ---------- Remove a bank account / disconnect the wallet ----------

export function DisconnectDialog({
  userId,
  target,
  wallet,
  note,
  onClose,
}: {
  userId: string;
  target: DisconnectTarget;
  wallet: WalletRow | null;
  /** What stays untouched, for example "Your pool positions are not affected." */
  note: string;
  onClose: () => void;
}) {
  const unlinkBank = useUnlinkBankAccount();
  const disconnectWallet = useDisconnectOwnWallet();
  const [busy, setBusy] = useState(false);
  const isWallet = target?.type === "wallet";

  async function confirm() {
    if (!target || busy) return;
    setBusy(true);
    try {
      const action =
        target.type === "wallet"
          ? disconnectWallet.mutateAsync({ userId })
          : unlinkBank.mutateAsync({ userId, accountId: target.account.id });
      await Promise.all([action, minDelay(1200)]);
      toast.success(isWallet ? "Wallet disconnected" : "Bank account removed");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, isWallet ? "Could not disconnect" : "Could not remove"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AlertDialog
      open={target !== null}
      onOpenChange={(open) => {
        if (!open && !busy) onClose();
      }}
    >
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {target?.type === "bank"
              ? `Remove ${bankLabel(target.account)}?`
              : `Disconnect wallet ${shortHash(wallet?.wallet_address)}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isWallet
              ? `Your USDC stays in your wallet, and you can connect a wallet again at any time. ${note}`
              : `You can add it again later. ${note}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {isWallet ? "Keep wallet" : "Keep account"}
          </AlertDialogCancel>
          <Button variant="destructive" onClick={confirm} disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="size-4 mr-1.5 animate-spin" />{" "}
                {isWallet ? "Disconnecting…" : "Removing…"}
              </>
            ) : isWallet ? (
              "Disconnect wallet"
            ) : (
              "Remove account"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
