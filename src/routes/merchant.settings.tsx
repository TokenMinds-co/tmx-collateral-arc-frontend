import { createFileRoute, Link } from "@tanstack/react-router";
import { PageHeader, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useSession } from "@/lib/auth";
import { payoutLabel, usePayoutSetup } from "@/lib/ar-queries";
import { Building2, ShieldCheck, Wallet, Bell } from "lucide-react";

export const Route = createFileRoute("/merchant/settings")({
  component: Settings,
});

function Settings() {
  const s = useSession();
  const { data: payoutSetup } = usePayoutSetup(s?.userId ?? "");
  const paidTo = payoutLabel(payoutSetup);
  return (
    <div className="p-6 lg:p-10 max-w-[1100px] mx-auto">
      <PageHeader eyebrow="Account" title="Settings" subtitle="Organisation profile, payout method, and notifications." />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Organisation" description="Legal entity details used on agreements.">
          <div className="grid gap-3 text-sm">
            <div className="space-y-1.5"><Label>Legal name</Label><Input key={payoutSetup?.company_name ?? "loading"} defaultValue={payoutSetup?.company_name ?? ""} /></div>
            <div className="space-y-1.5"><Label>Jurisdiction</Label><Input defaultValue="Singapore" /></div>
            <div className="space-y-1.5"><Label>Tax ID</Label><Input defaultValue="UEN 202312345A" /></div>
            <div className="space-y-1.5"><Label>Primary contact</Label><Input key={s?.email ?? "loading"} defaultValue={s?.email ?? ""} /></div>
            <Button size="sm" className="w-fit bg-brand-gradient text-primary-foreground"><Building2 className="size-3.5 mr-1.5" /> Save</Button>
          </div>
        </SectionCard>

        <SectionCard title="Payout method" description="Where your invoice payments are sent.">
          <div className="grid gap-3 text-sm">
            <div className="rounded-lg bg-card-muted/50 p-3">
              <div className="font-medium">
                {payoutSetup?.method === "bank" ? "Bank account" : payoutSetup?.method === "wallet" ? "Crypto wallet" : "Not set up"}
              </div>
              <div className="text-xs text-muted-foreground mt-0.5">
                {paidTo ?? "Connect a bank account or your own wallet to be paid."}
              </div>
            </div>
            <Button asChild size="sm" variant="outline" className="w-fit">
              <Link to="/merchant/payouts"><Wallet className="size-3.5 mr-1.5" /> Manage payout method</Link>
            </Button>
          </div>
        </SectionCard>

        <SectionCard title="Compliance" description="KYB and accreditation evidence.">
          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between border-b border-border/60 pb-2"><span>KYB</span><span className="text-success text-xs font-semibold">Verified</span></li>
            <li className="flex items-center justify-between border-b border-border/60 pb-2"><span>Sanctions</span><span className="text-success text-xs font-semibold">Clear</span></li>
            <li className="flex items-center justify-between"><span>Accreditation</span><span className="text-success text-xs font-semibold">Tier 1</span></li>
          </ul>
          <Button size="sm" variant="outline" className="w-fit mt-4"><ShieldCheck className="size-3.5 mr-1.5" /> Re-verify</Button>
        </SectionCard>

        <SectionCard title="Notifications" description="Email + in-app alerts.">
          <ul className="space-y-2 text-sm">
            <li className="flex items-center justify-between"><span>Receivable status updates</span><span className="text-xs text-muted-foreground">Email + In-app</span></li>
            <li className="flex items-center justify-between"><span>Payment events</span><span className="text-xs text-muted-foreground">Email</span></li>
            <li className="flex items-center justify-between"><span>Repayment reminders</span><span className="text-xs text-muted-foreground">In-app</span></li>
          </ul>
          <Button size="sm" variant="outline" className="w-fit mt-4"><Bell className="size-3.5 mr-1.5" /> Edit preferences</Button>
        </SectionCard>
      </div>
    </div>
  );
}
