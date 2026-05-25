import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { FileCheck } from "lucide-react";
import { AR_STAGES, type ARStage, STAGE_TONE } from "@/lib/lifecycle";

export function ARVerificationDetails({
  ar,
  events,
}: {
  ar: { invoice_amount: number | string; financing_amount: number | string; risk_score: number; current_stage: string };
  events: Array<{ id: string; from_stage: string | null; to_stage: string; note?: string | null; created_at: string }>;
}) {
  const stage = ar.current_stage as ARStage;
  const tone = STAGE_TONE[stage] ?? { chip: "bg-muted text-muted-foreground" };

  const coverage = Math.min(
    100,
    Math.round((Number(ar.financing_amount) / Math.max(1, Number(ar.invoice_amount))) * 100),
  );

  return (
    <>
      <SectionCard
        title="Risk Analysis"
        description="Underwriting score derived from buyer credit, merchant performance, and exposure."
      >
        <RiskBar label="Underwriting score" value={ar.risk_score} />
        <RiskBar label="Buyer credit proxy" value={Math.max(0, ar.risk_score - 4)} />
        <RiskBar label="Collateral coverage" value={coverage} />
        <div className="mt-4 grid sm:grid-cols-3 gap-3 text-sm">
          <Row k="Risk band" v={ar.risk_score >= 80 ? "Low" : ar.risk_score >= 65 ? "Medium" : "High"} />
          <Row k="Insurance" v="Coface (90%)" />
          <Row k="Net at-risk" v={"$" + Math.round(Number(ar.financing_amount) * 0.1).toLocaleString()} />
        </div>
      </SectionCard>

      <SectionCard title="Uploaded Documents" description="Source documents and verification engines.">
        <ul className="divide-y text-sm">
          {[
            { name: "Invoice PDF", source: "Merchant upload", check: "Hash anchored", status: "Verified" },
            { name: "Bill of Lading", source: "Carrier API (Maersk)", check: "OCR matched", status: "Verified" },
            { name: "Purchase Order", source: "Buyer EDI", check: "Acknowledged", status: "Verified" },
            { name: "KYB Pack", source: "Sumsub", check: "ACRA + UBO", status: "Cleared" },
            { name: "Pledge agreement", source: "DocuSign", check: "Counter-signed", status: "Sealed" },
          ].map((doc) => (
            <li key={doc.name} className="flex items-center justify-between gap-3 py-2.5">
              <div className="flex items-center gap-2 min-w-0">
                <FileCheck className="size-4 text-primary shrink-0" />
                <div className="min-w-0">
                  <div className="font-medium truncate">{doc.name}</div>
                  <div className="text-[11px] text-muted-foreground">{doc.source} · {doc.check}</div>
                </div>
              </div>
              <StatusBadge status={doc.status} />
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="Stage Audit Trail">
        {events.length === 0 ? (
          <div className="text-xs text-muted-foreground italic">No stage events yet.</div>
        ) : (
          <ol className="relative border-l border-border ml-2 space-y-3">
            {events.map((ev) => (
              <li key={ev.id} className="ml-3 relative">
                <span className={`absolute -left-[14px] top-1 size-2.5 rounded-full ${tone.chip.includes("muted") ? "bg-muted-foreground" : "bg-primary"}`} />
                <div className="text-[11px] text-muted-foreground">{new Date(ev.created_at).toLocaleString()}</div>
                <div className="text-sm font-medium">
                  {ev.from_stage ? `${ev.from_stage} → ` : ""}{ev.to_stage}
                </div>
                {ev.note && <div className="text-xs text-muted-foreground">{ev.note}</div>}
              </li>
            ))}
          </ol>
        )}
      </SectionCard>

      <div className="rounded-lg border bg-muted/30 p-3 text-[11px] text-muted-foreground">
        Lifecycle reference · {AR_STAGES.length} stages tracked end-to-end.
      </div>
    </>
  );
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-2 border-b border-border/60 last:border-0 py-1.5">
      <span className="text-[11px] text-muted-foreground">{k}</span>
      <span className="text-xs">{v}</span>
    </div>
  );
}

function RiskBar({ label, value }: { label: string; value: number }) {
  const tone = value >= 80 ? "bg-success" : value >= 65 ? "bg-warning" : "bg-destructive";
  return (
    <div className="mb-3">
      <div className="flex justify-between text-xs mb-1">
        <span>{label}</span>
        <span className="font-mono text-muted-foreground">{value}/100</span>
      </div>
      <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
        <div className={`h-full ${tone}`} style={{ width: `${value}%` }} />
      </div>
    </div>
  );
}
