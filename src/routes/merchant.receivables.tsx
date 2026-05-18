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
function DocuSignBanner({ product }: { product: string }) {
  return (
    <div className="rounded-xl border border-[#FFCC22]/60 bg-gradient-to-r from-[#FFF7D6] to-[#FFFDF2] p-3 flex items-center gap-3">
      <div className="size-9 rounded-lg bg-[#FFCC22] grid place-items-center text-[#1a1a1a] font-black text-sm shrink-0">DS</div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-foreground leading-tight">Powered by DocuSign {product}</div>
        <div className="text-[11px] text-muted-foreground">Bank-grade, audit-logged, eIDAS &amp; ESIGN Act compliant.</div>
      </div>
      <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
    </div>
  );
}

function SumsubBanner({ product }: { product: string }) {
  return (
    <div className="rounded-xl border border-[#1E62F0]/30 bg-gradient-to-r from-[#EAF1FE] to-[#F6F9FF] p-3 flex items-center gap-3">
      <div className="size-9 rounded-lg bg-[#1E62F0] grid place-items-center text-white font-black text-sm shrink-0">S</div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-foreground leading-tight">Powered by Sumsub {product}</div>
        <div className="text-[11px] text-muted-foreground">FATF-aligned KYC/AML, 220+ jurisdictions, perpetual monitoring.</div>
      </div>
      <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
    </div>
  );
}

function Step3() {
  const [stage, setStage] = useState<"intro" | "sending" | "verifying" | "done">("intro");

  function start() {
    setStage("sending");
    setTimeout(() => setStage("verifying"), 900);
    setTimeout(() => setStage("done"), 2400);
  }

  return (
    <div className="space-y-4">
      <SumsubBanner product="KYC / AML" />

      {stage === "intro" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Legal Entity Name" placeholder="Acme Trading Pte Ltd" defaultValue="Acme Trading Pte Ltd" />
            <Field label="Jurisdiction" placeholder="Singapore" defaultValue="Singapore" />
            <Field label="Registration No." placeholder="201809123K" defaultValue="201809123K" />
            <Field label="Authorized Signer" placeholder="Jane Tan" defaultValue="Jane Tan" />
            <Field label="Signer Email" placeholder="jane@acme.com" defaultValue="jane@acme.com" />
            <Field label="Signer Mobile" placeholder="+65 9123 4567" defaultValue="+65 9123 4567" />
          </div>
          <div className="rounded-lg bg-card-muted/50 p-3 text-xs text-muted-foreground space-y-1">
            <div className="flex items-center gap-2"><BadgeCheck className="size-3.5 text-success" /> Automated KYB pulled from ACRA / Companies House registry</div>
            <div className="flex items-center gap-2"><BadgeCheck className="size-3.5 text-success" /> Government ID + biometric liveness via Sumsub WebSDK</div>
            <div className="flex items-center gap-2"><BadgeCheck className="size-3.5 text-success" /> UBO, PEP, adverse media &amp; sanctions screening (Sumsub AML)</div>
            <div className="flex items-center gap-2"><BadgeCheck className="size-3.5 text-success" /> Ongoing transaction monitoring &amp; travel-rule (Sumsub Crypto)</div>
          </div>
          <Button onClick={start} className="w-full bg-[#1E62F0] hover:bg-[#1a55d4] text-white font-semibold">
            <Mail className="size-4 mr-1.5" /> Send Sumsub KYC / AML request
          </Button>
        </>
      )}

      {stage === "sending" && (
        <div className="py-10 text-center space-y-2">
          <Loader2 className="size-10 mx-auto text-[#1E62F0] animate-spin" />
          <div className="text-sm font-medium">Dispatching to jane@acme.com…</div>
          <div className="text-xs text-muted-foreground">Sumsub applicant created · WebSDK link generated</div>
        </div>
      )}

      {stage === "verifying" && (
        <div className="py-8 space-y-3">
          <div className="flex items-center gap-3 text-sm"><CheckCircle2 className="size-5 text-success shrink-0" /> Applicant created in Sumsub dashboard</div>
          <div className="flex items-center gap-3 text-sm"><Loader2 className="size-5 text-[#1E62F0] animate-spin shrink-0" /> Signer completing ID + biometric liveness in Sumsub WebSDK…</div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground"><Smartphone className="size-5 shrink-0" /> SMS deep-link sent to +65 9123 4567</div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground"><ShieldCheck className="size-5 shrink-0" /> AML screening running: PEP · Sanctions · Adverse media</div>
        </div>
      )}

      {stage === "done" && (
        <div className="rounded-xl border bg-success/5 p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 className="size-5" /> KYC / AML cleared by Sumsub</div>
          <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
            <div>Method <span className="text-foreground font-medium block">Gov ID + Biometric Liveness</span></div>
            <div>Match confidence <span className="text-foreground font-medium block">99.4%</span></div>
            <div>KYB <span className="text-success font-medium block">Cleared</span></div>
            <div>PEP / Sanctions <span className="text-success font-medium block">No hits</span></div>
            <div>Adverse media <span className="text-success font-medium block">No hits</span></div>
            <div>Risk score <span className="text-foreground font-medium block">Low (12 / 100)</span></div>
          </div>
          <div className="text-[11px] text-muted-foreground pt-1 border-t">Applicant ID · sbx-app-7f3a9921 · Review completed in 48s · Perpetual monitoring enabled</div>
        </div>
      )}
    </div>
  );
}

function Step4({ agree, setAgree }: { agree: boolean; setAgree: (v: boolean) => void }) {
  const [stage, setStage] = useState<"preview" | "sending" | "signed">("preview");

  function send() {
    setStage("sending");
    setTimeout(() => setStage("signed"), 1800);
  }

  return (
    <div className="space-y-4">
      <DocuSignBanner product="eSignature" />

      <div className="rounded-xl border bg-card overflow-hidden shadow-soft">
        <div className="flex items-center justify-between px-4 py-2.5 bg-card-muted/60 border-b">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <FileSignature className="size-3.5" /> Receivable_Assignment_INV-10027.pdf
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">3 pages</span>
        </div>
        <div className="p-5 text-sm leading-relaxed text-foreground/85 max-h-56 overflow-y-auto space-y-3">
          <div className="text-center pb-2 border-b">
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Pledge &amp; Assignment Agreement</div>
            <div className="font-semibold text-foreground mt-1">Receivable INV-10027 · TMX Collateral</div>
          </div>
          <p>This Agreement is executed between <b>Acme Trading Pte Ltd</b> ("Merchant") and <b>TMX Capital Partners</b> ("Financer") via DocuSign eSignature on behalf of the parties identified.</p>
          <p>1. The Merchant hereby pledges, assigns and transfers to the Financer all rights, title and interest in the Receivable, together with all proceeds and underlying shipment documentation.</p>
          <p>2. Upon financing disbursement, repayment proceeds from the Buyer shall be routed to escrow contract <span className="font-mono text-xs">ESC-3301</span> for distribution per the financing schedule.</p>
          <p>3. The Merchant warrants the Receivable is free of encumbrance and not pledged elsewhere.</p>
          <div className="grid grid-cols-2 gap-3 pt-3 border-t mt-3">
            <div>
              <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Merchant Signer</div>
              <div className="font-medium">Jane Tan · CFO</div>
              <div className="text-[11px] text-muted-foreground">jane@acme.com</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground tracking-wider">Counter-signer</div>
              <div className="font-medium">TMX Operations</div>
              <div className="text-[11px] text-muted-foreground">ops@tmx.collateral</div>
            </div>
          </div>
        </div>
      </div>

      {stage === "preview" && (
        <>
          <label className="flex items-start gap-2 text-sm">
            <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
            <span>I authorize DocuSign to route this envelope to the signers listed above and accept the financing terms.</span>
          </label>
          <Button onClick={send} disabled={!agree} className="w-full bg-[#FFCC22] hover:bg-[#FFD84D] text-[#1a1a1a] font-semibold">
            <Mail className="size-4 mr-1.5" /> Send via DocuSign
          </Button>
        </>
      )}

      {stage === "sending" && (
        <div className="py-6 text-center space-y-2">
          <Loader2 className="size-9 mx-auto text-[#FFCC22] animate-spin" />
          <div className="text-sm font-medium">Routing envelope to signers…</div>
          <div className="text-xs text-muted-foreground">Sealing with audit certificate</div>
        </div>
      )}

      {stage === "signed" && (
        <div className="rounded-xl border bg-success/5 p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-success"><CheckCircle2 className="size-5" /> All parties signed</div>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div><span className="text-muted-foreground">Envelope ID</span><div className="font-mono text-foreground">ds-env-8b21-4477</div></div>
            <div><span className="text-muted-foreground">Sealed at</span><div className="text-foreground">Just now · UTC</div></div>
            <div><span className="text-muted-foreground">Hash (SHA-256)</span><div className="font-mono text-foreground text-[10px]">a4f9…21cd</div></div>
            <div><span className="text-muted-foreground">Certificate</span><div className="text-success">Verified ✓</div></div>
          </div>
          <a className="inline-flex items-center gap-1 text-xs text-primary hover:underline pt-1" href="#"><ExternalLink className="size-3" /> Download executed PDF + audit trail</a>
        </div>
      )}
    </div>
  );
}
