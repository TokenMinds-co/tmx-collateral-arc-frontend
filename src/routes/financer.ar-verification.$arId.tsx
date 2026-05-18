import { createFileRoute, Link, useNavigate, notFound, useRouter } from "@tanstack/react-router";
import { PageHeader, StatusBadge, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { arVerifications, financingDecisions, buyerProfiles, financerMerchants } from "@/lib/mock-data";
import {
  ArrowLeft, ShieldCheck, Building2, Users, FileSignature, Truck, Lock, Check, X,
  FileDown, ExternalLink, Clock, AlertCircle, BadgeCheck, Banknote, Network, Hash,
  Fingerprint, ScrollText, Globe2, TrendingUp, MapPin, CalendarDays, Scale,
} from "lucide-react";
import type { ReactNode } from "react";
import { useState } from "react";

export const Route = createFileRoute("/financer/ar-verification/$arId")({
  loader: ({ params }) => {
    const ar = arVerifications.find((a) => a.id === params.arId);
    if (!ar) throw notFound();
    return { ar };
  },
  component: ARReviewPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-10">
        <h2 className="text-xl font-semibold mb-2">Could not load AR</h2>
        <p className="text-sm text-muted-foreground mb-4">{error.message}</p>
        <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
      </div>
    );
  },
  notFoundComponent: () => {
    const { arId } = Route.useParams();
    return (
      <div className="p-10">
        <h2 className="text-xl font-semibold">AR {arId} not found</h2>
        <Link to="/financer/ar-verification" className="text-primary text-sm mt-2 inline-block">← Back to AR verification</Link>
      </div>
    );
  },
});

function ARReviewPage() {
  const { ar } = Route.useLoaderData();
  const navigate = useNavigate();
  const [note, setNote] = useState("");

  const decision = financingDecisions.find((d) => d.ar === ar.id);
  const merchant = financerMerchants.find((m) => m.name === ar.merchant);
  const buyer = buyerProfiles[(ar.id.charCodeAt(ar.id.length - 1)) % buyerProfiles.length];

  const invoiceNo = `INV-1${ar.id.slice(-4)}`;
  const amount = decision?.requested ?? 75000 + (ar.score * 250);
  const tone =
    ar.status === "Verified" ? "from-emerald-500 to-teal-500"
    : ar.status === "Pending" ? "from-amber-500 to-orange-500"
    : "from-rose-500 to-red-500";

  const pillars = [
    { icon: <Building2 className="size-4" />, name: "Merchant", score: 100, status: "Passed", items: ["KYB complete (ACRA reg #201924876K)", `Trade license valid · ${merchant?.kyc ?? "Verified"}`, "UBO disclosed · 4 individuals"] },
    { icon: <Users className="size-4" />, name: "Buyer", score: 92, status: "Passed", items: [`Credit rating ${buyer.credit} · ${buyer.history}`, `${buyer.invoices} prior invoices · 0 disputes`, "Sanctions screen clear (OFAC, EU, UN)"] },
    { icon: <FileSignature className="size-4" />, name: "Invoice", score: 88, status: "Passed", items: [`${invoiceNo} · PO-7741 matched`, "VAT/GST reconciled · IRAS filing Q1", "Hash anchored to chain · 0x9af2…c12b"] },
    { icon: <Truck className="size-4" />, name: "Shipment", score: ar.score >= 80 ? 85 : 64, status: ar.score >= 80 ? "Passed" : "Review", items: ["B/L #SGSIN-7741 issued · Maersk", "Insurance: Allianz · 110% CIF", ar.score >= 80 ? "ETA confirmed Jun 18, 2026" : "Customs hold flagged · 2d delay"] },
    { icon: <Lock className="size-4" />, name: "Collateral", score: 100, status: "Passed", items: ["AR ownership confirmed", "UCC/Lien check clear · ACRA", "Pledge agreement signed · DocuSign"] },
  ];

  const timeline = [
    { label: "AR Submitted", who: "Merchant Portal", when: "May 14, 09:42", done: true },
    { label: "KYB & UBO Verified", who: "Sumsub · Auto", when: "May 14, 09:46", done: true },
    { label: "Invoice & PO Matched", who: "Document Engine", when: "May 14, 09:51", done: true },
    { label: "Buyer Credit Pulled", who: "Dun & Bradstreet", when: "May 14, 10:03", done: true },
    { label: "Shipment Evidence Reviewed", who: "Trade Ops", when: ar.status === "Verified" ? "May 14, 10:18" : "—", done: ar.status === "Verified" },
    { label: "Underwriter Decision", who: "Credit Committee", when: ar.status === "Verified" ? "May 14, 10:24" : "Pending", done: ar.status === "Verified" },
    { label: "Escrow Funded", who: "Treasury · MPC", when: ar.status === "Verified" ? "May 14, 10:31" : "—", done: ar.status === "Verified" },
  ];

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <button
        onClick={() => navigate({ to: "/financer/ar-verification" })}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-4"
      >
        <ArrowLeft className="size-4" /> Back to AR Verification
      </button>

      {/* Header */}
      <div className="flex flex-col lg:flex-row gap-4 lg:items-start lg:justify-between mb-8">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] text-primary mb-2">Receivable · {ar.id}</div>
          <h1 className="text-[28px] sm:text-[34px] font-bold tracking-tight leading-tight">AR Review &amp; Collateral Approval</h1>
          <p className="mt-2 text-sm text-muted-foreground max-w-2xl">
            Full underwriting workflow — verification pillars, compliance screening, collateral pledge, and financing decision for invoice {invoiceNo}.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <StatusBadge status={ar.status} />
          <Button variant="outline" size="sm"><FileDown className="size-4" /> Export Audit</Button>
          <Button variant="outline" size="sm"><ExternalLink className="size-4" /> View on Explorer</Button>
        </div>
      </div>

      {/* KPI strip */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <div className={`rounded-2xl p-5 text-white bg-gradient-to-br ${tone} shadow-elevated relative overflow-hidden`}>
          <div className="absolute -top-8 -right-8 size-32 rounded-full bg-white/10 blur-2xl" />
          <div className="text-[11px] uppercase tracking-wider text-white/80 font-semibold relative">Receivable Amount</div>
          <div className="text-3xl font-bold mt-2 relative">${amount.toLocaleString()}</div>
          <div className="text-xs text-white/80 mt-1 relative">USD → USDC settlement</div>
        </div>
        <KpiTile label="Verification Score" value={`${ar.score}/100`} hint={ar.score >= 85 ? "Above approval threshold" : ar.score >= 70 ? "Borderline — manual review" : "Below threshold"} />
        <KpiTile label="Merchant" value={ar.merchant} hint={`${merchant?.activeAR ?? 4} active ARs · ${merchant?.risk ?? "Low"} risk`} />
        <KpiTile label="Buyer" value={buyer.name} hint={`${buyer.country} · ${buyer.credit}`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Decision panel */}
          {ar.status !== "Verified" && (
            <div className="rounded-2xl border-2 border-warning/40 bg-warning/5 p-6 shadow-soft">
              <div className="flex items-start gap-4">
                <div className="size-11 rounded-xl bg-warning/15 text-warning-foreground grid place-items-center">
                  <ShieldCheck className="size-5" />
                </div>
                <div className="flex-1">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-warning-foreground">Policy · COL-AR-001</div>
                  <h3 className="text-lg font-bold mt-0.5">Underwriter Decision Required</h3>
                  <p className="text-sm text-foreground/70 mt-1">
                    This receivable has passed automated screening and requires a credit officer's approval before financing can be released to escrow.
                  </p>
                  <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Optional decision note…"
                    className="mt-4 w-full rounded-lg border bg-background px-3 py-2 text-sm min-h-[72px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <div className="flex flex-wrap gap-2 mt-3">
                    <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/5"><X className="size-4" /> Reject</Button>
                    <Button variant="outline">Request More Info</Button>
                    <Button className="bg-brand-gradient text-white shadow-glow"><Check className="size-4" /> Approve Financing</Button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Verification pillars */}
          <SectionCard title="Five-Pillar Verification" description="Each pillar contributes to the composite verification score">
            <div className="space-y-3">
              {pillars.map((p) => (
                <div key={p.name} className="rounded-xl border bg-card/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2.5">
                      <div className="size-8 rounded-lg bg-brand-gradient text-white grid place-items-center">{p.icon}</div>
                      <div>
                        <div className="font-semibold text-sm">{p.name} Verification</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{p.score}/100</div>
                      </div>
                    </div>
                    <StatusBadge status={p.status} />
                  </div>
                  <ul className="space-y-1 mt-2 ml-10.5 pl-0.5">
                    {p.items.map((it) => (
                      <li key={it} className="flex items-center gap-2 text-xs text-foreground/80">
                        <Check className="size-3 text-success shrink-0" /> {it}
                      </li>
                    ))}
                  </ul>
                  <div className="mt-3 h-1 rounded-full bg-muted overflow-hidden">
                    <div className={`h-full ${p.score >= 85 ? "bg-success" : p.score >= 70 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${p.score}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </SectionCard>

          {/* Invoice & PO */}
          <div className="grid sm:grid-cols-2 gap-6">
            <SectionCard title="Invoice Details">
              <DetailRow label="Invoice No" value={invoiceNo} />
              <DetailRow label="Purchase Order" value="PO-7741" />
              <DetailRow label="Issue Date" value="May 12, 2026" />
              <DetailRow label="Due Date" value="Jul 10, 2026" />
              <DetailRow label="Tenor" value="59 days" />
              <DetailRow label="Currency" value="USD" />
              <DetailRow label="Tax" value="7% GST · $5,250" />
              <DetailRow label="Doc Hash" value="0x9af2…c12b" mono last />
            </SectionCard>
            <SectionCard title="Collateral & Pledge">
              <DetailRow label="Collateral Type" value="Trade Receivable" />
              <DetailRow label="Pledge Ratio" value="80% LTV" />
              <DetailRow label="UCC Filing" value="Clear · ACRA verified" />
              <DetailRow label="Pledge Agreement" value="CTR-2210 · Signed" />
              <DetailRow label="Custody" value="Self-Custody MPC · 3-of-5" />
              <DetailRow label="Recourse" value="Limited recourse to merchant" />
              <DetailRow label="Insurance" value="Allianz · 110% CIF" />
              <DetailRow label="Buyer Acknowledgment" value="Received May 13" last />
            </SectionCard>
          </div>

          {/* Compliance */}
          <SectionCard title="Compliance & Risk Screening" description="Automated checks across sanctions, AML, and jurisdictional rules">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: "AML / KYT", value: "Passed", icon: <ShieldCheck className="size-4" /> },
                { label: "Sanctions", value: "No Match", icon: <Scale className="size-4" /> },
                { label: "Wallet Screen", value: "Passed", icon: <Fingerprint className="size-4" /> },
                { label: "Risk Score", value: "Low", icon: <TrendingUp className="size-4" /> },
              ].map((c) => (
                <div key={c.label} className="rounded-xl border bg-success/5 p-4">
                  <div className="flex items-center gap-2 text-success">
                    {c.icon}<span className="text-sm font-semibold">{c.value}</span>
                  </div>
                  <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-2 font-semibold">{c.label}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-2">
              {["Max transfer threshold", "Approved destination wallet", "Region validation (SG ↔ DE)", "PEP screening clear", "Adverse media · 0 hits"].map((r) => (
                <span key={r} className="text-xs px-2.5 py-1 rounded-full bg-muted text-foreground/80">{r}</span>
              ))}
            </div>
          </SectionCard>

          {/* Financing terms */}
          <SectionCard title="Proposed Financing Terms">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Stat label="Advance" value={`$${(amount * 0.85).toLocaleString(undefined,{maximumFractionDigits:0})}`} sub="85% of face" />
              <Stat label="APR" value="9.20%" sub="Risk-adjusted" />
              <Stat label="Tenor" value="59d" sub="Matches invoice" />
              <Stat label="Reserve" value="15%" sub="Held in escrow" />
              <Stat label="Origination Fee" value="0.75%" />
              <Stat label="Settlement Asset" value="USDC" sub="Polygon" />
              <Stat label="Repayment Source" value="Direct buyer" />
              <Stat label="Expected Margin" value="2.4%" sub="Net of cost" />
            </div>
          </SectionCard>
        </div>

        {/* Side column */}
        <div className="space-y-6">
          <SectionCard title="Workflow Timeline">
            <ol className="space-y-4">
              {timeline.map((t, i) => (
                <li key={i} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`size-5 rounded-full grid place-items-center ring-2 ${t.done ? "bg-success text-white ring-success/30" : "bg-muted text-muted-foreground ring-border"}`}>
                      {t.done ? <Check className="size-3" /> : <Clock className="size-3" />}
                    </div>
                    {i < timeline.length - 1 && <div className={`w-px flex-1 mt-1 ${t.done ? "bg-success/40" : "bg-border"}`} />}
                  </div>
                  <div className="pb-4">
                    <div className="text-sm font-semibold">{t.label}</div>
                    <div className="text-xs text-muted-foreground">{t.who}</div>
                    <div className="text-[11px] text-muted-foreground font-mono mt-0.5">{t.when}</div>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard title="Parties">
            <Party icon={<Building2 className="size-4" />} role="Merchant (Originator)" name={ar.merchant} sub="Singapore · ACRA #201924876K" />
            <Party icon={<Users className="size-4" />} role="Buyer (Obligor)" name={buyer.name} sub={`${buyer.country} · ${buyer.credit}`} />
            <Party icon={<Banknote className="size-4" />} role="Financier" name="TMX Collateral SPV-3" sub="Singapore VCC" />
            <Party icon={<Lock className="size-4" />} role="Custodian" name="Self-Custody MPC" sub="3-of-5 multisig" last />
          </SectionCard>

          <SectionCard title="On-Chain Anchors">
            <DetailRow label="Network" value="Polygon Mainnet" icon={<Network className="size-3.5" />} />
            <DetailRow label="Doc Hash" value="0x9af2c2…12b" mono icon={<Hash className="size-3.5" />} />
            <DetailRow label="Pledge Tx" value="0x71be…8a0f" mono icon={<ScrollText className="size-3.5" />} />
            <DetailRow label="Block" value="#62,481,221" mono icon={<BadgeCheck className="size-3.5" />} last />
          </SectionCard>

          <SectionCard title="Jurisdictions">
            <div className="space-y-2 text-sm">
              <div className="flex items-center gap-2"><Globe2 className="size-4 text-primary" /><span>Origination · <strong>Singapore (MAS)</strong></span></div>
              <div className="flex items-center gap-2"><MapPin className="size-4 text-primary" /><span>Buyer · <strong>{buyer.country}</strong></span></div>
              <div className="flex items-center gap-2"><Scale className="size-4 text-primary" /><span>Governing law · <strong>Singapore</strong></span></div>
              <div className="flex items-center gap-2"><CalendarDays className="size-4 text-primary" /><span>Maturity · <strong>Jul 10, 2026</strong></span></div>
            </div>
          </SectionCard>

          {ar.status === "Flagged" && (
            <div className="rounded-2xl border border-destructive/30 bg-destructive/5 p-4">
              <div className="flex items-start gap-2">
                <AlertCircle className="size-4 text-destructive mt-0.5" />
                <div>
                  <div className="text-sm font-semibold text-destructive">Manual Escalation Required</div>
                  <div className="text-xs text-foreground/70 mt-1">Shipment evidence inconsistent with declared route. Escalate to Trade Ops before decision.</div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function KpiTile({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className="mt-2 text-xl font-bold tracking-tight truncate">{value}</div>
      {hint && <div className="text-xs text-muted-foreground mt-1">{hint}</div>}
    </div>
  );
}

function DetailRow({ label, value, mono, last, icon }: { label: string; value: ReactNode; mono?: boolean; last?: boolean; icon?: ReactNode }) {
  return (
    <div className={`flex items-center justify-between py-2.5 ${last ? "" : "border-b border-border/60"}`}>
      <span className="text-xs text-muted-foreground flex items-center gap-1.5">{icon}{label}</span>
      <span className={`text-sm font-medium text-foreground ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="rounded-xl border bg-card/50 p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className="text-base font-bold mt-1">{value}</div>
      {sub && <div className="text-[11px] text-muted-foreground">{sub}</div>}
    </div>
  );
}

function Party({ icon, role, name, sub, last }: { icon: ReactNode; role: string; name: string; sub: string; last?: boolean }) {
  return (
    <div className={`flex items-start gap-3 py-3 ${last ? "" : "border-b border-border/60"}`}>
      <div className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center shrink-0">{icon}</div>
      <div className="min-w-0">
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{role}</div>
        <div className="text-sm font-semibold truncate">{name}</div>
        <div className="text-xs text-muted-foreground truncate">{sub}</div>
      </div>
    </div>
  );
}
