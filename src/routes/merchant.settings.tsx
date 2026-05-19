import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { getSession } from "@/lib/auth";
import { Building2, ShieldCheck, Wallet, Bell } from "lucide-react";

export const Route = createFileRoute("/merchant/settings")({
  component: Settings,
});

function Settings() {
  const s = getSession();
  return (
    <div className="p-6 lg:p-10 max-w-[1100px] mx-auto">
      <PageHeader eyebrow="Account" title="Settings" subtitle="Organisation profile, MPC wallet, and notifications." />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Organisation" description="Legal entity details used on agreements.">
          <div className="grid gap-3 text-sm">
            <div className="space-y-1.5"><Label>Legal name</Label><Input defaultValue="Atlas Trading Pte Ltd" /></div>
            <div className="space-y-1.5"><Label>Jurisdiction</Label><Input defaultValue="Singapore" /></div>
            <div className="space-y-1.5"><Label>Tax ID</Label><Input defaultValue="UEN 202312345A" /></div>
            <div className="space-y-1.5"><Label>Primary contact</Label><Input defaultValue={s?.email ?? ""} /></div>
            <Button size="sm" className="w-fit bg-brand-gradient text-primary-foreground"><Building2 className="size-3.5 mr-1.5" /> Save</Button>
          </div>
        </SectionCard>

        <SectionCard title="MPC Wallet" description="Multi-party-compute wallet used for signing and settlement.">
          <div className="grid gap-3 text-sm">
            <div className="rounded-lg bg-card-muted/50 p-3 text-xs font-mono">0x4f2a37D1bE7C90c1cAa92B7e09c4f1a1bC8C91cd</div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Signing threshold</Label><Input defaultValue="2 of 3" /></div>
              <div className="space-y-1.5"><Label>Vault provider</Label><Input defaultValue="Fireblocks" /></div>
            </div>
            <Button size="sm" variant="outline" className="w-fit"><Wallet className="size-3.5 mr-1.5" /> Manage Signers</Button>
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
            <li className="flex items-center justify-between"><span>Escrow events</span><span className="text-xs text-muted-foreground">Email</span></li>
            <li className="flex items-center justify-between"><span>Repayment reminders</span><span className="text-xs text-muted-foreground">In-app</span></li>
          </ul>
          <Button size="sm" variant="outline" className="w-fit mt-4"><Bell className="size-3.5 mr-1.5" /> Edit preferences</Button>
        </SectionCard>
      </div>
    </div>
  );
}
