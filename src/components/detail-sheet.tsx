import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/portal-shell";
import {
  Building2, FileText, Truck, Wallet, ShieldCheck, Hash, ArrowRight,
  Clock, AlertTriangle, CheckCircle2, Banknote, Globe, Link2, User2, Receipt,
  Download, ExternalLink, MapPin, Phone, Mail, TrendingUp, Loader2,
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
        <SheetContent className="w-full sm:max-w-xl overflow-y-auto p-0">
          {payload && <DetailBody key={payload.kind + JSON.stringify(payload.data).slice(0,30)} payload={payload} onClose={() => setIsOpen(false)} />}
        </SheetContent>
      </Sheet>
    </DetailCtx.Provider>
  );
}

interface ActionDef { label: string; to?: string; primary?: boolean; danger?: boolean; onClick?: () => void; }

function DetailBody({ payload, onClose }: { payload: DetailPayload; onClose: () => void }) {
  const { kind, data } = payload;
  const navigate = useNavigate();
  const [repayState, setRepayState] = useState<"idle" | "processing" | "done">("idle");
  const title = payload.title ?? defaultTitle(kind, data);
  const subtitle = payload.subtitle ?? defaultSubtitle(kind, data);

  const actions = actionsFor(kind, data);

  const handle = (a: ActionDef) => {
    if (a.onClick) return a.onClick();
    if (a.to) { onClose(); navigate({ to: a.to }); return; }
    if (a.label === "Initiate Repayment") {
      setRepayState("processing");
      setTimeout(() => setRepayState("done"), 1200);
      return;
    }
    onClose();
  };

  return (
    <>
      <div className="bg-mesh text-white px-6 pt-7 pb-6 relative">
        <div className="flex items-start gap-3">
          <div className="size-11 rounded-xl bg-white/15 backdrop-blur ring-1 ring-white/25 grid place-items-center shrink-0">
            {kindIcon(kind)}
          </div>
          <SheetHeader className="min-w-0 flex-1 p-0 text-left">
            <SheetTitle className="truncate text-white text-lg">{title}</SheetTitle>
            {subtitle && <SheetDescription className="text-white/70">{subtitle}</SheetDescription>}
          </SheetHeader>
        </div>
      </div>

      <div className="px-6 py-5 space-y-4">
        {kind === "repayment" && repayState !== "idle" ? (
          <div className="rounded-xl border bg-card p-6 text-center">
            {repayState === "processing" ? (
              <>
                <Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" />
                <div className="font-semibold">Processing repayment…</div>
                <div className="text-xs text-muted-foreground mt-1">Routing funds via escrow contract</div>
              </>
            ) : (
              <>
                <CheckCircle2 className="size-12 mx-auto text-success mb-3" />
                <div className="font-semibold">Repayment confirmed</div>
                <div className="text-xs text-muted-foreground mt-1">Tx 0x{Math.random().toString(16).slice(2,10)}…{Math.random().toString(16).slice(2,6)}</div>
                <div className="mt-3 grid grid-cols-2 gap-2 text-left">
                  <div className="rounded-md bg-card-muted/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Allocated to principal</div><div className="font-semibold mt-0.5">{fmt(data.principal)}</div></div>
                  <div className="rounded-md bg-card-muted/40 p-3"><div className="text-[10px] uppercase text-muted-foreground">Allocated to interest</div><div className="font-semibold mt-0.5">{fmt(data.interest)}</div></div>
                </div>
              </>
            )}
          </div>
        ) : (
          renderBody(kind, data)
        )}

        <div className="flex flex-wrap gap-2 pt-3 border-t">
          {actions.map(a => (
            <Button
              key={a.label}
              size="sm"
              variant={a.primary ? "default" : "outline"}
              className={a.primary ? "bg-brand-gradient text-primary-foreground hover:opacity-95" : a.danger ? "text-destructive border-destructive/40" : ""}
              onClick={() => handle(a)}
            >
              {a.label}
            </Button>
          ))}
          <Button size="sm" variant="ghost" onClick={onClose}>Close</Button>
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

function actionsFor(k: DetailKind, d: any): ActionDef[] {
  switch (k) {
    case "receivable": return [{ label: "Download Invoice", primary: true }];
    case "contract": return [{ label: "Download PDF", primary: true }];
    case "repayment": return d.status === "Completed" ? [] : [{ label: "Initiate Repayment", primary: true }];
    case "merchant": return [{ label: "Open Portfolio", to: "/financer/portfolio", primary: true }];
    case "buyer": return [{ label: "Run Credit Check", primary: true }];
    case "ar": return [{ label: "Approve", primary: true }, { label: "Flag", danger: true }];
    case "decision": return [];
    case "escrow": return [{ label: "View Contract" }];
    case "settlement": return [{ label: "Track on Explorer", primary: true }];
    case "alert": return [{ label: "Take Action", primary: true }, { label: "Dismiss" }];
    case "pipeline": return [{ label: "Open AR", to: "/financer/ar-verification", primary: true }];
    case "action": return [{ label: "Open Queue", to: d.to, primary: true }];
    default: return [];
  }
}

function Row({ label, value, mono }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/60 last:border-0">
      <span className="text-[11px] uppercase tracking-wider text-muted-foreground font-medium">{label}</span>
      <span className={"text-sm font-medium text-foreground " + (mono ? "font-mono" : "")}>{value}</span>
    </div>
  );
}

function Card({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border bg-card-muted/40 p-4">
      <div className="flex items-center justify-between mb-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{title}</div>
        {action}
      </div>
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
            <div className={`size-3 rounded-full mt-1 ${it.done ? "bg-success ring-4 ring-success/20" : "bg-muted-foreground/30"}`} />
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
          <Row label="Network" value="Arc Testnet · USDC" />
        </Card>
      </>
    );
    case "merchant": {
      const utilization = Math.min(95, Math.round((d.exposure / 3000000) * 100));
      const facility = 3000000;
      return (
      <>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Exposure</div><div className="text-base font-bold mt-0.5">{fmt(d.exposure)}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Active AR</div><div className="text-base font-bold mt-0.5">{d.activeAR}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Risk Tier</div><div className="text-base font-bold mt-0.5">{d.risk}</div></div>
        </div>
        <Card title="Profile">
          <Row label="Legal Name" value={d.name} />
          <Row label="Registration" value={`SG-UEN-${Math.floor(Math.random()*9000+1000)}A`} mono />
          <Row label="Industry" value="Trade & Distribution" />
          <Row label="Headquarters" value="Singapore" />
          <Row label="Onboarded" value="Mar 14, 2025" />
          <Row label="Relationship Manager" value="L. Chen" />
        </Card>
        <Card title="Facility Utilization">
          <Row label="Facility Limit" value={fmt(facility)} />
          <Row label="Drawn" value={`${fmt(d.exposure)} (${utilization}%)`} />
          <Row label="Headroom" value={fmt(facility - d.exposure)} />
          <div className="mt-2 h-2 w-full rounded-full bg-muted overflow-hidden">
            <div className="h-full bg-brand-gradient" style={{ width: `${utilization}%` }} />
          </div>
        </Card>
        <Card title="Portfolio Mix">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-success">88%</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">On-time</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-warning">9%</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Late {`<30d`}</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-destructive">3%</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Overdue</div></div>
          </div>
        </Card>
        <Card title="Onboarding & Documents">
          <ul className="space-y-2 text-sm">
            {["KYB complete","Trade license verified","Banking verified","UBO declaration on file","Pledge framework signed","Master factoring agreement"].map(x => (
              <li key={x} className="flex items-center gap-2 text-foreground/90"><CheckCircle2 className="size-4 text-success" /> {x}</li>
            ))}
          </ul>
        </Card>
        <Card title="Top Buyers">
          <ul className="text-sm space-y-2">
            {[["Global Imports Ltd","A-","$420K"],["Vertex Wholesale","A+","$880K"],["Apex Distribution","A","$290K"]].map(([n,c,e]) => (
              <li key={n} className="flex justify-between items-center">
                <span className="text-foreground/90">{n}</span>
                <span className="flex items-center gap-3 text-xs"><span className="text-primary font-semibold">{c}</span><span className="text-muted-foreground">{e}</span></span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Compliance">
          <ul className="space-y-2 text-sm">
            {["Sanctions screening clear","PEP screening clear","Adverse media: none","Annual review due Mar 2027"].map(x => (
              <li key={x} className="flex items-center gap-2 text-foreground/90"><CheckCircle2 className="size-4 text-success" /> {x}</li>
            ))}
          </ul>
        </Card>
      </>
      );
    }
    case "buyer": return (
      <>
        <Card title="Counterparty">
          <Row label="Legal Name" value={d.name} />
          <Row label="Registration" value={`REG-${d.country.slice(0,2).toUpperCase()}-${Math.floor(Math.random()*9000+1000)}`} mono />
          <Row label="Country" value={d.country} />
          <Row label="Industry" value="Wholesale & Distribution" />
          <Row label="Credit Rating" value={<span className="font-semibold text-primary">{d.credit}</span>} />
          <Row label="Active Invoices" value={d.invoices} />
          <Row label="Total Exposure" value={fmt(d.exposure)} />
          <Row label="Repayment History" value={<StatusBadge status={d.history} />} />
        </Card>
        <Card title="Contact">
          <div className="grid gap-2 text-sm">
            <div className="flex items-center gap-2 text-foreground/90"><User2 className="size-4 text-primary" /> Treasurer · J. Mendes</div>
            <div className="flex items-center gap-2 text-foreground/90"><Mail className="size-4 text-primary" /> ap@{d.name.toLowerCase().replace(/[^a-z]/g,"")}.com</div>
            <div className="flex items-center gap-2 text-foreground/90"><Phone className="size-4 text-primary" /> +1 (415) 555-0142</div>
            <div className="flex items-center gap-2 text-foreground/90"><MapPin className="size-4 text-primary" /> Headquartered in {d.country}</div>
          </div>
        </Card>
        <Card title="Payment Performance">
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-md bg-card p-3"><div className="text-lg font-bold text-success">96%</div><div className="text-[10px] text-muted-foreground uppercase">On time</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-lg font-bold">3.1d</div><div className="text-[10px] text-muted-foreground uppercase">Avg DSO Δ</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-lg font-bold">{d.invoices * 4}</div><div className="text-[10px] text-muted-foreground uppercase">Lifetime AR</div></div>
          </div>
        </Card>
        <Card title="Recent Settlements">
          <ul className="text-sm space-y-2">
            {[
              { id: "STL-8801", amt: 70000 },
              { id: "STL-8742", amt: 42000 },
              { id: "STL-8615", amt: 58000 },
            ].map(s => (
              <li key={s.id} className="flex justify-between items-center">
                <span className="font-mono text-xs">{s.id}</span>
                <span className="text-muted-foreground">{fmt(s.amt)}</span>
                <span className="text-success text-xs flex items-center gap-1"><CheckCircle2 className="size-3" /> Confirmed</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Sanctions & Compliance">
          <ul className="space-y-2 text-sm">
            {["OFAC clear","UN/EU/HMT clear","No adverse media","PEP screening clear"].map(x => (
              <li key={x} className="flex items-center gap-2 text-foreground/90"><CheckCircle2 className="size-4 text-success" /> {x}</li>
            ))}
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
            {[
              ["Merchant", 18, "KYB & licensing valid"],
              ["Buyer", 20, "Credit profile A-, no adverse"],
              ["Invoice", 17, "Matched against PO #PO-4471"],
              ["Shipment", 19, "BoL & AWB tracked, on-route"],
              ["Collateral", 16, "AR ownership confirmed, no liens"],
            ].map(([x, score, note]) => (
              <li key={x as string} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <CheckCircle2 className="size-4 text-success shrink-0" />
                  <div className="min-w-0">
                    <div className="font-medium text-foreground">{x}</div>
                    <div className="text-[11px] text-muted-foreground truncate">{note}</div>
                  </div>
                </div>
                <span className="text-xs text-muted-foreground font-mono shrink-0">{score}/20</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Supporting Evidence">
          <ul className="space-y-2 text-sm">
            {["Invoice PDF","Purchase Order","Bill of Lading","Packing List","Insurance Cert"].map(x => (
              <li key={x} className="flex items-center justify-between">
                <span className="flex items-center gap-2 text-foreground/90"><FileText className="size-4 text-primary" /> {x}</span>
                <button className="text-xs text-primary hover:underline">View</button>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Analyst Notes">
          <p className="text-sm text-foreground/80">Receivable is well-supported by shipment tracking and a strong repayment history. Recommend funding at 95% of invoice value with standard 5% haircut.</p>
        </Card>
      </>
    );
    case "decision": {
      const haircut = d.approved ? Math.max(0, d.requested - d.approved) : 0;
      const haircutPct = d.requested ? Math.round((haircut / d.requested) * 100) : 0;
      const interest = d.approved && d.rate !== "—" ? Math.round(d.approved * (parseFloat(d.rate) / 100) * (parseInt(d.tenor) || 60) / 365) : 0;
      const total = (d.approved || 0) + interest;
      return (
      <>
        <Card title="Decision Summary">
          <Row label="AR" value={d.ar} mono />
          <Row label="Requested" value={fmt(d.requested)} />
          <Row label="Approved" value={d.approved ? fmt(d.approved) : "—"} />
          <Row label="Haircut" value={haircut ? `${fmt(haircut)} (${haircutPct}%)` : "—"} />
          <Row label="Rate" value={d.rate} />
          <Row label="Tenor" value={d.tenor} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Cashflow Projection">
          <div className="grid grid-cols-3 gap-2 text-center mb-3">
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold">{d.approved ? fmt(d.approved) : "—"}</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Disburse</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-warning">{interest ? fmt(interest) : "—"}</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Interest</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-success">{total ? fmt(total) : "—"}</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Repayment</div></div>
          </div>
          <div className="flex items-center gap-2 text-xs text-foreground/80 flex-wrap">
            Disburse <ArrowRight className="size-3" /> Buyer pays escrow <ArrowRight className="size-3" /> Auto-release at maturity
          </div>
        </Card>
        <Card title="Linked Receivable">
          <Row label="Buyer" value="Global Imports Ltd" />
          <Row label="Invoice Value" value={fmt(d.requested)} />
          <Row label="Verification Score" value="92/100" />
          <Row label="Buyer Credit" value="A-" />
          <Row label="Insurance" value="Coface — 90% cover" />
        </Card>
        <Card title="Risk & Underwriting Notes">
          <p className="text-sm text-foreground/80 mb-3">Buyer credit profile is strong (A-, on-time history 96%). Shipment documentation matches PO #PO-4471. Standard 5% haircut applied; concentration within policy limits.</p>
          <ul className="text-xs space-y-1.5">
            <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-success" /> Buyer concentration 18% (limit 25%)</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-success" /> Industry exposure within policy</li>
            <li className="flex items-center gap-2"><CheckCircle2 className="size-3.5 text-success" /> Sanctions screening clear</li>
          </ul>
        </Card>
        <Card title="Audit Trail">
          <Timeline items={[
            { label: "AR submitted", date: "May 28, 2026 · 09:14", done: true },
            { label: "Verification cleared", date: "May 30, 2026 · 11:02", done: true },
            { label: "Credit committee review", date: "May 31, 2026 · 15:30", done: d.status !== "Pending" },
            { label: d.status === "Rejected" ? "Decision: Rejected" : d.status === "Pending" ? "Decision pending" : `Decision: ${d.status}`, date: d.status === "Pending" ? "—" : "Jun 01, 2026", done: d.status !== "Pending" },
          ]} />
        </Card>
      </>
      );
    }
    case "escrow": {
      const interest = Math.round(d.amount * 0.024);
      return (
      <>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Locked</div><div className="text-base font-bold mt-0.5">{fmt(d.amount)}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Interest accr.</div><div className="text-base font-bold mt-0.5 text-warning">{fmt(interest)}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">State</div><div className="text-base font-bold mt-0.5">{d.status}</div></div>
        </div>
        <Card title="Escrow">
          <Row label="Escrow ID" value={d.id} mono />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Invoice" value={d.invoice} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Funded" value="Jun 02, 2026" />
          <Row label="Maturity" value="Aug 01, 2026" />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Smart Contract">
          <Row label="Network" value="Arc Testnet PoS" />
          <Row label="Contract" value="EscrowVault v3.2" />
          <Row label="Address" value="0x4f2a…91cd" mono />
          <Row label="Asset" value="USDC (native)" />
          <Row label="Multisig" value="3-of-5 (TMX Treasury)" />
          <Row label="Release Condition" value="Buyer repayment confirmed" />
        </Card>
        <Card title="Distribution Waterfall">
          <ul className="text-sm space-y-2">
            <li className="flex justify-between"><span>1. Principal → Financer</span><span className="font-mono">{fmt(d.amount)}</span></li>
            <li className="flex justify-between"><span>2. Interest → Financer</span><span className="font-mono">{fmt(interest)}</span></li>
            <li className="flex justify-between"><span>3. Platform fee (0.25%)</span><span className="font-mono">{fmt(Math.round(d.amount * 0.0025))}</span></li>
            <li className="flex justify-between"><span>4. Residual → Merchant</span><span className="font-mono text-success">{fmt(Math.max(0, d.amount - interest))}</span></li>
          </ul>
        </Card>
        <Card title="Lifecycle">
          <Timeline items={[
            { label: "Escrow deployed", date: "Jun 02, 2026 · 10:14", done: true },
            { label: "Principal funded", date: "Jun 02, 2026 · 10:18", done: true },
            { label: "Buyer payment received", date: d.status === "Released" || d.status === "Defaulted" ? "Aug 01, 2026" : "—", done: d.status === "Released" },
            { label: "Distribution executed", date: d.status === "Released" ? "Aug 01, 2026" : "—", done: d.status === "Released" },
          ]} />
        </Card>
        <Card title="Recent Events">
          <ul className="text-sm space-y-2 font-mono text-xs">
            <li className="flex justify-between"><span>Deposit(75000 USDC)</span><span className="text-muted-foreground">block 52,108,221</span></li>
            <li className="flex justify-between"><span>SetReleaseCondition()</span><span className="text-muted-foreground">block 52,108,222</span></li>
            <li className="flex justify-between"><span>OracleAttest(payment)</span><span className="text-muted-foreground">block 52,201,118</span></li>
          </ul>
        </Card>
      </>
      );
    }
    case "settlement": {
      const fee = Math.round(d.amount * 0.0009);
      const net = d.amount - fee;
      return (
      <>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Gross</div><div className="text-base font-bold mt-0.5">{fmt(d.amount)}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Fee</div><div className="text-base font-bold mt-0.5 text-warning">{fmt(fee)}</div></div>
          <div className="rounded-xl bg-card p-3 border"><div className="text-[10px] uppercase text-muted-foreground">Net</div><div className="text-base font-bold mt-0.5 text-success">{fmt(net)}</div></div>
        </div>
        <Card title="Settlement">
          <Row label="Settlement ID" value={d.id} mono />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Amount" value={fmt(d.amount)} />
          <Row label="Asset" value={d.asset} />
          <Row label="Network" value={d.network} />
          <Row label="Tx Hash" value={d.tx} mono />
          <Row label="Initiated" value="Jun 02, 2026 · 10:14" />
          <Row label="Settled" value={d.status === "Confirmed" ? "Jun 02, 2026 · 10:18" : "—"} />
          <Row label="Status" value={<StatusBadge status={d.status} />} />
        </Card>
        <Card title="Counterparties">
          <Row label="From" value="TMX Treasury · 0x9a1f…22be" mono />
          <Row label="To" value={`${d.merchant} · 0x71be…8a0f`} mono />
          <Row label="Beneficiary Bank" value="DBS Bank · ****4421" />
          <Row label="Buyer" value="Global Imports Ltd" />
        </Card>
        <Card title="On-chain Activity">
          <ul className="text-sm space-y-2">
            <li className="flex justify-between"><span>Block</span><span className="font-mono">52,108,221</span></li>
            <li className="flex justify-between"><span>Confirmations</span><span>128 / 128</span></li>
            <li className="flex justify-between"><span>Gas used</span><span className="font-mono">63,210</span></li>
            <li className="flex justify-between"><span>Network fee</span><span>0.0021 MATIC ($0.0019)</span></li>
            <li className="flex justify-between"><span>Nonce</span><span className="font-mono">2,481</span></li>
          </ul>
          <button className="mt-3 text-xs text-primary hover:underline flex items-center gap-1"><ExternalLink className="size-3" /> View on explorer</button>
        </Card>
        <Card title="AML & Travel Rule">
          <ul className="space-y-2 text-sm">
            {[
              ["Wallet risk score (Chainalysis)","Low · 4/100"],
              ["Sanctions screening","OFAC / UN / EU clear"],
              ["Travel rule (TRP)","VASP-to-VASP packet sent"],
              ["Source of funds","Verified — invoice receivable"],
              ["Threshold check","Below $250K reporting trigger"],
            ].map(([l,v]) => (
              <li key={l as string} className="flex justify-between gap-3">
                <span className="flex items-center gap-2 text-foreground/90"><CheckCircle2 className="size-4 text-success shrink-0" /> {l}</span>
                <span className="text-xs text-muted-foreground text-right">{v}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Jurisdiction & Regulatory">
          <Row label="Sender Jurisdiction" value="Singapore (MAS)" />
          <Row label="Receiver Jurisdiction" value="United States (FinCEN)" />
          <Row label="License" value="MAS PS-Major · TMX-2024-018" />
          <Row label="Stablecoin Issuer" value="Circle (USDC) · MiCA-compliant" />
          <Row label="Reporting" value="MAS STR thresholds applied" />
        </Card>
        <Card title="Lifecycle">
          <Timeline items={[
            { label: "Disbursement instructed", date: "Jun 02 · 10:14:02", done: true },
            { label: "Compliance auto-approved", date: "Jun 02 · 10:14:08", done: true },
            { label: "Tx broadcast to mempool", date: "Jun 02 · 10:14:21", done: true },
            { label: "Confirmed on-chain", date: d.status === "Confirmed" ? "Jun 02 · 10:18:44" : "—", done: d.status === "Confirmed" },
            { label: "Reconciled to ledger", date: d.status === "Confirmed" ? "Jun 02 · 10:19:02" : "—", done: d.status === "Confirmed" },
          ]} />
        </Card>
      </>
      );
    }
    case "alert": {
      const sev = d.severity;
      const playbook = sev === "High"
        ? ["Notify merchant ops immediately", "Lock further disbursements on this merchant", "Escalate to credit committee within 24h", "Trigger insurance pre-claim notice"]
        : sev === "Medium"
        ? ["Reach out to merchant within 48h", "Request updated shipment / repayment status", "Review concentration & adjust limits if needed"]
        : ["Add to weekly portfolio review", "Monitor; no immediate action"];
      return (
      <>
        <Card title="Alert Detail">
          <Row label="Type" value={d.alert} />
          <Row label="Merchant" value={d.merchant} />
          <Row label="Severity" value={<StatusBadge status={d.severity} />} />
          <Row label="Detected" value="2 hours ago" />
          <Row label="Source" value="Risk engine · automated" />
          <Row label="Owner" value="Credit Risk Desk" />
        </Card>
        <Card title="Exposure Snapshot">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold">$1.82M</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Outstanding</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold text-warning">12d</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Days late</div></div>
            <div className="rounded-md bg-card p-3"><div className="text-sm font-bold">90%</div><div className="text-[10px] text-muted-foreground uppercase mt-0.5">Insured</div></div>
          </div>
        </Card>
        <Card title="Recommended Playbook">
          <ol className="space-y-2 text-sm">
            {playbook.map((step, i) => (
              <li key={i} className="flex gap-2"><span className="size-5 rounded-full bg-primary/10 text-primary text-[11px] font-bold grid place-items-center shrink-0">{i+1}</span><span className="text-foreground/90">{step}</span></li>
            ))}
          </ol>
        </Card>
        <Card title="Related Items">
          <ul className="text-sm space-y-2">
            <li className="flex justify-between"><span className="font-mono text-xs">FIN-769</span><span className="text-muted-foreground">Overdue · $32,760</span></li>
            <li className="flex justify-between"><span className="font-mono text-xs">ESC-3304</span><span className="text-muted-foreground">Defaulted · $38,000</span></li>
            <li className="flex justify-between"><span className="font-mono text-xs">INV-10055</span><span className="text-muted-foreground">Past due</span></li>
          </ul>
        </Card>
        <Card title="Activity Log">
          <Timeline items={[
            { label: "Alert raised by risk engine", date: "Today · 09:14", done: true },
            { label: "Auto-notified merchant ops", date: "Today · 09:15", done: true },
            { label: "Awaiting analyst response", date: "—", done: false },
          ]} />
        </Card>
      </>
      );
    }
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
        <Card title="Quick Stats">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="rounded-md bg-card p-2"><div className="text-sm font-bold flex items-center justify-center gap-1"><TrendingUp className="size-3 text-success" /> 92</div><div className="text-[10px] text-muted-foreground uppercase">Score</div></div>
            <div className="rounded-md bg-card p-2"><div className="text-sm font-bold">60d</div><div className="text-[10px] text-muted-foreground uppercase">Tenor</div></div>
            <div className="rounded-md bg-card p-2"><div className="text-sm font-bold">8.5%</div><div className="text-[10px] text-muted-foreground uppercase">Rate</div></div>
          </div>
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
      <>
        <Card title="Overview">
          <p className="text-sm text-foreground/80">{d.body || d.subtitle || "Live metric tracked across the platform — tap any related queue to drill in."}</p>
        </Card>
        {d.value && (
          <div className="rounded-xl p-5 bg-mesh text-white shadow-soft relative overflow-hidden">
            <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(circle_at_1px_1px,white_1px,transparent_0)] [background-size:18px_18px]" />
            <div className="relative">
              <div className="text-[10px] uppercase tracking-wider text-white/70">{d.title || "Current"}</div>
              <div className="text-3xl font-bold mt-1">{d.value}</div>
              {d.hint && <div className="text-xs text-white/70 mt-1">{d.hint}</div>}
              {d.trend && (
                <span className={"inline-flex items-center text-[11px] font-semibold px-1.5 py-0.5 rounded mt-2 " +
                  (d.trend.positive ? "bg-success/30 text-white" : "bg-destructive/30 text-white")}>
                  {d.trend.positive ? "↑" : "↓"} {d.trend.value}
                </span>
              )}
            </div>
          </div>
        )}
        {Array.isArray(d.stats) && d.stats.length > 0 && (
          <Card title="Composition">
            <div className="grid grid-cols-3 gap-2 text-center">
              {d.stats.map(([l, v]: [string, string]) => (
                <div key={l} className="rounded-md bg-card p-3">
                  <div className="text-sm font-bold text-foreground">{v}</div>
                  <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-0.5">{l}</div>
                </div>
              ))}
            </div>
          </Card>
        )}
        {Array.isArray(d.breakdown) && d.breakdown.length > 0 && (
          <Card title="Key Metrics">
            {d.breakdown.map(([l, v]: [string, string]) => (
              <Row key={l} label={l} value={v} />
            ))}
          </Card>
        )}
      </>
    );
  }
}
