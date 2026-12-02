import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Loader2, RotateCcw } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { FactRow, minDelay } from "@/components/investor-ui";
import { useSession } from "@/lib/auth";
import { PLATFORM_FEE_PCT, ADVANCE_RATE } from "@/lib/lifecycle";
import { errorMessage } from "@/lib/utils";
import { useDemoStatus, useResetDemo } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/settings")({
  component: FinancerSettings,
});

function FinancerSettings() {
  const session = useSession();
  const { data: status, isLoading } = useDemoStatus();
  const reset = useResetDemo();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  const resetEnabled = status?.reset_enabled === true;

  async function runReset() {
    if (resetting) return;
    setResetting(true);
    try {
      const [result] = await Promise.all([reset.mutateAsync(), minDelay(1200)]);
      setConfirmOpen(false);
      const { invoices, transactions } = result.removed;
      toast.success(
        `Demo data reset · removed ${invoices} invoice${invoices === 1 ? "" : "s"} and ${transactions} transaction${transactions === 1 ? "" : "s"}`,
      );
    } catch (err) {
      toast.error(errorMessage(err, "Could not reset the demo data"));
    } finally {
      setResetting(false);
    }
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1100px] mx-auto">
      <PageHeader title="Settings" subtitle="Account, financing terms and demo data." />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Account">
          <dl className="text-sm divide-y">
            <FactRow k="Signed in as" v={session?.email ?? "—"} />
            <FactRow k="Role" v="Financer" />
          </dl>
        </SectionCard>

        <SectionCard
          title="Financing terms"
          description="Applied to every invoice a seller submits."
        >
          <dl className="text-sm divide-y">
            <FactRow k="Paid upfront" v={`${Math.round(ADVANCE_RATE * 100)}% of the invoice`} />
            <FactRow k="Platform fee" v={`${PLATFORM_FEE_PCT}% of the invoice`} />
            <FactRow k="Investor yield" v="Pool rate × days ÷ 365" />
          </dl>
        </SectionCard>

        <SectionCard
          title="Demo data"
          description="Start the demo again from a clean state."
          className="lg:col-span-2"
        >
          <div className="grid gap-5 sm:grid-cols-2 text-sm">
            <div>
              <div className="font-medium mb-1.5">Removed</div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                <li>All invoices, with their buyer confirmations and settlements</li>
                <li>All transactions</li>
                <li>Investor deposits and linked bank accounts</li>
                <li>Pools you created</li>
              </ul>
            </div>
            <div>
              <div className="font-medium mb-1.5">Put back</div>
              <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                <li>The 60-day and 90-day pools with their starting capital</li>
                <li>Starting wallet balances for every demo user</li>
                <li>The demo logins, which are not changed</li>
              </ul>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button
              variant="destructive"
              onClick={() => setConfirmOpen(true)}
              disabled={isLoading || !resetEnabled}
            >
              <RotateCcw className="size-4 mr-1.5" /> Reset demo data
            </Button>
            {!isLoading && !resetEnabled && (
              <p className="text-xs text-muted-foreground">
                Turned off on this server. An administrator can turn it on with DEMO_RESET_ENABLED.
              </p>
            )}
          </div>
        </SectionCard>
      </div>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(open) => {
          if (!resetting) setConfirmOpen(open);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Reset all demo data?</AlertDialogTitle>
            <AlertDialogDescription>
              Every invoice, transaction, investor deposit and linked bank account is deleted, for
              all users. The pools and wallets go back to their starting amounts. This cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resetting}>Cancel</AlertDialogCancel>
            <Button variant="destructive" onClick={runReset} disabled={resetting}>
              {resetting ? (
                <>
                  <Loader2 className="size-4 mr-1.5 animate-spin" /> Resetting…
                </>
              ) : (
                "Reset demo data"
              )}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
