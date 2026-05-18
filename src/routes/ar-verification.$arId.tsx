import { createFileRoute, Link, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { arVerifications, buyerProfiles, financerMerchants, financingDecisions } from "@/lib/mock-data";
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Banknote,
  Building2,
  CalendarDays,
  Check,
  Clock,
  ExternalLink,
  FileCheck,
  FileDown,
  FileSignature,
  Fingerprint,
  Globe2,
  Hash,
  Landmark,
  Lock,
  MapPin,
  Network,
  ReceiptText,
  Scale,
  ScrollText,
  ShieldCheck,
  Ship,
  Truck,
  Users,
  WalletCards,
  X,
} from "lucide-react";
import { useMemo, useState, type ReactNode } from "react";

export const Route = createFileRoute("/ar-verification/$arId")({
  loader: ({ params }) => {
    const ar = arVerifications.find((item) => item.id === params.arId);
    if (!ar) throw notFound();
    return { ar };
  },
  component: ARReviewPage,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load AR review</h2>
          <p className="text-sm text-muted-foreground mb-4">{error.message}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { arId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">AR {arId} not found</h2>
          <Link to="/financer/ar-verification" className="text-primary text-sm mt-2 inline-block">Back to AR verification queue</Link>
        </div>
      </div>
    );
  },
});

function ARReviewPage() {
  const { ar } = Route.useLoaderData();
  const navigate = useNavigate();
  const [note, setNote] = useState("");

  const ctx = useMemo(() => buildReviewContext(ar), [ar]);

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <button
        onClick={() => navigate({ to: "/financer/ar-verification" })}
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors"
      >
        <ArrowLeft className="size-4" /> Back to AR Verification Queue
      </button>

      <div className="rounded-3xl border bg-card shadow-elevated overflow-hidden mb-6">
        <div className="bg-mesh text-white p-6 lg:p-8 relative overflow-hidden">
          <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:28px_28px]" />
          <div className="relative flex flex-col xl:flex-row gap-6 xl:items-start xl:justify-between">
            <div className="max-w-3xl">
              <div className="flex flex-wrap items-center gap-2 mb-3">
                <span className="text-[11px] font-semibold uppercase tracking-[0.18em] text-white/75">TMX Collateral Review</span>
                <StatusBadge status={ar.status} />
                <span className="rounded-full bg-white/10 ring-1 ring-white/15 px-2.5 py-0.5 text-xs text-white/80">Policy COL-AR-001</span>
              </div>
              <h1 className="text-[30px] sm:text-[38px] font-bold tracking-tight leading-tight text-white">{ar.id} · AR Review & Collateral Approval</h1>
              <p className="mt-3 text-sm sm:text-base text-white/72 max-w-2xl">
                Full-page underwriting workflow for {ctx.invoiceNo}: merchant KYB, buyer obligor quality, invoice matching, shipment evidence, lien control, and stablecoin escrow readiness.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-2 gap-3 xl:w-[360px]">
              <HeroMetric label="Face Value" value={fmt(ctx.amount)} />
              <HeroMetric label="Advance" value={fmt(ctx.advance)} />
              <HeroMetric label="LTV" value={`${ctx.ltv}%`} />
              <HeroMetric label="Review SLA" value={ctx.sla} />
            </div>
          </div>
        </div>

        <div className="grid gap-px bg-border/60 md:grid-cols-6">
          {ctx.workflow.map((step) => (
            <div key={step.label} className="bg-card p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{step.icon}</div>
                <StatusBadge status={step.state} />
              </div>
              <div className="mt-3 text-sm font-semibold">{step.label}</div>
              <div className="mt-1 text-xs text-muted-foreground">{step.detail}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_390px]">
        <main className="space-y-6 min-w-0">
          <SectionCard title="Decision Command Center" description="Primary underwriter action area for collateral acceptance and financing release">
            <div className="grid gap-4 xl:grid-cols-[1fr_280px]">
              <div className="rounded-2xl border bg-background p-4">
                <div className="flex items-start gap-3">
                  <div className="size-11 rounded-xl bg-brand-gradient text-white grid place-items-center shrink-0"><ShieldCheck className="size-5" /></div>
                  <div className="min-w-0 flex-1">
                    <div className="text-[11px] font-semibold uppercase tracking-wider text-primary">Collateral review status</div>
                    <h2 className="text-xl font-bold mt-0.5">{ctx.decisionTitle}</h2>
                    <p className="text-sm text-muted-foreground mt-1">{ctx.decisionCopy}</p>
                    <div className="mt-4 grid gap-2 sm:grid-cols-3">
                      <ScorePill label="Collateral Score" value={`${ar.score}/100`} tone={ar.score >= 85 ? "success" : ar.score >= 70 ? "warning" : "danger"} />
                      <ScorePill label="Exceptions" value={ctx.exceptions.length ? String(ctx.exceptions.length) : "0"} tone={ctx.exceptions.length ? "warning" : "success"} />
                      <ScorePill label="Funding Readiness" value={ctx.fundingReadiness} tone={ctx.fundingReadiness === "Ready" ? "success" : "warning"} />
                    </div>
                  </div>
                </div>
                <textarea
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="Add committee note for the approval record…"
                  className="mt-4 w-full rounded-xl border bg-card px-3 py-2 text-sm min-h-[86px] focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
                <div className="flex flex-wrap gap-2 mt-3">
                  <Button variant="outline" className="border-destructive/40 text-destructive hover:bg-destructive/5"><X className="size-4" /> Reject Collateral</Button>
                  <Button variant="outline"><AlertCircle className="size-4" /> Request Evidence</Button>
                  <Button className="bg-brand-gradient text-white shadow-glow"><Check className="size-4" /> Approve & Send to Decision</Button>
                </div>
              </div>
              <div className="rounded-2xl border bg-muted/35 p-4">
                <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold mb-3">Recommended terms</div>
                <div className="space-y-3">
                  <MiniTerm label="Max advance" value={fmt(ctx.advance)} sub={`${ctx.ltv}% of eligible receivable`} />
                  <MiniTerm label="Reserve holdback" value={fmt(ctx.reserve)} sub="Held until buyer repayment" />
                  <MiniTerm label="Settlement asset" value={ctx.asset} sub={`${ctx.network} escrow`} />
                  <MiniTerm label="Recourse" value="Limited" sub="Merchant reps + buyer acknowledgement" />
                </div>
              </div>
            </div>
          </SectionCard>

          <SectionCard title="Collateral Verification Matrix" description="TMX five-pillar evidence stack used before AR financing approval">
            <div className="grid gap-3 md:grid-cols-2">
              {ctx.pillars.map((pillar) => (
                <VerificationCard key={pillar.name} {...pillar} />
              ))}
            </div>
          </SectionCard>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard title="Invoice & Purchase Order Match">
              <DetailRow label="Invoice" value={ctx.invoiceNo} icon={<ReceiptText className="size-3.5" />} />
              <DetailRow label="Purchase order" value={ctx.poNo} />
              <DetailRow label="Face value" value={fmt(ctx.amount)} />
              <DetailRow label="Eligible value" value={fmt(ctx.eligibleValue)} />
              <DetailRow label="Issue date" value="May 12, 2026" />
              <DetailRow label="Maturity" value={ctx.maturity} />
              <DetailRow label="Buyer acceptance" value="Signed · May 13, 2026" />
              <DetailRow label="Document hash" value="0x9af2c2…12b" mono last />
            </SectionCard>

            <SectionCard title="Collateral Control & Assignment">
              <DetailRow label="Collateral type" value="Account receivable" icon={<Lock className="size-3.5" />} />
              <DetailRow label="Assignment notice" value="Delivered to buyer" />
              <DetailRow label="Prior lien search" value="Clear · ACRA/UCC equivalent" />
              <DetailRow label="Pledge agreement" value="DocuSign CTR-2210 · Complete" />
              <DetailRow label="Perfection status" value="Control package complete" />
              <DetailRow label="Insurance coverage" value="110% CIF · Allianz" />
              <DetailRow label="Cash waterfall" value="Buyer → escrow → financer" last />
            </SectionCard>
          </div>

          <SectionCard title="Document Vault & Evidence Trail" description="Source documents, verification engines, and immutable audit hashes">
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[760px]">
                <thead className="text-[11px] uppercase tracking-wider text-muted-foreground border-b">
                  <tr>
                    <th className="text-left py-2 font-semibold">Document</th>
                    <th className="text-left py-2 font-semibold">Source</th>
                    <th className="text-left py-2 font-semibold">Verification</th>
                    <th className="text-left py-2 font-semibold">Hash / Ref</th>
                    <th className="text-right py-2 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {ctx.documents.map((doc) => (
                    <tr key={doc.name} className="border-b last:border-0">
                      <td className="py-3 font-medium">{doc.name}</td>
                      <td className="py-3 text-muted-foreground">{doc.source}</td>
                      <td className="py-3 text-muted-foreground">{doc.check}</td>
                      <td className="py-3 font-mono text-xs text-muted-foreground">{doc.hash}</td>
                      <td className="py-3 text-right"><StatusBadge status={doc.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </SectionCard>

          <div className="grid gap-6 xl:grid-cols-2">
            <SectionCard title="Compliance, AML & Jurisdiction">
              <div className="grid grid-cols-2 gap-3 mb-4">
                <ComplianceTile icon={<ShieldCheck className="size-4" />} label="Sumsub KYB" value="Passed" />
                <ComplianceTile icon={<Scale className="size-4" />} label="Sanctions" value="No hit" />
                <ComplianceTile icon={<Fingerprint className="size-4" />} label="Wallet KYT" value="Low risk" />
                <ComplianceTile icon={<Globe2 className="size-4" />} label="Jurisdiction" value="Approved" />
              </div>
              <DetailRow label="Merchant domicile" value="Singapore" />
              <DetailRow label="Buyer domicile" value={ctx.buyer.country} />
              <DetailRow label="Governing law" value="Singapore" />
              <DetailRow label="Restricted goods" value="No match" />
              <DetailRow label="PEP / adverse media" value="Clear" last />
            </SectionCard>

            <SectionCard title="Funding Economics">
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Face" value={fmt(ctx.amount)} />
                <Stat label="Advance" value={fmt(ctx.advance)} />
                <Stat label="Reserve" value={fmt(ctx.reserve)} />
                <Stat label="APR" value={ctx.apr} />
                <Stat label="Tenor" value={ctx.tenor} />
                <Stat label="Origination" value="0.75%" />
                <Stat label="Expected margin" value="2.4%" />
                <Stat label="Repayment" value="Buyer direct" />
              </div>
            </SectionCard>
          </div>
        </main>

        <aside className="space-y-6 min-w-0">
          <SectionCard title="Parties">
            <Party icon={<Building2 className="size-4" />} role="Merchant / originator" name={ar.merchant} sub={`KYB ${ctx.merchant?.kyc ?? "Verified"} · ${ctx.merchant?.activeAR ?? 4} active ARs`} />
            <Party icon={<Users className="size-4" />} role="Buyer / obligor" name={ctx.buyer.name} sub={`${ctx.buyer.country} · ${ctx.buyer.credit} · ${ctx.buyer.history}`} />
            <Party icon={<Landmark className="size-4" />} role="Financier" name="TMX Collateral SPV-3" sub="Singapore VCC · credit committee" />
            <Party icon={<WalletCards className="size-4" />} role="Escrow wallet" name="TMX MPC Vault" sub={`3-of-5 multisig · ${ctx.asset}`} last />
          </SectionCard>

          <SectionCard title="Workflow Timeline">
            <ol className="space-y-4">
              {ctx.timeline.map((item, index) => (
                <li key={item.label} className="flex gap-3">
                  <div className="flex flex-col items-center">
                    <div className={`size-5 rounded-full grid place-items-center ring-2 ${item.done ? "bg-success text-white ring-success/30" : "bg-muted text-muted-foreground ring-border"}`}>
                      {item.done ? <Check className="size-3" /> : <Clock className="size-3" />}
                    </div>
                    {index < ctx.timeline.length - 1 && <div className={`w-px flex-1 mt-1 ${item.done ? "bg-success/40" : "bg-border"}`} />}
                  </div>
                  <div className="pb-3 min-w-0">
                    <div className="text-sm font-semibold">{item.label}</div>
                    <div className="text-xs text-muted-foreground">{item.owner}</div>
                    <div className="text-[11px] text-muted-foreground font-mono mt-0.5">{item.when}</div>
                  </div>
                </li>
              ))}
            </ol>
          </SectionCard>

          <SectionCard title="Policy Exceptions">
            {ctx.exceptions.length ? (
              <div className="space-y-3">
                {ctx.exceptions.map((exception) => (
                  <div key={exception} className="rounded-xl border border-warning/30 bg-warning/5 p-3 text-sm text-foreground/80 flex gap-2">
                    <AlertCircle className="size-4 text-warning-foreground mt-0.5 shrink-0" />
                    <span>{exception}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-xl border bg-success/5 p-3 text-sm text-foreground/80 flex gap-2">
                <Check className="size-4 text-success mt-0.5 shrink-0" />
                <span>No active policy exceptions. Collateral package meets standard TMX thresholds.</span>
              </div>
            )}
          </SectionCard>

          <SectionCard title="On-Chain & Escrow Anchors">
            <DetailRow label="Network" value={ctx.network} icon={<Network className="size-3.5" />} />
            <DetailRow label="Escrow vault" value="0x4f2a…91cd" mono icon={<WalletCards className="size-3.5" />} />
            <DetailRow label="Document root" value="0x9af2c2…12b" mono icon={<Hash className="size-3.5" />} />
            <DetailRow label="Pledge tx" value="0x71be…8a0f" mono icon={<ScrollText className="size-3.5" />} />
            <DetailRow label="Block" value="#62,481,221" mono icon={<BadgeCheck className="size-3.5" />} last />
          </SectionCard>

          <SectionCard title="Jurisdiction Snapshot">
            <div className="space-y-2 text-sm">
              <IconLine icon={<Globe2 className="size-4" />} label="Origination" value="Singapore · MAS" />
              <IconLine icon={<MapPin className="size-4" />} label="Buyer" value={ctx.buyer.country} />
              <IconLine icon={<Scale className="size-4" />} label="Governing law" value="Singapore" />
              <IconLine icon={<CalendarDays className="size-4" />} label="Maturity" value={ctx.maturity} />
            </div>
          </SectionCard>

          <SectionCard title="Audit Actions">
            <div className="grid gap-2">
              <Button variant="outline" className="justify-start"><FileDown className="size-4" /> Export Audit Pack</Button>
              <Button variant="outline" className="justify-start"><FileCheck className="size-4" /> Download Evidence ZIP</Button>
              <Button variant="outline" className="justify-start"><ExternalLink className="size-4" /> Open Escrow Explorer</Button>
            </div>
          </SectionCard>
        </aside>
      </div>
    </div>
  );
}

function buildReviewContext(ar: { id: string; merchant: string; score: number; status: string }) {
  const suffix = Number(ar.id.slice(-1));
  const decision = financingDecisions.find((item) => item.ar === ar.id);
  const merchant = financerMerchants.find((item) => item.name === ar.merchant);
  const buyer = buyerProfiles[suffix % buyerProfiles.length];
  const amount = decision?.requested ?? 70000 + suffix * 19000;
  const ltv = ar.score >= 88 ? 88 : ar.score >= 75 ? 82 : 68;
  const advance = Math.round(amount * (ltv / 100));
  const reserve = amount - advance;
  const invoiceNo = `INV-1${ar.id.slice(-4)}`;
  const poNo = `PO-77${40 + suffix}`;
  const network = suffix % 2 === 0 ? "Base" : "Polygon";
  const asset = suffix % 2 === 0 ? "USDC" : "USDT";
  const maturity = suffix % 2 === 0 ? "Jul 10, 2026" : "Jul 18, 2026";
  const tenor = suffix % 2 === 0 ? "59d" : "67d";
  const apr = ar.score >= 85 ? "8.90%" : ar.score >= 70 ? "10.40%" : "13.20%";
  const exceptions = ar.status === "Flagged"
    ? ["Shipment route requires Trade Ops confirmation before approval.", "Buyer acknowledgement must be re-confirmed due to variance in PO quantity."]
    : ar.status === "Pending"
      ? ["Awaiting final buyer acknowledgement timestamp from document engine."]
      : [];

  return {
    merchant,
    buyer,
    amount,
    ltv,
    advance,
    reserve,
    invoiceNo,
    poNo,
    network,
    asset,
    maturity,
    tenor,
    apr,
    eligibleValue: Math.round(amount * 0.97),
    sla: ar.status === "Verified" ? "Complete" : ar.status === "Flagged" ? "Escalated" : "18 min left",
    fundingReadiness: ar.status === "Verified" ? "Ready" : ar.status === "Flagged" ? "Blocked" : "Pending",
    decisionTitle: ar.status === "Verified" ? "Collateral package approved" : ar.status === "Flagged" ? "Manual escalation required" : "Underwriter decision required",
    decisionCopy: ar.status === "Verified"
      ? "This AR has completed collateral acceptance and can proceed through financing terms and escrow release controls."
      : ar.status === "Flagged"
        ? "Core evidence is present, but exception handling is required before TMX can accept the receivable as collateral."
        : "Automated checks are substantially complete. Review exceptions, confirm assignment control, and approve or request additional evidence.",
    exceptions,
    workflow: [
      { label: "Submitted", detail: "Merchant uploaded AR package", state: "Complete", icon: <ReceiptText className="size-4" /> },
      { label: "KYC / AML", detail: "Sumsub KYB + UBO monitoring", state: "Complete", icon: <ShieldCheck className="size-4" /> },
      { label: "Documents", detail: "Invoice, PO, BoL, insurance", state: "Complete", icon: <FileSignature className="size-4" /> },
      { label: "Collateral", detail: "Lien, pledge, assignment", state: ar.status === "Flagged" ? "Review" : "Complete", icon: <Lock className="size-4" /> },
      { label: "Decision", detail: "Credit committee action", state: ar.status === "Verified" ? "Approved" : "Pending", icon: <Scale className="size-4" /> },
      { label: "Escrow", detail: `${asset} release control`, state: ar.status === "Verified" ? "Ready" : "Pending", icon: <Banknote className="size-4" /> },
    ],
    pillars: [
      { icon: <Building2 className="size-4" />, name: "Merchant KYB", score: 100, status: "Passed", lines: ["Sumsub applicant approved", "ACRA entity active", "UBO ownership tree complete", "Trade activity consistent with submitted AR"] },
      { icon: <Users className="size-4" />, name: "Buyer / Obligor", score: buyer.credit.includes("A") ? 94 : 84, status: "Passed", lines: [`Credit rating ${buyer.credit}`, `${buyer.invoices} prior invoices in TMX history`, `Current exposure ${fmt(buyer.exposure)}`, "No disputes or chargebacks recorded"] },
      { icon: <FileSignature className="size-4" />, name: "Invoice Authenticity", score: 91, status: "Passed", lines: [`${invoiceNo} matched to ${poNo}`, "Line items reconciled to packing list", "GST/VAT treatment checked", "Duplicate invoice check clear"] },
      { icon: <Truck className="size-4" />, name: "Shipment Evidence", score: ar.status === "Flagged" ? 63 : 86, status: ar.status === "Flagged" ? "Review" : "Passed", lines: ["Bill of lading SGSIN-7741", "Carrier confirmation captured", "Insurance at 110% CIF", ar.status === "Flagged" ? "Route variance needs ops sign-off" : "ETA and vessel data aligned"] },
      { icon: <Lock className="size-4" />, name: "Collateral Control", score: ar.status === "Flagged" ? 72 : 95, status: ar.status === "Flagged" ? "Review" : "Passed", lines: ["AR assignment notice prepared", "Prior lien search clear", "DocuSign pledge agreement complete", "Escrow waterfall configured"] },
      { icon: <WalletCards className="size-4" />, name: "Settlement Readiness", score: ar.status === "Verified" ? 96 : 82, status: ar.status === "Verified" ? "Ready" : "Pending", lines: [`${asset} rail selected`, `${network} wallet allowlisted`, "KYT risk score low", "Treasury MPC approval path assigned"] },
    ],
    documents: [
      { name: invoiceNo, source: "Merchant upload", check: "OCR + PO match", hash: "0x9af2c2…12b", status: "Verified" },
      { name: poNo, source: "Buyer portal", check: "Counterparty acceptance", hash: "0x7ca4f1…29e", status: "Verified" },
      { name: "Bill of Lading SGSIN-7741", source: "Carrier feed", check: "Route + vessel validation", hash: "0x19ad41…bc0", status: ar.status === "Flagged" ? "Review" : "Verified" },
      { name: "Insurance Certificate", source: "Allianz API", check: "Coverage ≥ 110% CIF", hash: "0x44fd10…a90", status: "Verified" },
      { name: "Pledge Agreement CTR-2210", source: "DocuSign", check: "Signer + certificate audit", hash: "0x82cb33…4fd", status: "Signed" },
      { name: "KYB / AML Report", source: "Sumsub", check: "UBO + sanctions + adverse media", hash: "sbx-app-7f3a9921", status: "Passed" },
    ],
    timeline: [
      { label: "AR package submitted", owner: "Merchant Portal", when: "May 14 · 09:42", done: true },
      { label: "KYB / UBO verified", owner: "Sumsub", when: "May 14 · 09:46", done: true },
      { label: "Invoice and PO matched", owner: "TMX Document Engine", when: "May 14 · 09:51", done: true },
      { label: "Buyer credit pulled", owner: "Credit bureau + TMX history", when: "May 14 · 10:03", done: true },
      { label: "Collateral control reviewed", owner: "Collateral Ops", when: ar.status === "Verified" ? "May 14 · 10:18" : "In progress", done: ar.status === "Verified" },
      { label: "Credit decision", owner: "Financier committee", when: ar.status === "Verified" ? "May 14 · 10:24" : "Pending", done: ar.status === "Verified" },
      { label: "Escrow funding", owner: "TMX Treasury MPC", when: ar.status === "Verified" ? "May 14 · 10:31" : "Pending", done: ar.status === "Verified" },
    ],
  };
}

function HeroMetric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-white/10 ring-1 ring-white/15 p-3 backdrop-blur-sm">
      <div className="text-[10px] uppercase tracking-wider text-white/60 font-semibold">{label}</div>
      <div className="text-lg font-bold text-white mt-1 truncate">{value}</div>
    </div>
  );
}

function VerificationCard({ icon, name, score, status, lines }: { icon: ReactNode; name: string; score: number; status: string; lines: string[] }) {
  return (
    <div className="rounded-2xl border bg-background p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="size-9 rounded-xl bg-brand-gradient text-white grid place-items-center shrink-0">{icon}</div>
          <div className="min-w-0">
            <div className="font-semibold truncate">{name}</div>
            <div className="text-xs text-muted-foreground font-mono">{score}/100</div>
          </div>
        </div>
        <StatusBadge status={status} />
      </div>
      <ul className="mt-3 space-y-1.5">
        {lines.map((line) => (
          <li key={line} className="flex items-start gap-2 text-xs text-foreground/80">
            <Check className="size-3.5 text-success shrink-0 mt-0.5" /> {line}
          </li>
        ))}
      </ul>
      <div className="mt-3 h-1.5 rounded-full bg-muted overflow-hidden">
        <div className={score >= 85 ? "h-full bg-success" : score >= 70 ? "h-full bg-warning" : "h-full bg-destructive"} style={{ width: `${score}%` }} />
      </div>
    </div>
  );
}

function ScorePill({ label, value, tone }: { label: string; value: string; tone: "success" | "warning" | "danger" }) {
  const className = tone === "success" ? "bg-success/10 text-success ring-success/20" : tone === "warning" ? "bg-warning/15 text-warning-foreground ring-warning/30" : "bg-destructive/10 text-destructive ring-destructive/20";
  return (
    <div className={`rounded-xl ring-1 p-3 ${className}`}>
      <div className="text-[10px] uppercase tracking-wider font-semibold opacity-75">{label}</div>
      <div className="text-lg font-bold mt-0.5">{value}</div>
    </div>
  );
}

function MiniTerm({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-xl border bg-card p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className="text-base font-bold mt-0.5">{value}</div>
      <div className="text-[11px] text-muted-foreground">{sub}</div>
    </div>
  );
}

function DetailRow({ label, value, mono, last, icon }: { label: string; value: ReactNode; mono?: boolean; last?: boolean; icon?: ReactNode }) {
  return (
    <div className={`flex items-center justify-between gap-4 py-2.5 ${last ? "" : "border-b border-border/60"}`}>
      <span className="text-xs text-muted-foreground flex items-center gap-1.5 shrink-0">{icon}{label}</span>
      <span className={`text-sm font-medium text-foreground text-right ${mono ? "font-mono text-xs" : ""}`}>{value}</span>
    </div>
  );
}

function ComplianceTile({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-success/5 p-3">
      <div className="flex items-center gap-2 text-success">{icon}<span className="text-sm font-semibold">{value}</span></div>
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground mt-2 font-semibold">{label}</div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border bg-background p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
      <div className="text-base font-bold mt-1 truncate">{value}</div>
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

function IconLine({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2 text-foreground/85">
      <span className="text-primary shrink-0">{icon}</span>
      <span>{label} · <strong>{value}</strong></span>
    </div>
  );
}

function fmt(value: number) {
  return `$${value.toLocaleString(undefined, { maximumFractionDigits: 0 })}`;
}
