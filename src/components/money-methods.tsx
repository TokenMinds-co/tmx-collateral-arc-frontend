// The two ways money moves for a user: a bank account (USD, converted to and
// from USDC by the payment provider) or the user's own crypto wallet (USDC).
// The platform does not hold a wallet for anyone.
//
// Investors use these to fund pool deposits, sellers to be paid. Both pages
// are built from the pieces in this file so they behave the same way.

import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Copy, Loader2, Unlink, Wallet } from "lucide-react";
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
  useConnectOwnWallet,
  useDisconnectOwnWallet,
  useLinkBankAccount,
  useUnlinkBankAccount,
  type BankAccountRow,
  type WalletRow,
} from "@/lib/ar-queries";

export type MoneyMethod = "bank" | "wallet";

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

export function DisconnectButton({ onClick }: { onClick: () => void }) {
  return (
    <Button
      size="sm"
      variant="outline"
      className="h-8 shrink-0 text-destructive hover:text-destructive"
      onClick={onClick}
    >
      <Unlink className="size-3.5 mr-1.5" /> Disconnect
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

// ---------- Bank account ----------

export function LinkBankForm({
  userId,
  description,
  className,
}: {
  userId: string;
  description: string;
  className?: string;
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
    } catch (err) {
      toast.error(errorMessage(err, "Could not connect the bank account"));
    } finally {
      setVerifying(false);
    }
  }

  return (
    <SectionCard title="Connect your bank account" description={description} className={className}>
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
        <p className="text-xs text-muted-foreground">
          Only the last four digits of your account number are kept.
        </p>
      </form>
    </SectionCard>
  );
}

export function LinkedBankCard({
  account,
  onDisconnect,
  footer,
  className,
}: {
  account: BankAccountRow;
  onDisconnect: () => void;
  /** Extra content under the details, for example a "use for payouts" control. */
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <SectionCard
      title="Linked bank account"
      action={<DisconnectButton onClick={onDisconnect} />}
      className={className}
    >
      <dl className="text-sm divide-y">
        <FactRow k="Bank" v={account.bank_name} />
        <FactRow k="Account holder" v={account.account_holder} />
        <FactRow k="Account" v={`•••• ${account.account_last4}`} mono />
        <FactRow k="Country" v={account.country ?? "—"} />
        <FactRow k="Status" v={<StatusBadge status={account.status} />} />
      </dl>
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
  onDisconnect,
  footer,
  className,
}: {
  wallet: WalletRow;
  onDisconnect: () => void;
  footer?: ReactNode;
  className?: string;
}) {
  return (
    <SectionCard
      title="Connected wallet"
      action={<DisconnectButton onClick={onDisconnect} />}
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
      {footer}
    </SectionCard>
  );
}

// ---------- Disconnect confirmation ----------

export function DisconnectDialog({
  userId,
  target,
  bank,
  wallet,
  note,
  onClose,
}: {
  userId: string;
  /** What is being disconnected, or null when the dialog is closed. */
  target: MoneyMethod | null;
  bank: BankAccountRow | null;
  wallet: WalletRow | null;
  /** What stays untouched, for example "Your pool positions are not affected." */
  note: string;
  onClose: () => void;
}) {
  const unlinkBank = useUnlinkBankAccount();
  const disconnectWallet = useDisconnectOwnWallet();
  const [busy, setBusy] = useState(false);
  const isWallet = target === "wallet";

  async function disconnect() {
    if (!target || busy) return;
    setBusy(true);
    try {
      const action = isWallet
        ? disconnectWallet.mutateAsync({ userId })
        : unlinkBank.mutateAsync({ userId });
      await Promise.all([action, minDelay(1200)]);
      toast.success(isWallet ? "Wallet disconnected" : "Bank account disconnected");
      onClose();
    } catch (err) {
      toast.error(errorMessage(err, "Could not disconnect"));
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
            {isWallet
              ? `Disconnect wallet ${shortHash(wallet?.wallet_address)}?`
              : `Disconnect ${bank?.bank_name ?? "bank"} •••• ${bank?.account_last4 ?? ""}?`}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isWallet
              ? `Your USDC stays in your wallet, and you can connect a wallet again at any time. ${note}`
              : `You can connect another bank account right after. ${note}`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={busy}>
            {isWallet ? "Keep wallet" : "Keep bank account"}
          </AlertDialogCancel>
          <Button variant="destructive" onClick={disconnect} disabled={busy}>
            {busy ? (
              <>
                <Loader2 className="size-4 mr-1.5 animate-spin" /> Disconnecting…
              </>
            ) : isWallet ? (
              "Disconnect wallet"
            ) : (
              "Disconnect bank"
            )}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
