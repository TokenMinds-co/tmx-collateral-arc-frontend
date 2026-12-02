import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  bankLabel,
  useARList,
  useCreateAR,
  useMoneySetup,
  usePoolList,
  type PoolRow,
} from "@/lib/ar-queries";
import { getSession } from "@/lib/auth";
import {
  ADVANCE_RATE,
  PLATFORM_FEE_PCT,
  advanceFor,
  merchantStageLabel,
  quoteFee,
  type ARStage,
} from "@/lib/lifecycle";
import { cn, formatUsd } from "@/lib/utils";
import { toast } from "sonner";
import {
  Plus,
  FileUp,
  ShieldCheck,
  FileSignature,
  CheckCircle2,
  Loader2,
  Mail,
  Smartphone,
  BadgeCheck,
  Lock,
  ExternalLink,
} from "lucide-react";

export const Route = createFileRoute("/merchant/receivables/")({
  component: MerchantReceivables,
});

function fmt(n: number) {
  return "$" + Number(n || 0).toLocaleString();
}

const STEPS = [
  { id: 1, title: "Invoice Details", icon: FileUp },
  { id: 2, title: "Shipment Docs", icon: FileUp },
  { id: 3, title: "Buyer Profile", icon: ShieldCheck },
  { id: 4, title: "e-Sign Agreement", icon: FileSignature },
];

interface FormState {
  invoiceNumber: string;
  amount: string;
  currency: string;
  dueDate: string;
  /** The pool the seller wants to be financed from (database id). */
  poolId: string;
  /** Where this invoice is paid: "bank:<account id>" or "wallet". Empty = the default. */
  payTo: string;
  buyer: string;
  buyerJurisdiction: string;
  buyerRegNo: string;
  buyerContact: string;
  shipmentId: string;
  carrier: string;
  fromCity: string;
  toCity: string;
  tradeRef: string;
  blNumber: string;
  commodity: string;
  deliveryDate: string;
}

const DEFAULTS: FormState = {
  invoiceNumber: "",
  amount: "",
  currency: "USD",
  dueDate: "",
  poolId: "",
  payTo: "",
  buyer: "",
  buyerJurisdiction: "",
  buyerRegNo: "",
  buyerContact: "",
  shipmentId: "",
  carrier: "",
  fromCity: "",
  toCity: "",
  tradeRef: "",
  blNumber: "",
  commodity: "",
  deliveryDate: "",
};

const CURRENCIES = ["USD", "EUR", "GBP", "SGD", "JPY", "AUD", "CAD", "CHF", "HKD", "CNY", "INR"];

function MerchantReceivables() {
  const navigate = useNavigate();
  const session = getSession();
  const merchantId = session?.userId;

  const { data: ars = [], isLoading } = useARList(merchantId);
  const { data: pools = [] } = usePoolList();
  const openPools = pools.filter((p) => p.status === "Open");
  // A seller must say how they want to be paid before submitting an invoice.
  const { data: payoutSetup } = useMoneySetup(merchantId ?? "");
  // The invoice keeps the account chosen here: both payments go to it.
  const payOptions: PayOption[] = [
    ...(payoutSetup?.banks ?? []).map((b) => ({
      value: `bank:${b.id}`,
      label: `${bankLabel(b)} (USD)`,
    })),
    ...(payoutSetup?.wallet
      ? [
          {
            value: "wallet",
            label: `Wallet ${payoutSetup.wallet.wallet_address.slice(0, 6)}…${payoutSetup.wallet.wallet_address.slice(-4)} (USDC)`,
          },
        ]
      : []),
  ];
  const defaultPayTo =
    payoutSetup?.method === "wallet" && payoutSetup.wallet
      ? "wallet"
      : (payOptions[0]?.value ?? "");
  const needsPayoutMethod = !!payoutSetup && payOptions.length === 0;
  const createAR = useCreateAR();

  const [open, setOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [done, setDone] = useState(false);
  const [agree, setAgree] = useState(false);
  const [form, setForm] = useState<FormState>(DEFAULTS);

  const update = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));
  // The chosen payout destination, or the default while nothing is chosen.
  const payTo = payOptions.some((o) => o.value === form.payTo) ? form.payTo : defaultPayTo;

  const close = () => {
    setOpen(false);
    setStep(1);
    setDone(false);
    setAgree(false);
    setForm(DEFAULTS);
    setStep2Confirmed(false);
  };

  async function submit() {
    if (!merchantId) {
      toast.error("Sign in as a merchant first.");
      return;
    }
    const amount = Number(String(form.amount).replace(/[^0-9.]/g, ""));
    if (!form.invoiceNumber || !amount || !form.dueDate) {
      toast.error("Missing invoice details — please complete Step 1.");
      setStep(1);
      return;
    }
    if (!form.poolId) {
      toast.error("Choose a financing option — please complete Step 1.");
      setStep(1);
      return;
    }
    if (!form.buyer) {
      toast.error("Buyer name required — please complete Step 3.");
      setStep(3);
      return;
    }
    try {
      const inserted = await createAR.mutateAsync({
        merchantId,
        buyerName: form.buyer,
        buyerContact: form.buyerContact || undefined,
        buyerJurisdiction: form.buyerJurisdiction || undefined,
        buyerRegNo: form.buyerRegNo || undefined,
        invoiceAmount: amount,
        financingAmount: advanceFor(amount),
        poolId: form.poolId,
        payoutMethod: payTo === "wallet" ? "wallet" : "bank",
        payoutBankAccountId: payTo.startsWith("bank:") ? payTo.slice(5) : undefined,
        dueDate: form.dueDate,
        cargoTradeRef: form.tradeRef || undefined,
        cargoBlNumber: form.blNumber || undefined,
        cargoShipmentId: form.shipmentId || undefined,
        cargoCommodity: form.commodity || undefined,
        cargoCarrier: form.carrier || undefined,
        cargoOrigin: form.fromCity || undefined,
        cargoDestination: form.toCity || undefined,
        cargoDeliveryDate: form.deliveryDate || undefined,
      });
      setDone(true);
      toast.success(`Receivable ${inserted?.ar_number ?? ""} submitted — financier notified.`);
    } catch (e: any) {
      toast.error(e?.message ?? "Could not submit receivable.");
    }
  }

  // Map DB rows to table-friendly shape.
  const rows = ars.map((a) => ({
    id: a.ar_number,
    buyer: a.buyer_name,
    amount: Number(a.financing_amount),
    due: new Date(a.due_date).toLocaleDateString(undefined, {
      month: "short",
      day: "2-digit",
      year: "numeric",
    }),
    status: merchantStageLabel(a.current_stage as ARStage),
    rawStage: a.current_stage,
  }));

  const buyers = Array.from(new Set(rows.map((r) => r.buyer))).map((v) => ({ label: v, value: v }));
  const statuses = Array.from(new Set(rows.map((r) => r.status))).map((v) => ({
    label: v,
    value: v,
  }));

  const [step2Confirmed, setStep2Confirmed] = useState(false);
  const step1Valid = !!(
    form.invoiceNumber.trim() &&
    String(form.amount).trim() &&
    form.currency.trim() &&
    form.dueDate.trim() &&
    openPools.some((p) => p.id === form.poolId && poolHasRoom(p, parseAmount(form.amount)))
  );
  const step2Valid =
    !!(
      form.shipmentId?.trim() &&
      form.carrier?.trim() &&
      form.fromCity.trim() &&
      form.toCity.trim()
    ) && step2Confirmed;
  const step3Valid = !!form.buyer.trim();

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Receivables Submission"
        subtitle="Submit and track invoice-backed receivables for financing."
        actions={
          <Dialog open={open} onOpenChange={(v) => (v ? setOpen(true) : close())}>
            <DialogTrigger asChild>
              <Button
                className="bg-brand-gradient text-primary-foreground hover:opacity-95"
                disabled={needsPayoutMethod}
              >
                <Plus className="size-4 mr-1" /> Add Receivable
              </Button>
            </DialogTrigger>
            {/* Title, stepper and buttons stay in place; only the form scrolls. */}
            <DialogContent className="max-w-2xl flex flex-col overflow-hidden">
              <DialogHeader>
                <DialogTitle>
                  {done ? "Receivable Submitted" : `Add Receivable — Step ${step} of 4`}
                </DialogTitle>
              </DialogHeader>

              {done ? (
                <div className="py-8 flex flex-col items-center text-center gap-3">
                  <CheckCircle2 className="size-14 text-success" />
                  <div className="text-lg font-semibold">Submission complete</div>
                  <p className="text-sm text-muted-foreground max-w-sm">
                    Your receivable is now in the financier's pipeline under <b>Submitted</b>.
                    You'll be notified as it progresses.
                  </p>
                  <Button onClick={close} className="mt-2">
                    Close
                  </Button>
                </div>
              ) : (
                <>
                  <Stepper step={step} />
                  <div key={step} className="-mx-6 px-6 flex-1 min-h-0 overflow-y-auto">
                    <div className="py-3 min-h-[260px]">
                      {step === 1 && (
                        <Step1
                          form={form}
                          update={update}
                          pools={openPools}
                          payOptions={payOptions}
                          payTo={payTo}
                        />
                      )}
                      {step === 2 && (
                        <Step2
                          form={form}
                          update={update}
                          confirmed={step2Confirmed}
                          setConfirmed={setStep2Confirmed}
                        />
                      )}
                      {step === 3 && <Step3 form={form} update={update} />}
                      {step === 4 && <Step4 agree={agree} setAgree={setAgree} />}
                    </div>
                  </div>
                  <DialogFooter className="flex justify-between sm:justify-between">
                    <Button
                      variant="outline"
                      disabled={step === 1 || createAR.isPending}
                      onClick={() => setStep(step - 1)}
                    >
                      Back
                    </Button>
                    {step < 4 ? (
                      <Button
                        onClick={() => setStep(step + 1)}
                        disabled={
                          (step === 1 && !step1Valid) ||
                          (step === 2 && !step2Valid) ||
                          (step === 3 && !step3Valid)
                        }
                        className="bg-brand-gradient text-primary-foreground"
                      >
                        Continue
                      </Button>
                    ) : (
                      <Button
                        disabled={!agree || createAR.isPending}
                        onClick={submit}
                        className="bg-brand-gradient text-primary-foreground"
                      >
                        {createAR.isPending ? (
                          <>
                            <Loader2 className="size-4 mr-1.5 animate-spin" /> Submitting…
                          </>
                        ) : (
                          "Sign & Submit"
                        )}
                      </Button>
                    )}
                  </DialogFooter>
                </>
              )}
            </DialogContent>
          </Dialog>
        }
      />

      {needsPayoutMethod && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card px-5 py-3.5 shadow-soft">
          <p className="text-sm text-muted-foreground">
            <span className="font-medium text-foreground">Set up how you are paid first.</span>{" "}
            Connect a bank account or your own wallet before you add a receivable.
          </p>
          <Button asChild size="sm" className="bg-brand-gradient text-white">
            <Link to="/merchant/payouts">Set up payouts</Link>
          </Button>
        </div>
      )}

      {isLoading ? (
        <div className="rounded-xl border bg-card p-6 text-sm text-muted-foreground">
          Loading receivables…
        </div>
      ) : (
        <DataTable
          data={rows}
          searchKeys={["id", "buyer"]}
          onRowClick={(r) =>
            navigate({ to: "/merchant/receivables/$arId", params: { arId: r.id } })
          }
          empty="No receivables yet — click Add Receivable to submit one."
          filters={[
            { key: "status", label: "Status", options: statuses },
            { key: "buyer", label: "Buyer", options: buyers },
          ]}
          columns={[
            { key: "id", header: "Invoice ID" },
            { key: "buyer", header: "Buyer" },
            {
              key: "amount",
              header: "Amount",
              render: (r) => fmt(r.amount),
              sortValue: (r) => r.amount,
            },
            { key: "due", header: "Due Date" },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
            {
              key: "open",
              header: "",
              render: (r) => (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate({ to: "/merchant/receivables/$arId", params: { arId: r.id } });
                  }}
                >
                  Open →
                </Button>
              ),
            },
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
            <div
              className={`size-7 rounded-full grid place-items-center text-xs font-semibold ${
                complete
                  ? "bg-success text-success-foreground"
                  : active
                    ? "bg-brand-gradient text-white"
                    : "bg-muted text-muted-foreground"
              }`}
            >
              {s.id}
            </div>
            <span
              className={`text-xs hidden sm:block ${active ? "font-semibold text-foreground" : "text-muted-foreground"}`}
            >
              {s.title}
            </span>
            {i < STEPS.length - 1 && <div className="flex-1 h-px bg-border" />}
          </li>
        );
      })}
    </ol>
  );
}

function Field({
  label,
  required,
  ...rest
}: { label: string; required?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="space-y-1.5">
      <Label>
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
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

/** "$50,000" → 50000. Empty or invalid text → 0. */
function parseAmount(text: string): number {
  return Number(String(text).replace(/[^0-9.]/g, "")) || 0;
}

/** Whether the pool has enough idle money to pay this invoice's upfront amount. */
function poolHasRoom(pool: PoolRow, invoiceAmount: number): boolean {
  return pool.available_liquidity >= advanceFor(invoiceAmount);
}

/** One place the seller can be paid: a bank account or their wallet. */
type PayOption = { value: string; label: string };

function Step1({
  form,
  update,
  pools,
  payOptions,
  payTo,
}: {
  form: FormState;
  update: (p: Partial<FormState>) => void;
  pools: PoolRow[];
  payOptions: PayOption[];
  /** The selected option's value. */
  payTo: string;
}) {
  const amount = parseAmount(form.amount);
  const upfront = advanceFor(amount);
  const chosen = pools.find((p) => p.id === form.poolId) ?? null;
  const quoteFor = (p: PoolRow) =>
    quoteFee({
      invoiceAmount: amount,
      financingAmount: upfront,
      apyPct: p.target_apy,
      termDays: p.lock_days,
    });
  const quote = chosen && amount > 0 ? quoteFor(chosen) : null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field
        required
        label="Invoice Number"
        placeholder="INV-10027"
        value={form.invoiceNumber}
        onChange={(e) => update({ invoiceNumber: e.target.value })}
      />
      <Field
        required
        label="Amount"
        placeholder="$50,000"
        value={form.amount}
        onChange={(e) => update({ amount: e.target.value })}
      />
      <div className="space-y-1.5">
        <Label>
          Currency<span className="text-destructive ml-0.5">*</span>
        </Label>
        <select
          value={form.currency}
          onChange={(e) => update({ currency: e.target.value })}
          className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
        >
          {CURRENCIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>
      <Field
        required
        label="Due Date"
        type="date"
        value={form.dueDate}
        onChange={(e) => update({ dueDate: e.target.value })}
      />
      <div className="sm:col-span-2 space-y-2">
        <Label id="financing-option-label">
          Financing option<span className="text-destructive ml-0.5">*</span>
        </Label>
        {pools.length === 0 ? (
          <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            No financing pool is open right now.
          </p>
        ) : (
          <div
            role="radiogroup"
            aria-labelledby="financing-option-label"
            className="grid gap-2 sm:grid-cols-2"
          >
            {pools.map((p) => {
              const selected = p.id === form.poolId;
              const hasRoom = amount <= 0 || poolHasRoom(p, amount);
              return (
                <button
                  key={p.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  disabled={!hasRoom}
                  onClick={() => update({ poolId: p.id })}
                  className={cn(
                    "rounded-lg border p-3 text-left transition-colors",
                    selected
                      ? "border-primary bg-accent ring-1 ring-primary"
                      : "bg-card hover:border-primary/50",
                    !hasRoom && "cursor-not-allowed opacity-60 hover:border-border",
                  )}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold">{p.lock_days} days</span>
                    <span className="text-sm font-semibold text-primary">
                      {p.target_apy}% per year
                    </span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted-foreground">{p.name}</div>
                  <div className="mt-1.5 text-xs">
                    {!hasRoom ? (
                      <span className="text-destructive">Not enough capacity right now</span>
                    ) : amount > 0 ? (
                      <span className="text-foreground/80">
                        Fee {formatUsd(quoteFor(p).totalFee, 2)}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Enter the amount to see the fee</span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
        {quote && chosen && (
          <dl className="rounded-lg border bg-card-muted/40 divide-y text-sm">
            <QuoteRow
              k={`You receive now (${Math.round(ADVANCE_RATE * 100)}% of the invoice)`}
              v={formatUsd(upfront, 2)}
            />
            <QuoteRow
              k={`Investor yield (${chosen.target_apy}% per year for ${chosen.lock_days} days)`}
              v={`− ${formatUsd(quote.investorYield, 2)}`}
            />
            <QuoteRow
              k={`Platform fee (${PLATFORM_FEE_PCT}% of the invoice)`}
              v={`− ${formatUsd(quote.platformFee, 2)}`}
            />
            <QuoteRow
              k="You receive when your buyer pays"
              v={formatUsd(quote.sellerRemainder, 2)}
              bold
            />
          </dl>
        )}
      </div>
      <div className="sm:col-span-2 space-y-1.5">
        <Label htmlFor="payout-destination">
          Paid to<span className="text-destructive ml-0.5">*</span>
        </Label>
        <select
          id="payout-destination"
          value={payTo}
          onChange={(e) => update({ payTo: e.target.value })}
          className="h-10 w-full rounded-md border border-input bg-transparent px-3 text-sm"
        >
          {payOptions.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
        <p className="text-xs text-muted-foreground">
          Both payments for this invoice go here. It cannot be changed after you submit.
        </p>
      </div>
      <div className="sm:col-span-2">
        <Upload label="Invoice PDF" />
      </div>
    </div>
  );
}

function QuoteRow({ k, v, bold }: { k: string; v: string; bold?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <dt className={bold ? "font-medium" : "text-muted-foreground"}>{k}</dt>
      <dd className={cn("tabular-nums", bold ? "font-semibold" : "text-foreground/80")}>{v}</dd>
    </div>
  );
}

const MATCH_CHECKS = [
  "Carrier tracking (Maersk · DHL · FedEx APIs)",
  "Port / customs feed (UN/LOCODE · ICEGate)",
  "Bill of Lading registry match",
  "Invoice ↔ packing list line-item parity",
  "Duplicate-financing check (Marco Polo · Contour)",
  "Document authenticity (OCR + tamper hash)",
];

function Step2({
  form,
  update,
  confirmed,
  setConfirmed,
}: {
  form: FormState;
  update: (p: Partial<FormState>) => void;
  confirmed: boolean;
  setConfirmed: (v: boolean) => void;
}) {
  const [stage, setStage] = useState<"intro" | "matching" | "done">(confirmed ? "done" : "intro");
  const [progress, setProgress] = useState<number>(confirmed ? MATCH_CHECKS.length : 0);
  const baseValid = !!(
    form.shipmentId?.trim() &&
    form.carrier?.trim() &&
    form.fromCity.trim() &&
    form.toCity.trim()
  );

  function reset() {
    setConfirmed(false);
    setStage("intro");
    setProgress(0);
  }

  function runMatch() {
    if (!baseValid) {
      toast.error("Complete shipment fields first.");
      return;
    }
    setStage("matching");
    setProgress(0);
    MATCH_CHECKS.forEach((_, i) => {
      setTimeout(
        () => {
          setProgress(i + 1);
          if (i === MATCH_CHECKS.length - 1) {
            setTimeout(() => {
              setStage("done");
              setConfirmed(true);
            }, 350);
          }
        },
        (i + 1) * 500,
      );
    });
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-gradient-to-r from-primary/5 to-primary/10 p-3 flex items-center gap-3">
        <div className="size-9 rounded-lg bg-brand-gradient grid place-items-center text-white shrink-0">
          <ShieldCheck className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-foreground leading-tight">
            Shipment & Invoice Match
          </div>
          <div className="text-[11px] text-muted-foreground">
            External API cross-checks run before you can continue.
          </div>
        </div>
        <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Upload label="Bill of Lading" />
        <Upload label="Packing List" />
        <Upload label="AWB" />
        <Field
          required
          label="Shipment ID"
          placeholder="SHP-771"
          value={form.shipmentId}
          onChange={(e) => {
            update({ shipmentId: e.target.value });
            reset();
          }}
        />
        <Field
          required
          label="Carrier"
          placeholder="Maersk"
          value={form.carrier}
          onChange={(e) => {
            update({ carrier: e.target.value });
            reset();
          }}
        />
        {/* Optional cargo trade details: not part of the match check. */}
        <Field
          label="Trade Reference"
          placeholder="TF-2026-0412"
          value={form.tradeRef}
          onChange={(e) => update({ tradeRef: e.target.value })}
        />
        <Field
          label="Bill of Lading No."
          placeholder="MAEU240917553"
          value={form.blNumber}
          onChange={(e) => update({ blNumber: e.target.value })}
        />
        <Field
          label="Commodity"
          placeholder="Soybeans, 5,000 MT"
          value={form.commodity}
          onChange={(e) => update({ commodity: e.target.value })}
        />
        <Field
          label="Delivery Date"
          type="date"
          value={form.deliveryDate}
          onChange={(e) => update({ deliveryDate: e.target.value })}
        />
        <div className="grid grid-cols-2 gap-3 sm:col-span-2">
          <Field
            required
            label="From (Origin)"
            placeholder="Singapore"
            value={form.fromCity}
            onChange={(e) => {
              update({ fromCity: e.target.value });
              reset();
            }}
          />
          <Field
            required
            label="To (Destination)"
            placeholder="Rotterdam"
            value={form.toCity}
            onChange={(e) => {
              update({ toCity: e.target.value });
              reset();
            }}
          />
        </div>
      </div>

      {stage === "intro" && (
        <Button
          onClick={runMatch}
          disabled={!baseValid}
          className="w-full bg-brand-gradient text-white font-semibold"
        >
          <ShieldCheck className="size-4 mr-1.5" /> Run external verification & confirm match
        </Button>
      )}

      {(stage === "matching" || stage === "done") && (
        <div className="rounded-xl border bg-card-muted/40 p-3 space-y-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
            {stage === "matching" ? (
              <>
                <Loader2 className="size-4 text-primary animate-spin" /> Cross-checking shipment{" "}
                <span className="text-primary">{form.shipmentId}</span> ({form.carrier}) ·{" "}
                {form.fromCity} → {form.toCity}
              </>
            ) : (
              <>
                <CheckCircle2 className="size-4 text-success" /> All external checks passed
              </>
            )}
          </div>
          <div className="space-y-1.5">
            {MATCH_CHECKS.map((label, i) => {
              const done = i < progress;
              const active = i === progress && stage === "matching";
              return (
                <div
                  key={label}
                  className={`flex items-center gap-2 text-xs ${done ? "text-success" : active ? "text-foreground" : "text-muted-foreground/60"}`}
                >
                  {done ? (
                    <BadgeCheck className="size-3.5 shrink-0" />
                  ) : active ? (
                    <Loader2 className="size-3.5 animate-spin shrink-0" />
                  ) : (
                    <div className="size-3.5 rounded-full border border-muted-foreground/30 shrink-0" />
                  )}
                  <span>{label}</span>
                  {done && <span className="ml-auto text-[10px] font-mono">OK</span>}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="rounded-xl border bg-success/5 p-3 flex items-center gap-2 text-sm font-semibold text-success">
          <CheckCircle2 className="size-5" /> Shipment matches invoice — you can continue
        </div>
      )}
    </div>
  );
}

function DocuSignBanner({ product }: { product: string }) {
  return (
    <div className="rounded-xl border border-[#FFCC22]/60 bg-gradient-to-r from-[#FFF7D6] to-[#FFFDF2] p-3 flex items-center gap-3">
      <div className="size-9 rounded-lg bg-[#FFCC22] grid place-items-center text-[#1a1a1a] font-black text-sm shrink-0">
        DS
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-foreground leading-tight">
          Powered by DocuSign {product}
        </div>
        <div className="text-[11px] text-muted-foreground">
          Bank-grade, audit-logged, eIDAS &amp; ESIGN Act compliant.
        </div>
      </div>
      <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
    </div>
  );
}

function SumsubBanner({ product }: { product: string }) {
  return (
    <div className="rounded-xl border border-[#1E62F0]/30 bg-gradient-to-r from-[#EAF1FE] to-[#F6F9FF] p-3 flex items-center gap-3">
      <div className="size-9 rounded-lg bg-[#1E62F0] grid place-items-center text-white font-black text-sm shrink-0">
        S
      </div>
      <div className="min-w-0">
        <div className="text-[13px] font-semibold text-foreground leading-tight">
          Powered by Sumsub {product}
        </div>
        <div className="text-[11px] text-muted-foreground">
          FATF-aligned KYC/AML, 220+ jurisdictions, perpetual monitoring.
        </div>
      </div>
      <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
    </div>
  );
}

function Step3({ form, update }: { form: FormState; update: (p: Partial<FormState>) => void }) {
  const [stage, setStage] = useState<"intro" | "verifying" | "done">("intro");

  function start() {
    if (!form.buyer.trim()) {
      toast.error("Enter buyer legal name first.");
      return;
    }
    setStage("verifying");
    setTimeout(() => setStage("done"), 1800);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border bg-gradient-to-r from-primary/5 to-primary/10 p-3 flex items-center gap-3">
        <div className="size-9 rounded-lg bg-brand-gradient grid place-items-center text-white shrink-0">
          <ShieldCheck className="size-4" />
        </div>
        <div className="min-w-0">
          <div className="text-[13px] font-semibold text-foreground leading-tight">
            Buyer Profile Verification
          </div>
          <div className="text-[11px] text-muted-foreground">
            KYB · UBO · AML · sanctions · payment reliability lookup. Attached to this receivable
            for financier review.
          </div>
        </div>
        <Lock className="size-4 text-muted-foreground ml-auto shrink-0" />
      </div>

      {stage === "intro" && (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              required
              label="Buyer Legal Name"
              placeholder="As on invoice"
              value={form.buyer}
              onChange={(e) => update({ buyer: e.target.value })}
            />
            <Field
              label="Buyer Jurisdiction"
              placeholder="e.g. United Kingdom"
              value={form.buyerJurisdiction}
              onChange={(e) => update({ buyerJurisdiction: e.target.value })}
            />
            <Field
              label="Buyer Registration No."
              placeholder="Company number / LEI"
              value={form.buyerRegNo}
              onChange={(e) => update({ buyerRegNo: e.target.value })}
            />
            <Field
              label="Buyer Procurement Contact"
              placeholder="name@buyer.com"
              value={form.buyerContact}
              onChange={(e) => update({ buyerContact: e.target.value })}
            />
          </div>
          <div className="rounded-lg bg-card-muted/50 p-3 text-xs text-muted-foreground space-y-1">
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Automated KYB lookup from public
              registries (ACRA, Companies House, OpenCorporates)
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Ultimate beneficial owner (UBO)
              verification
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Sanctions, PEP &amp; adverse media
              screening (OFAC, EU, UN)
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Credit rating &amp; financial health
              from D&amp;B / Coface
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Payment reliability index from prior
              receivables
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Dispute &amp; confirmation
              responsiveness history
            </div>
            <div className="flex items-center gap-2">
              <BadgeCheck className="size-3.5 text-success" /> Perpetual monitoring &amp;
              re-screening alerts
            </div>
          </div>
          <Button onClick={start} className="w-full bg-brand-gradient text-white font-semibold">
            <ShieldCheck className="size-4 mr-1.5" /> Verify Buyer Profile
          </Button>
        </>
      )}

      {stage === "verifying" && (
        <div className="py-8 space-y-3">
          <div className="flex items-center gap-3 text-sm">
            <Loader2 className="size-5 text-primary animate-spin shrink-0" /> Pulling registry &amp;
            UBO data for <b>{form.buyer}</b>…
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <ShieldCheck className="size-5 shrink-0" /> Screening: sanctions · PEP · adverse media
          </div>
          <div className="flex items-center gap-3 text-sm text-muted-foreground">
            <Smartphone className="size-5 shrink-0" /> Cross-checking against prior receivables…
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="rounded-xl border bg-success/5 p-4 space-y-2">
          <div className="flex items-center gap-2 font-semibold text-success">
            <CheckCircle2 className="size-5" /> Buyer profile verified · {form.buyer}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs text-muted-foreground">
            <div>
              KYB <span className="text-success font-medium block">Cleared</span>
            </div>
            <div>
              UBO <span className="text-success font-medium block">3 verified</span>
            </div>
            <div>
              Sanctions / PEP <span className="text-success font-medium block">No hits</span>
            </div>
            <div>
              Adverse media <span className="text-success font-medium block">No hits</span>
            </div>
            <div>
              Credit rating <span className="text-foreground font-medium block">A-</span>
            </div>
            <div>
              Reliability index <span className="text-foreground font-medium block">94%</span>
            </div>
            <div>
              Avg days past due <span className="text-foreground font-medium block">2d</span>
            </div>
            <div>
              Dispute rate <span className="text-foreground font-medium block">0.5%</span>
            </div>
            <div>
              Risk band <span className="text-success font-medium block">Low</span>
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground pt-1 border-t flex items-center gap-1">
            <Mail className="size-3" /> Buyer profile attached to this receivable for financier
            review
          </div>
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
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            3 pages
          </span>
        </div>
        <div className="p-5 text-sm leading-relaxed text-foreground/85 max-h-56 overflow-y-auto space-y-3">
          <div className="text-center pb-2 border-b">
            <div className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground">
              Pledge &amp; Assignment Agreement
            </div>
            <div className="font-semibold text-foreground mt-1">
              Receivable Financing · TMX Collateral
            </div>
          </div>
          <p>
            This Agreement is executed between <b>Acme Trading Pte Ltd</b> ("Merchant") and{" "}
            <b>TMX Capital Partners</b> ("Financer") via DocuSign eSignature on behalf of the
            parties identified.
          </p>
          <p>
            1. The Merchant hereby pledges, assigns and transfers to the Financer all rights, title
            and interest in the Receivable, together with all proceeds and underlying shipment
            documentation.
          </p>
          <p>
            2. Upon financing disbursement, repayment proceeds from the Buyer shall be routed to the
            controlled settlement account for distribution per the financing schedule.
          </p>
          <p>
            3. The Merchant warrants the Receivable is free of encumbrance and not pledged
            elsewhere.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-3 border-t mt-3">
            <div>
              <div className="text-[10px] uppercase text-muted-foreground tracking-wider">
                Merchant Signer
              </div>
              <div className="font-medium">Jane Tan · CFO</div>
              <div className="text-[11px] text-muted-foreground">jane@acme.com</div>
            </div>
            <div>
              <div className="text-[10px] uppercase text-muted-foreground tracking-wider">
                Counter-signer
              </div>
              <div className="font-medium">TMX Operations</div>
              <div className="text-[11px] text-muted-foreground">ops@tmx.collateral</div>
            </div>
          </div>
        </div>
      </div>

      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          checked={agree}
          onChange={(e) => setAgree(e.target.checked)}
          className="mt-1"
        />
        <span>
          I authorize DocuSign to route this envelope to the signers listed above and accept the
          financing terms.
        </span>
      </label>
      <div className="text-[11px] text-muted-foreground flex items-center gap-1">
        <ExternalLink className="size-3" /> Envelope will be sealed with audit certificate on
        submit.
      </div>
    </div>
  );
}
