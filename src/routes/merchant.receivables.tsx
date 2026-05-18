import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { merchantReceivables } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Plus, FileUp, ShieldCheck, FileSignature, CheckCircle2, Loader2, Mail, Smartphone, BadgeCheck, Lock, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/merchant/receivables")({
  component: MerchantReceivables,
});

function fmt(n: number) { return "$" + n.toLocaleString(); }

const STEPS = [
  { id: 1, title: "Invoice Details", icon: FileUp },
  { id: 2, title: "Shipment Docs", icon: FileUp },
  { id: 3, title: "ID Verification", icon: ShieldCheck },
  { id: 4, title: "e-Sign Agreement", icon: FileSignature },
];

function MerchantReceivables() {
  const { open: openSheet } = useDetailSheet();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [agree, setAgree] = useState(false);

  const close = () => { setOpen(false); setStep(1); setDone(false); setAgree(false); };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Receivables Submission"
        subtitle="Submit and track invoice-backed receivables for financing."
        actions={
          <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
            <DialogTrigger asChild>
              <Button className="bg-brand-gradient text-primary-foreground hover:opacity-95"><Plus className="size-4 mr-1" /> Add Receivable</Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>{done ? "Receivable Submitted" : `Add Receivable — Step ${step} of 4`}</DialogTitle>
              </DialogHeader>

              {done ? (
                <div className="py-8 flex flex-col items-center text-center gap-3">
                  <CheckCircle2 className="size-14 text-success" />
                  <div className="text-lg font-semibold">Submission complete</div>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Your receivable is queued for financer verification. You'll be notified when financing is approved.
                  </p>
                  <Button onClick={close} className="mt-2">Close</Button>
                </div>
              ) : (
                <>
                  <Stepper step={step} />
                  <div className="py-3 min-h-[260px]">
                    {step === 1 && <Step1 />}
                    {step === 2 && <Step2 />}
                    {step === 3 && <Step3 />}
                    {step === 4 && <Step4 agree={agree} setAgree={setAgree} />}
                  </div>
                  <DialogFooter className="flex justify-between sm:justify-between">
                    <Button variant="outline" disabled={step === 1} onClick={() => setStep(step - 1)}>Back</Button>
                    {step < 4 ? (
                      <Button onClick={() => setStep(step + 1)} className="bg-brand-gradient text-primary-foreground">Continue</Button>
                    ) : (
                      <Button disabled={!agree} onClick={() => setDone(true)} className="bg-brand-gradient text-primary-foreground">Sign &amp; Submit</Button>
                    )}
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>
        }
      />

      <DataTable
        data={merchantReceivables}
        searchKeys={["id", "buyer"]}
        onRowClick={(r) => openSheet({ kind: "receivable", data: r })}
        filters={[
          { key: "status", label: "Status", options: ["Submitted","Under Review","Approved","Funded","Repaid"].map(v => ({ label: v, value: v })) },
          { key: "buyer", label: "Buyer", options: Array.from(new Set(merchantReceivables.map(r => r.buyer))).map(v => ({ label: v, value: v })) },
        ]}
        columns={[
          { key: "id", header: "Invoice ID" },
          { key: "buyer", header: "Buyer" },
          { key: "amount", header: "Amount", render: r => fmt(r.amount), sortValue: r => r.amount },
          { key: "due", header: "Due Date" },
          { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
          { key: "open", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); openSheet({ kind: "receivable", data: r }); }}>Open →</Button> },
        ]}
      />
    </div>
  );
}

function Stepper({ step }: { step: number }) {
  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((s, i) => {
        const active = step === s.id;
        const complete = step > s.id;
        return (
          <li key={s.id} className="flex-1 flex items-center gap-2">
            <div className={`size-7 rounded-full grid place-items-center text-xs font-semibold ${
              complete ? "bg-success text-success-foreground" :
              active ? "bg-brand-gradient text-white" :
              "bg-muted text-muted-foreground"
            }`}>{s.id}</div>
            <span className={`text-xs hidden sm:block ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}>{s.title}</span>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}

function Field({ label, ...rest }: { label: string } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <Input {...rest} />
    </div>
  );
}

function Upload({ label }: { label: string }) {
  return (
    <div>
      <Label className="mb-1.5 block">{label}</Label>
      <div className="rounded-lg border-2 border-dashed border-border bg-card-muted/40 p-4 text-center text-sm text-muted-foreground">
        <FileUp className="size-5 mx-auto mb-1 text-muted-foreground" />
        Drop file or click to upload (PDF, JPG)
      </div>
    </div>
  );
}

function Step1() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Invoice Number" placeholder="INV-10027" />
      <Field label="Amount" placeholder="$50,000" />
      <Field label="Currency" placeholder="USD" />
      <Field label="Due Date" type="date" />
      <div className="sm:col-span-2"><Field label="Buyer" placeholder="Buyer company name" /></div>
      <div className="sm:col-span-2"><Upload label="Invoice PDF" /></div>
    </div>
  );
}
function Step2() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Upload label="Bill of Lading" />
      <Upload label="Packing List" />
      <Upload label="AWB" />
      <Field label="Shipment ID" placeholder="SHP-771" />
      <Field label="Carrier" placeholder="Maersk" />
      <Field label="Route" placeholder="Singapore → Rotterdam" />
    </div>
  );
}
function Step3() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Upload label="Registration Certificate" />
      <Upload label="Tax ID" />
      <div className="sm:col-span-2"><Upload label="Business License" /></div>
    </div>
  );
}
function Step4({ agree, setAgree }: { agree: boolean; setAgree: (v: boolean) => void }) {
  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-card-muted/40 p-4 text-sm leading-relaxed text-foreground/80 max-h-48 overflow-y-auto">
        <p className="font-semibold mb-2">Pledge Agreement — Receivable Assignment</p>
        <p>
          The Merchant hereby pledges and assigns to the Financer all rights, title and interest in the
          identified receivable, together with all proceeds and underlying shipment documentation. Upon
          financing disbursement, repayment proceeds from the Buyer shall be directed to the designated
          escrow contract for distribution per the financing schedule.
        </p>
      </div>
      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
        <span>I agree to pledge this receivable and accept the financing terms.</span>
      </label>
    </div>
  );
}
