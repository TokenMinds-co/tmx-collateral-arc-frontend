import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger } from "@/components/ui/dialog";
import { useARList, useCreateAR } from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";
import { merchantStageLabel, type ARStage } from "@/lib/lifecycle";
import { toast } from "sonner";
import { Plus, FileUp, ShieldCheck, FileSignature, CheckCircle2, Loader2, Mail, Smartphone, BadgeCheck, Lock, ExternalLink } from "lucide-react";

export const Route = createFileRoute("/merchant/receivables/")({
  component: MerchantReceivables,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

const STEPS = [
  { id: 1, title: "Invoice Details", icon: FileUp },
  { id: 2, title: "Shipment Docs", icon: FileUp },
  { id: 3, title: "ID Verification", icon: ShieldCheck },
  { id: 4, title: "e-Sign Agreement", icon: FileSignature },
];

interface FormState {
  invoiceNumber: string;
  amount: string;
  currency: string;
  dueDate: string;
  buyer: string;
  shipmentId: string;
  carrier: string;
  fromCity: string;
  toCity: string;
}

const DEFAULTS: FormState = {
  invoiceNumber: "",
  amount: "",
  currency: "USD",
  dueDate: "",
  buyer: "",
  shipmentId: "",
  carrier: "",
  fromCity: "",
  toCity: "",
};

const CURRENCIES = ["USD", "EUR", "GBP", "SGD", "JPY", "AUD", "CAD", "CHF", "HKD", "CNY", "INR"];

function MerchantReceivables() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;

  const { data: ars = [], isLoading } = useARList(merchantId);
  const createAR = useCreateAR();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [agree, setAgree] = useState(false);
  const [form, setForm] = useState<FormState>(DEFAULTS);

  const update = (patch: Partial<FormState>) => setForm(f => ({ ...f, ...patch }));

  const close = () => { setOpen(false); setStep(1); setDone(false); setAgree(false); setForm(DEFAULTS); };

  async function submit() {
    if (!merchantId) { toast.error("Sign in as a merchant first."); return; }
    const amount = Number(String(form.amount).replace(/[^0-9.]/g, ""));
    if (!form.invoiceNumber || !form.buyer || !amount || !form.dueDate) {
      toast.error("Missing invoice details — please complete Step 1.");
      setStep(1);
      return;
    }
    try {
      const inserted = await createAR.mutateAsync({
        merchantId,
        buyerName: form.buyer,
        invoiceAmount: amount,
        financingAmount: Math.round(amount * 0.9),
        dueDate: form.dueDate,
      });
      setDone(true);
      toast.success(`Receivable ${inserted?.ar_number ?? ""} submitted — financier notified.`);
    } catch (e: any) {
      toast.error(e?.message ?? "Could not submit receivable.");
    }
  }

  // Map DB rows to table-friendly shape.
  const rows = ars.map(a => ({
    id: a.ar_number,
    buyer: a.buyer_name,
    amount: Number(a.financing_amount),
    due: new Date(a.due_date).toLocaleDateString(undefined, { month: "short", day: "2-digit", year: "numeric" }),
    status: merchantStageLabel(a.current_stage as ARStage),
    rawStage: a.current_stage,
  }));

  const buyers = Array.from(new Set(rows.map(r => r.buyer))).map(v => ({ label: v, value: v }));
  const statuses = Array.from(new Set(rows.map(r => r.status))).map(v => ({ label: v, value: v }));

  const step1Valid = !!(form.invoiceNumber.trim() && String(form.amount).trim() && form.currency.trim() && form.dueDate.trim() && form.buyer.trim());
  const step2Valid = !!(form.shipmentId?.trim() && form.carrier?.trim() && form.fromCity.trim() && form.toCity.trim());

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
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
                    Your receivable is now in the financier's pipeline under <b>Submitted</b>. You'll be notified as it progresses.
                  </p>
                  <Button onClick={close} className="mt-2">Close</Button>
                </div>
              ) : (
                <>
                  <Stepper step={step} />
                  <div className="py-3 min-h-[260px]">
                    {step === 1 && <Step1 form={form} update={update} />}
                    {step === 2 && <Step2 form={form} update={update} />}
                    {step === 3 && <Step3 />}
                    {step === 4 && <Step4 agree={agree} setAgree={setAgree} />}
                  </div>
                  <DialogFooter className="flex justify-between sm:justify-between">
                    <Button variant="outline" disabled={step === 1 || createAR.isPending} onClick={() => setStep(step - 1)}>Back</Button>
                    {step < 4 ? (
                      <Button
                        onClick={() => setStep(step + 1)}
                        disabled={(step === 1 && !step1Valid) || (step === 2 && !step2Valid)}
                        className="bg-brand-gradient text-primary-foreground"
                      >Continue</Button>
                    ) : (
                      <Button disabled={!agree || createAR.isPending} onClick={submit} className="bg-brand-gradient text-primary-foreground">
                        {createAR.isPending ? <><Loader2 className="size-4 mr-1.5 animate-spin" /> Submitting…</> : "Sign & Submit"}
                      </Button>
                    )}
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>
        }
      />

      {isLoading ? (
        <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">Loading receivables…</div>
      ) : (
        <DataTable
          data={rows}
          searchKeys={["id", "buyer"]}
          onRowClick={(r) => navigate({ to: "/merchant/receivables/$arId", params: { arId: r.id } })}
          empty="No receivables yet — click Add Receivable to submit one."
          filters={[
            { key: "status", label: "Status", options: statuses },
            { key: "buyer", label: "Buyer", options: buyers },
          ]}
          columns={[
            { key: "id", header: "Invoice ID" },
            { key: "buyer", header: "Buyer" },
            { key: "amount", header: "Amount", render: r => fmt(r.amount), sortValue: r => r.amount },
            { key: "due", header: "Due Date" },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            { key: "open", header: "", render: r => <Button size="sm" variant="ghost" onClick={(e) => { e.stopPropagation(); navigate({ to: "/merchant/receivables/$arId", params: { arId: r.id } }); }}>Open →</Button> },
          ]}
        />
      )}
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

function Field({ label, required, ...rest }: { label: string; required?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label>{label}{required && <span className="text-destructive ml-0.5">*</span>}</Label>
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

function Step1({ form, update }: { form: FormState; update: (p: Partial<FormState>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field required label="Invoice Number" placeholder="INV-10027" value={form.invoiceNumber}
        onChange={(e) => update({ invoiceNumber: e.target.value })} />
      <Field required label="Amount" placeholder="$50,000" value={form.amount}
        onChange={(e) => update({ amount: e.target.value })} />
      <div className="space-y-1.5">
        <Label>Currency<span className="text-destructive ml-0.5">*</span></Label>
        <select
          value={form.currency}
          onChange={(e) => update({ currency: e.target.value })}
          className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
        >
          {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <Field required label="Due Date" type="date" value={form.dueDate}
        onChange={(e) => update({ dueDate: e.target.value })} />
      <div className="sm:col-span-2">
        <Field required label="Buyer Company" placeholder="Buyer company name" value={form.buyer}
          onChange={(e) => update({ buyer: e.target.value })} />
      </div>
      <div className="sm:col-span-2"><Upload label="Invoice PDF" /></div>
    </div>
  );
}

function Step2({ form, update }: { form: FormState; update: (p: Partial<FormState>) => void }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Upload label="Bill of Lading" />
      <Upload label="Packing List" />
      <Upload label="AWB" />
      <Field required label="Shipment ID" placeholder="SHP-771" value={form.shipmentId}
        onChange={(e) => update({ shipmentId: e.target.value })} />
      <Field required label="Carrier" placeholder="Maersk" value={form.carrier}
        onChange={(e) => update({ carrier: e.target.value })} />
      <div className="grid grid-cols-2 gap-3 sm:col-span-2">
        <Field required label="From (Origin)" placeholder="Singapore" value={form.fromCity}
          onChange={(e) => update({ fromCity: e.target.value })} />
        <Field required label="To (Destination)" placeholder="Rotterdam" value={form.toCity}
          onChange={(e) => update({ toCity: e.target.value })} />
      </div>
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
  return (
    <div className="space-y-4">
      <DocuSignBanner product="eSignature" />

      <div className="rounded-xl border bg-card overflow-hidden shadow-soft">
        <div className="flex items-center justify-between px-4 py-2.5 bg-card-muted/60 border-b">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <FileSignature className="size-3.5" /> Receivable_Assignment.pdf
          </div>
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">3 pages</span>
        </div>
        <div className="p-5 text-sm leading-relaxed text-foreground/85 max-h-56 overflow-y-auto space-y-3">
          <div className="text-center pb-2 border-b">
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">Pledge &amp; Assignment Agreement</div>
            <div className="font-semibold text-foreground mt-1">Receivable Financing · TMX Collateral</div>
          </div>
          <p>This Agreement is executed between <b>Acme Trading Pte Ltd</b> ("Merchant") and <b>TMX Capital Partners</b> ("Financer") via DocuSign eSignature on behalf of the parties identified.</p>
          <p>1. The Merchant hereby pledges, assigns and transfers to the Financer all rights, title and interest in the Receivable, together with all proceeds and underlying shipment documentation.</p>
          <p>2. Upon financing disbursement, repayment proceeds from the Buyer shall be routed to escrow contract for distribution per the financing schedule.</p>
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

      <label className="flex items-start gap-2 text-sm">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="mt-1" />
        <span>I authorize DocuSign to route this envelope to the signers listed above and accept the financing terms.</span>
      </label>
      <div className="text-[11px] text-muted-foreground flex items-center gap-1"><ExternalLink className="size-3" /> Envelope will be sealed with audit certificate on submit.</div>
    </div>
  );
}
