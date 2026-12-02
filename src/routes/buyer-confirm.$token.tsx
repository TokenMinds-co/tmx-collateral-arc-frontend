import { TmxLogo } from "@/components/tmx-logo";
import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ShieldCheck,
  FileText,
  User,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────

const API_BASE =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_URL) ||
  "http://localhost:8000";

// ─── Types ────────────────────────────────────────────────────────────────────

type ConfirmDetails = {
  ar_number: string;
  buyer_name: string;
  invoice_amount: number;
  financing_amount: number;
  due_date: string;
  merchant_name: string | null;
};

type KycData = {
  fullName: string;
  dateOfBirth: string;
  documentType: string;
  documentNumber: string;
  nationality: string;
};

type Step = "review" | "kyc" | "done" | "error";

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/buyer-confirm/$token")({
  component: BuyerConfirmPage,
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

// ─── Component ────────────────────────────────────────────────────────────────

function BuyerConfirmPage() {
  const { token } = Route.useParams();

  const [step, setStep] = useState<Step>("review");
  const [details, setDetails] = useState<ConfirmDetails | null>(null);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [alreadyConfirmed, setAlreadyConfirmed] = useState<{
    ar_number: string;
    buyer_name: string;
  } | null>(null);

  // Fetched lazily when user first visits (triggered on mount via useEffect-like pattern below)
  const [fetched, setFetched] = useState(false);

  // KYC form state
  const [kyc, setKyc] = useState<KycData>({
    fullName: "",
    dateOfBirth: "",
    documentType: "Passport",
    documentNumber: "",
    nationality: "",
  });
  const [kycVerifying, setKycVerifying] = useState(false);
  const [kycPassed, setKycPassed] = useState(false);

  // Dispute state
  const [isDispute, setIsDispute] = useState(false);
  const [disputeReason, setDisputeReason] = useState("");
  const [showDisputeForm, setShowDisputeForm] = useState(false);

  // Final submit state
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  // ── Fetch details on first render ─────────────────────────────────────────

  if (!fetched) {
    setFetched(true);
    setLoadingDetails(true);
    fetch(`${API_BASE}/api/public/buyer-confirm/${token}/details`)
      .then(async (res) => {
        if (res.status === 409) {
          const body = await res.json().catch(() => ({}));
          const msg = body?.message ?? body?.error ?? {};
          // NestJS wraps ConflictException body under `response`
          const payload = typeof msg === "object" ? msg : body;
          setAlreadyConfirmed({
            ar_number: payload?.ar_number ?? body?.ar_number ?? "—",
            buyer_name: payload?.buyer_name ?? body?.buyer_name ?? "—",
          });
          return null;
        }
        if (!res.ok) {
          const body = await res.json().catch(() => ({}));
          throw new Error(body?.message ?? `HTTP ${res.status}`);
        }
        return res.json() as Promise<ConfirmDetails>;
      })
      .then((data) => {
        if (!data) return;
        setDetails(data);
        // Pre-fill full name from buyer name
        setKyc((prev) => ({ ...prev, fullName: data.buyer_name }));
      })
      .catch((e: Error) => setDetailsError(e.message))
      .finally(() => setLoadingDetails(false));
  }

  // ── Simulate KYC verification ─────────────────────────────────────────────

  const runKycVerification = () => {
    if (!kyc.fullName || !kyc.dateOfBirth || !kyc.documentNumber || !kyc.nationality) return;
    setKycVerifying(true);
    setTimeout(() => {
      setKycVerifying(false);
      setKycPassed(true);
      // Auto-advance to done after 0.8 s
      setTimeout(() => setStep("done"), 800);
    }, 1800);
  };

  // ── Submit to backend ─────────────────────────────────────────────────────

  // The confirmation must be sent once. The auto-submit helper re-mounts after
  // the request finishes, which used to send it a second time and show an
  // "already confirmed" error on a confirmation that had succeeded.
  const submittedRef = useRef(false);

  const handleSubmit = async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch(`${API_BASE}/api/public/buyer-confirm/${token}/confirm-with-kyc`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isDispute ? "dispute" : "confirm",
          disputeReason: isDispute ? disputeReason : undefined,
          ...kyc,
        }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body?.message ?? `HTTP ${res.status}`);
      }
    } catch (e: any) {
      submittedRef.current = false; // allow Retry after a real failure
      setSubmitError(e.message ?? "Something went wrong");
      setSubmitting(false);
      return;
    }
    setSubmitting(false);
  };

  // ── Render ────────────────────────────────────────────────────────────────

  if (loadingDetails) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 py-12">
          <Loader2 className="size-8 animate-spin text-muted-foreground" />
          <p className="text-sm text-muted-foreground">Loading invoice details…</p>
        </div>
      </Shell>
    );
  }

  if (alreadyConfirmed) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-4 py-10 text-center">
          <div className="size-14 rounded-full bg-green-100 grid place-items-center">
            <CheckCircle2 className="size-7 text-green-600" />
          </div>
          <div>
            <h2 className="text-lg font-semibold">Already Confirmed</h2>
            <p className="text-sm text-muted-foreground mt-1 max-w-xs">
              Invoice <span className="font-medium">{alreadyConfirmed.ar_number}</span> has already
              been confirmed by <span className="font-medium">{alreadyConfirmed.buyer_name}</span>.
              No further action is needed.
            </p>
          </div>
          <p className="text-xs text-muted-foreground">
            If you believe this is a mistake, please contact your account manager.
          </p>
        </div>
      </Shell>
    );
  }

  if (detailsError || !details) {
    return (
      <Shell>
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertTriangle className="size-10 text-destructive" />
          <h2 className="text-lg font-semibold">Link Expired or Invalid</h2>
          <p className="text-sm text-muted-foreground max-w-xs">
            {detailsError ??
              "This confirmation link is invalid or has already been used. Please contact your account manager for assistance."}
          </p>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      {/* ── Step indicator ── */}
      <StepBar current={step} />

      {/* ── Step 1: Review Invoice ── */}
      {step === "review" && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold mb-1">Review Invoice</h2>
            <p className="text-sm text-muted-foreground">
              Please review the invoice details below. If everything is correct, proceed to identity
              verification.
            </p>
          </div>

          <div className="rounded-xl border divide-y text-sm">
            <InfoRow label="Invoice Number" value={details.ar_number} />
            <InfoRow label="Buyer Name" value={details.buyer_name} />
            <InfoRow label="Merchant" value={details.merchant_name ?? "—"} />
            <InfoRow label="Invoice Amount" value={fmt(details.invoice_amount)} />
            <InfoRow label="Financing Amount" value={fmt(details.financing_amount)} />
            <InfoRow label="Due Date" value={details.due_date} />
          </div>

          {/* Dispute form toggle */}
          {showDisputeForm ? (
            <div className="space-y-3">
              <label className="text-sm font-medium">Reason for dispute</label>
              <textarea
                className="w-full rounded-lg border p-3 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-ring"
                rows={4}
                value={disputeReason}
                onChange={(e) => setDisputeReason(e.target.value)}
                placeholder="Describe the issue with this invoice…"
              />
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowDisputeForm(false)}
                >
                  Cancel
                </Button>
                <Button
                  className="flex-1 bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  disabled={!disputeReason.trim()}
                  onClick={async () => {
                    setIsDispute(true);
                    setStep("kyc");
                  }}
                >
                  Continue to KYC
                </Button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <Button
                className="w-full"
                onClick={() => {
                  setIsDispute(false);
                  setStep("kyc");
                }}
              >
                <ShieldCheck className="size-4 mr-2" />
                Confirm &amp; Continue to Verification
              </Button>
              <Button
                variant="outline"
                className="w-full text-destructive border-destructive/30 hover:bg-destructive/10"
                onClick={() => setShowDisputeForm(true)}
              >
                <AlertTriangle className="size-4 mr-2" />
                Raise a Dispute
              </Button>
            </div>
          )}
        </div>
      )}

      {/* ── Step 2: KYC ── */}
      {step === "kyc" && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold mb-1">Identity Verification</h2>
            <p className="text-sm text-muted-foreground">
              {isDispute
                ? "To file a dispute, we need to verify your identity first."
                : "Please provide your details to complete identity verification before confirming."}
            </p>
          </div>

          {kycPassed ? (
            <div className="flex flex-col items-center gap-3 py-6">
              <CheckCircle2 className="size-14 text-green-500" />
              <p className="text-base font-semibold text-green-700">Identity Verified!</p>
              <p className="text-sm text-muted-foreground">Proceeding to confirmation…</p>
            </div>
          ) : kycVerifying ? (
            <div className="flex flex-col items-center gap-3 py-8">
              <Loader2 className="size-10 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Verifying your identity…</p>
            </div>
          ) : (
            <div className="space-y-4">
              <Field label="Full Name *">
                <input
                  type="text"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
                  value={kyc.fullName}
                  onChange={(e) => setKyc((p) => ({ ...p, fullName: e.target.value }))}
                  placeholder="As it appears on your ID document"
                />
              </Field>
              <Field label="Date of Birth *">
                <input
                  type="date"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
                  value={kyc.dateOfBirth}
                  onChange={(e) => setKyc((p) => ({ ...p, dateOfBirth: e.target.value }))}
                />
              </Field>
              <Field label="Nationality *">
                <input
                  type="text"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
                  value={kyc.nationality}
                  onChange={(e) => setKyc((p) => ({ ...p, nationality: e.target.value }))}
                  placeholder="e.g. United States, Singapore"
                />
              </Field>
              <Field label="Document Type *">
                <select
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
                  value={kyc.documentType}
                  onChange={(e) => setKyc((p) => ({ ...p, documentType: e.target.value }))}
                >
                  <option>Passport</option>
                  <option>National ID</option>
                  <option>Driver&apos;s License</option>
                </select>
              </Field>
              <Field label="Document Number *">
                <input
                  type="text"
                  className="w-full rounded-lg border border-input px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring bg-background"
                  value={kyc.documentNumber}
                  onChange={(e) => setKyc((p) => ({ ...p, documentNumber: e.target.value }))}
                  placeholder="e.g. A12345678"
                />
              </Field>

              <div className="flex gap-2 pt-1">
                <Button variant="outline" className="flex-1" onClick={() => setStep("review")}>
                  Back
                </Button>
                <Button
                  className="flex-1"
                  disabled={
                    !kyc.fullName || !kyc.dateOfBirth || !kyc.documentNumber || !kyc.nationality
                  }
                  onClick={runKycVerification}
                >
                  <ShieldCheck className="size-4 mr-2" />
                  Verify Identity
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── Step 3: Done ── */}
      {step === "done" && (
        <div className="space-y-5">
          <div>
            <h2 className="text-xl font-semibold mb-1">
              {isDispute ? "Submit Dispute" : "Confirm Invoice"}
            </h2>
            <p className="text-sm text-muted-foreground">
              {isDispute
                ? "Your dispute will be submitted along with your verified identity information."
                : "Your identity has been verified. Please confirm to finalise."}
            </p>
          </div>

          {/* Summary */}
          <div className="rounded-xl border divide-y text-sm">
            <div className="px-4 py-2 bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Invoice
            </div>
            <InfoRow label="Invoice #" value={details.ar_number} />
            <InfoRow label="Amount" value={fmt(details.invoice_amount)} />
            <InfoRow label="Due Date" value={details.due_date} />
            <div className="px-4 py-2 bg-muted/30 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              KYC
            </div>
            <InfoRow label="Name" value={kyc.fullName} />
            <InfoRow label="Document" value={`${kyc.documentType}: ${kyc.documentNumber}`} />
            <InfoRow label="Nationality" value={kyc.nationality} />
            <InfoRow label="KYC Status" value="✅ Passed" />
          </div>

          {isDispute && (
            <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <span className="font-semibold">Dispute reason:</span> {disputeReason}
            </div>
          )}

          {submitError && (
            <div className="rounded-lg bg-destructive/10 border border-destructive/20 p-3 text-sm text-destructive">
              {submitError}
            </div>
          )}

          {submitting ? (
            <div className="flex items-center gap-2 justify-center py-4">
              <Loader2 className="size-5 animate-spin" />
              <span className="text-sm">Submitting…</span>
            </div>
          ) : submitError ? (
            <Button className="w-full" onClick={handleSubmit}>
              Retry
            </Button>
          ) : (
            <SuccessPanel isDispute={isDispute} arNumber={details.ar_number} />
          )}

          {!submitError && !submitting && (
            <div className="hidden">
              {/* Auto-submit on mount */}
              <AutoSubmit onSubmit={handleSubmit} />
            </div>
          )}
        </div>
      )}

      {step === "error" && (
        <div className="flex flex-col items-center gap-3 py-10 text-center">
          <AlertTriangle className="size-10 text-destructive" />
          <h2 className="text-lg font-semibold">Something went wrong</h2>
          <p className="text-sm text-muted-foreground">Please contact your account manager.</p>
        </div>
      )}
    </Shell>
  );
}

// ── Auto-submit on step "done" mount ─────────────────────────────────────────

function AutoSubmit({ onSubmit }: { onSubmit: () => void }) {
  const [called, setCalled] = useState(false);
  if (!called) {
    setCalled(true);
    // Small delay so the component renders first
    setTimeout(onSubmit, 100);
  }
  return null;
}

// ── Sub-components ────────────────────────────────────────────────────────────

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-start justify-center py-12 px-4">
      <div className="w-full max-w-lg">
        {/* Logo */}
        <div className="mb-6">
          <TmxLogo height={16} />
        </div>

        <div className="bg-white rounded-2xl shadow-sm border p-6 sm:p-8">{children}</div>

        <p className="text-center text-xs text-muted-foreground mt-4">
          Secure &middot; Powered by TMX Collateral &middot; For questions contact your account
          manager
        </p>
      </div>
    </div>
  );
}

const STEPS: { key: Step; icon: React.ReactNode; label: string }[] = [
  { key: "review", icon: <FileText className="size-3.5" />, label: "Review" },
  { key: "kyc", icon: <User className="size-3.5" />, label: "Verify ID" },
  { key: "done", icon: <CheckCircle2 className="size-3.5" />, label: "Done" },
];

function StepBar({ current }: { current: Step }) {
  const idx = STEPS.findIndex((s) => s.key === current);
  return (
    <div className="flex items-center gap-1 mb-6">
      {STEPS.map((s, i) => (
        <div key={s.key} className="flex items-center gap-1 flex-1 last:flex-none">
          <div
            className={cn(
              "flex items-center gap-1.5 text-xs font-medium px-2.5 py-1.5 rounded-full",
              i < idx
                ? "bg-green-100 text-green-700"
                : i === idx
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground",
            )}
          >
            {s.icon}
            {s.label}
          </div>
          {i < STEPS.length - 1 && (
            <ChevronRight
              className={cn(
                "size-3 flex-1",
                i < idx ? "text-green-500" : "text-muted-foreground/40",
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between px-4 py-2.5 gap-3">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-xs font-medium text-right">{value}</span>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-foreground">{label}</label>
      {children}
    </div>
  );
}

function SuccessPanel({ isDispute, arNumber }: { isDispute: boolean; arNumber: string }) {
  return (
    <div className="flex flex-col items-center gap-3 py-4 text-center">
      <CheckCircle2 className="size-12 text-green-500" />
      <h3 className="font-semibold text-base">
        {isDispute ? "Dispute Submitted" : "Invoice Confirmed"}
      </h3>
      <p className="text-sm text-muted-foreground max-w-xs">
        {isDispute
          ? `Your dispute for invoice ${arNumber} has been recorded. Our team will review it and contact you.`
          : `Thank you! Invoice ${arNumber} has been confirmed. The financing platform has been notified.`}
      </p>
    </div>
  );
}
