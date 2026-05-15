import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal-shell";
import {
  Building2, FileText, Truck, Wallet, ShieldCheck, Hash, ArrowRight,
  Clock, AlertTriangle, CheckCircle2, Banknote, Globe, Link2, User2, Receipt,
  Download, ExternalLink,
} from "lucide-react";

type DetailKind =
  | "receivable" | "contract" | "repayment"
  | "merchant" | "buyer" | "ar" | "decision"
  | "escrow" | "settlement" | "alert" | "pipeline" | "action" | "info";

interface DetailPayload { kind: DetailKind; data: any; title?: string; subtitle?: string; }

interface Ctx { open: (p: DetailPayload) => void; }
const DetailCtx = createContext<Ctx | null>(null);

export function useDetailSheet() {
  const ctx = useContext(DetailCtx);
  if (!ctx) throw new Error("DetailSheet provider missing");
  return ctx;
}

export function DetailSheetProvider({ children }: { children: ReactNode }) {
  const [payload, setPayload] = useState<DetailPayload | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  const open = useCallback((p: DetailPayload) => { setPayload(p); setIsOpen(true); }, []);

  return (
    <DetailCtx.Provider value={{ open }}>
      {children}
      <Sheet open={isOpen} onOpenChange={setIsOpen}>
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto">
          {payload && <DetailBody payload={payload} onClose={() => setIsOpen(false)} />}
        </SheetContent>
      </Sheet>
    </DetailCtx.Provider>
  );
}

function DetailBody({ payload, onClose }: { payload: DetailPayload; onClose: () => void }) {
  const { kind, data } = payload;
  const title = payload.title ?? defaultTitle(kind, data);
  const subtitle = payload.subtitle ?? defaultSubtitle(kind, data);

  return (
    <>
      <SheetHeader className="pb-2">
        <div className="flex items-start gap-3">
          <div className="size-10 rounded-xl bg-brand-gradient text-white grid place-items-center shrink-0">
            {kindIcon(kind)}
          </div>
          <div className="min-w-0">
            <SheetTitle className="truncate">{title}</SheetTitle>
            {subtitle && <SheetDescription>{subtitle}</SheetDescription>}
          </div>
        </div>
      </SheetHeader>

      <div className="mt-4 space-y-5">
        {renderBody(kind, data)}
        <div className="flex flex-wrap gap-2 pt-2 border-t">
          {actionsFor(kind).map(a => (
            <Button key={a} size="sm" variant={a === "Close" ? "outline" : "default"}
              className={a === "Close" ? "" : "bg-brand-gradient text-primary-foreground"}
              onClick={onClose}>{a}</Button>
          ))}
        </div>
      </div>
    </>
  );
}

function kindIcon(k: DetailKind) {
  const cls = "size-5";
  switch (k) {
    case "receivable": return <Receipt className={cls} />;
    case "contract": return <FileText className={cls} />;
    case "repayment": return <Banknote className={cls} />;
    case "merchant": return <Building2 className={cls} />;
    case "buyer": return <User2 className={cls} />;
    case "ar": return <ShieldCheck className={cls} />;
    case "decision": return <CheckCircle2 className={cls} />;
    case "escrow": return <Wallet className={cls} />;
    case "settlement": return <Globe className={cls} />;
    case "alert": return <AlertTriangle className={cls} />;
    case "pipeline": return <Truck className={cls} />;
    case "action": return <Clock className={cls} />;
    default: return <Hash className={cls} />;
  }
}

function defaultTitle(k: DetailKind, d: any): string {
  switch (k) {
    case "receivable": return `${d.id} — ${d.buyer}`;
    case "contract": return `${d.id} · ${d.type}`;
    case "repayment": return `${d.id} — Repayment`;
    case "merchant": return d.name;
    case "buyer": return d.name;
    case "ar": return `${d.id} — Verification`;
    case "decision": return `${d.ar} — Decision`;
    case "escrow": return `${d.id} — Escrow`;
    case "settlement": return `${d.id} — Settlement`;
    case "alert": return d.alert;
    case "pipeline": return `${d.invoice} — ${d.merchant}`;
    case "action": return d.label;
    default: return d.title || "Details";
  }
}
function defaultSubtitle(k: DetailKind, d: any): string {
  switch (k) {
    case "receivable": return `Due ${d.due} · ${d.status}`;
    case "contract": return `Linked to ${d.invoice}`;
    case "repayment": return `Due ${d.due} · ${d.status}`;
    case "merchant": return `${d.activeAR} active AR · ${d.risk} risk`;
    case "buyer": return `${d.country} · Credit ${d.credit}`;
    case "ar": return `Score ${d.score}/100 · ${d.merchant}`;
    case "decision": return d.status;
    case "escrow": return `${d.merchant} · ${d.invoice}`;
    case "settlement": return `${d.asset} on ${d.network}`;
    case "alert": return `${d.merchant} · ${d.severity} severity`;
    case "pipeline": return d.status;
    case "action": return `${d.count} item${d.count === 1 ? "" : "s"} require attention`;
    default: return d.subtitle || "";
  }
}

function actionsFor(k: DetailKind): string[] {
  switch (k) {
    case "receivable": return ["Download Invoice", "View Timeline", "Close"];
    case "contract": return ["Download PDF", "Close"];
    case "repayment": return ["Initiate Repayment", "Close"];
    case "merchant": return ["Open Portfolio", "Close"];
    case "buyer": return ["Run Credit Check", "Close"];
    case "ar": return ["Approve", "Flag", "Close"];
    case "decision": return ["Approve", "Reject", "Close"];
    case "escrow": return ["View Contract", "Close"];
    case "settlement": return ["Track on Explorer", "Close"];
    case "alert": return ["Take Action", "Dismiss", "Close"];
    case "pipeline": return ["Open AR", "Close"];
    default: return ["Close"];
  }
}

function Row({ label, value, mono }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{label}</span>
      <span className={"text-sm font-medium text-foreground " + (mono ? "font-mono" : "")}>{value}</span>
    </div>
  );
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card-muted/40 p-4">
      <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground mb-2">{title}</div>
      {children}
    </div>
  );
}

function Timeline({ items }: { items: { label: string; date: string; done?: boolean }[] }) {
  return (
    <ol className="space-y-3">
      {items.map((it, i) => (
        <li key={i} className="flex gap-3">
          <div className="flex flex-col items-center">
            <div className={`size-3 rounded-full mt-1 ${it.done ? "bg-success" : "bg-muted-foreground/40"}`} />
            {i < items.length - 1 && <div className="w-px flex-1 bg-border" />}
          </div>
          <div className="pb-2">
            <div className="text-sm font-medium text-foreground">{it.label}</div>
            <div className="text-xs text-muted-foreground">{it.date}</div>
          </div>
        </li>
      ))}
    </ol>
  );
}

function fmt(n: number) { return "$" + n.toLocaleString(); }

function renderBody(kind: DetailKind, d: any) {
  switch (kind) {
    case "receivable": return (
      <>
        <Card title="Invoice">
          <Row label="Invoice ID" value={d.id} mono />
          <Row label="Buyer" value={d.buyer} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Due Date" value={d.due} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Documents">
          <ul className="space-y-2 text-sm">
            {["Invoice PDF","Bill of Lading","Packing List","Pledge Agreement"].map(x => (
              <li key={x} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-foreground/90"><FileText className="size-4 text-primary" /> {x}</span>
                <button className="text-xs text-primary hover:underline flex items-center gap-1"><Download className="size-3" /> Download</button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Timeline">
          <Timeline items={[
            { label: "Invoice submitted", date: "May 28, 2026", done: true },
            { label: "AR verified", date: "May 30, 2026", done: d.status !== "Submitted" },
            { label: "Financing approved", date: "Jun 01, 2026", done: ["Approved","Funded","Repaid"].includes(d.status) },
            { label: "Disbursement settled", date: "Jun 02, 2026", done: ["Funded","Repaid"].includes(d.status) },
            { label: "Buyer repayment", date: d.due, done: d.status === "Repaid" },
          ]} />
        </Card>
      </>
    );
    case "contract": return (
      <>
        <Card title="Agreement">
          <Row label="Contract ID" value={d.id} mono />
          <Row label="Type" value={d.type} />
          <Row label="Linked Invoice" value={d.invoice} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
          <Row label="Signed" value={d.signed} />
        </Card>
        <Card title="Parties">
          <Row label="Merchant" value="Atlas Trading" />
          <Row label="Financer" value="TMX Capital" />
          <Row label="Jurisdiction" value="Singapore Law" />
        </Card>
        <Card title="Document">
          <div className="rounded-lg border bg-card p-4 text-sm leading-relaxed text-foreground/80 max-h-40 overflow-y-auto">
            <p className="font-semibold mb-2">{d.type}</p>
            <p>The Merchant assigns to the Financer all rights, title and interest in the receivable identified above. Repayment proceeds shall be directed to the designated escrow contract for distribution per the financing schedule.</p>
          </div>
        </Card>
      </>
    );
    case "repayment": return (
      <>
        <Card title="Schedule">
          <Row label="Financing ID" value={d.id} mono />
          <Row label="Principal" value={fmt(d.principal)} />
          <Row label="Interest" value={fmt(d.interest)} />
          <Row label="Total Due" value={fmt(d.total)} />
          <Row label="Due Date" value={d.due} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Repayment Source">
          <Row label="Buyer" value="Global Imports Ltd" />
          <Row label="Escrow" value="ESC-3301" mono />
          <Row label="Network" value="Polygon · USDC" />
        </Card>
      </>
    );
    case "merchant": return (
      <>
        <Card title="Profile">
          <Row label="Name" value={d.name} />
          <Row label="KYC" value={<StatusBadge status={d.kyc} />} />
          <Row label="Risk" value={<StatusBadge status={d.risk} />} />
          <Row label="Active AR" value={d.activeAR} />
          <Row label="Exposure" value={fmt(d.exposure)} />
        </Card>
        <Card title="Onboarding">
          <ul className="space-y-2 text-sm">
            {["KYB complete","Trade license verified","Banking verified","Pledge framework signed"].map(x => (
              <li key={x} className="flex items-center gap-2 text-foreground/90"><CheckCircle2 className="size-4 text-success" /> {x}</li>
            ))}
          </ul>
        </Card>
      </>
    );
    case "buyer": return (
      <>
        <Card title="Counterparty">
          <Row label="Name" value={d.name} />
          <Row label="Country" value={d.country} />
          <Row label="Credit" value={d.credit} />
          <Row label="Active Invoices" value={d.invoices} />
          <Row label="Exposure" value={fmt(d.exposure)} />
          <Row label="Repayment History" value={<StatusBadge status={d.history} />} />
        </Card>
        <Card title="Recent Settlements">
          <ul className="text-sm space-y-2">
            <li className="flex justify-between"><span>STL-8801</span><span className="text-success">Confirmed</span></li>
            <li className="flex justify-between"><span>STL-8742</span><span className="text-success">Confirmed</span></li>
            <li className="flex justify-between"><span>STL-8615</span><span className="text-success">Confirmed</span></li>
          </ul>
        </Card>
      </>
    );
    case "ar": return (
      <>
        <Card title="Verification">
          <Row label="AR ID" value={d.id} mono />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Score" value={`${d.score}/100`} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Five-Pillar Checks">
          <ul className="space-y-2 text-sm">
            {["Merchant","Buyer","Invoice","Shipment","Collateral"].map((x,i) => (
              <li key={x} className="flex items-center justify-between">
                <span className="flex items-center gap-2"><CheckCircle2 className="size-4 text-success" /> {x} verification</span>
                <span className="text-xs text-muted-foreground">{[18,20,17,19,16][i]}/20</span>
              </li>
            ))}
          </ul>
        </Card>
      </>
    );
    case "decision": return (
      <>
        <Card title="Decision">
          <Row label="AR" value={d.ar} mono />
          <Row label="Requested" value={fmt(d.requested)} />
          <Row label="Approved" value={d.approved ? fmt(d.approved) : "—"} />
          <Row label="Rate" value={d.rate} />
          <Row label="Tenor" value={d.tenor} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Risk Notes">
          <p className="text-sm text-foreground/80">Buyer credit profile is strong. Shipment documentation matches the purchase order. Recommend funding at requested amount with standard 5% haircut.</p>
        </Card>
      </>
    );
    case "escrow": return (
      <>
        <Card title="Escrow">
          <Row label="Escrow ID" value={d.id} mono />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Invoice" value={d.invoice} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Smart Contract">
          <Row label="Network" value="Polygon" />
          <Row label="Address" value="0x4f2a…91cd" mono />
          <Row label="Release Condition" value="Buyer repayment confirmed" />
        </Card>
        <Card title="Flow">
          <div className="flex items-center gap-2 text-xs text-foreground/80 flex-wrap">
            Buyer <ArrowRight className="size-3" /> Escrow <ArrowRight className="size-3" /> Financer <ArrowRight className="size-3" /> Merchant residual
          </div>
        </Card>
      </>
    );
    case "settlement": return (
      <>
        <Card title="Settlement">
          <Row label="Settlement ID" value={d.id} mono />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Asset" value={d.asset} />
          <Row label="Network" value={d.network} />
          <Row label="Tx Hash" value={d.tx} mono />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="On-chain Activity">
          <ul className="text-sm space-y-2">
            <li className="flex justify-between"><span>Block</span><span className="font-mono">52,108,221</span></li>
            <li className="flex justify-between"><span>Confirmations</span><span>128</span></li>
            <li className="flex justify-between"><span>Gas</span><span>0.0021 MATIC</span></li>
          </ul>
          <button className="mt-3 text-xs text-primary hover:underline flex items-center gap-1"><ExternalLink className="size-3" /> View on explorer</button>
        </Card>
      </>
    );
    case "alert": return (
      <>
        <Card title="Alert">
          <Row label="Type" value={d.alert} />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Severity" value={<StatusBadge status={d.severity} />} />
          <Row label="Detected" value="2 hours ago" />
        </Card>
        <Card title="Recommended Action">
          <p className="text-sm text-foreground/80">Reach out to merchant operations team and confirm updated repayment plan. Escalate to credit committee if unresolved within 48 hours.</p>
        </Card>
      </>
    );
    case "pipeline": return (
      <>
        <Card title="Pipeline Item">
          <Row label="Merchant" value={d.merchant} />
          <Row label="Invoice" value={d.invoice} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Next Step">
          <p className="text-sm text-foreground/80">Run AR verification and assign to credit analyst. Upon clearance, route to financing decision queue.</p>
        </Card>
      </>
    );
    case "action": return (
      <Card title="Queue">
        <p className="text-sm text-foreground/80 mb-3">{d.count} item{d.count === 1 ? "" : "s"} pending in <span className="font-medium text-foreground">{d.label}</span>.</p>
        <ul className="space-y-2 text-sm">
          {Array.from({ length: Math.min(d.count, 5) }).map((_, i) => (
            <li key={i} className="flex items-center justify-between rounded-md border bg-card px-3 py-2">
              <span className="flex items-center gap-2"><Link2 className="size-3 text-primary" /> Item #{1000 + i}</span>
              <span className="text-xs text-muted-foreground">awaiting review</span>
            </li>
          ))}
        </ul>
      </Card>
    );
    default: return (
      <Card title="Details">
        <p className="text-sm text-foreground/80">{d.body || "No additional details available."}</p>
      </Card>
    );
  }
}
