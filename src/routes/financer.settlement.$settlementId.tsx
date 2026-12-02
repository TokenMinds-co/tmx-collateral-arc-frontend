import { createFileRoute, Link, notFound, useNavigate, useRouter } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { SectionCard, StatusBadge } from "@/components/portal-shell";
import { settlements } from "@/lib/mock-data";
import { ArrowLeft, Coins, Network, ShieldCheck, Clock, Banknote, Building2, Users, ExternalLink, Scale, Globe2, Hash, Activity, Wallet } from "lucide-react";

export const Route = createFileRoute("/financer/settlement/$settlementId")({
  loader: ({ params }) => {
    const s = settlements.find((x) => x.id === params.settlementId);
    if (!s) throw notFound();
    return { stl: s };
  },
  component: SettlementDetail,
  errorComponent: ({ error, reset }) => {
    const router = useRouter();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold mb-2">Could not load settlement</h2>
          <p className="text-sm text-muted-foreground mb-4">{error instanceof Error ? error.message : String(error)}</p>
          <Button onClick={() => { router.invalidate(); reset(); }}>Retry</Button>
        </div>
      </div>
    );
  },
  notFoundComponent: () => {
    const { settlementId } = Route.useParams();
    return (
      <div className="p-6 lg:p-10">
        <div className="rounded-2xl border bg-card p-6 shadow-soft max-w-xl">
          <h2 className="text-xl font-semibold">Settlement {settlementId} not found</h2>
          <Link to="/financer/settlement" className="text-primary text-sm mt-2 inline-block">Back to settlement</Link>
        </div>
      </div>
    );
  },
});

function SettlementDetail() {
  const { stl } = Route.useLoaderData();
  const navigate = useNavigate();
  const fee = Math.round(stl.amount * 0.0009);
  const isWire = stl.network === "Wire";

  return (
    <div className="p-6 lg:p-10 max-w-[1500px] mx-auto">
      <button onClick={() => navigate({ to: "/financer/settlement" })} className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground mb-5 transition-colors">
        <ArrowLeft className="size-4" /> Back to settlement
      </button>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
        <div>
          <div className="text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 text-primary/80">Stablecoin Settlement</div>
          <h1 className="text-[28px] sm:text-[32px] font-bold tracking-tight leading-[1.1]">{stl.id}</h1>
          <p className="mt-2 text-sm max-w-xl text-muted-foreground">Disbursement of ${stl.amount.toLocaleString()} {stl.asset} via {stl.network} to {stl.merchant}.</p>
        </div>
        <div className="flex gap-2 items-center">
          <StatusBadge status={stl.status} />
          {!isWire && <Button variant="outline" size="sm"><ExternalLink className="size-3.5 mr-1.5" /> View on explorer</Button>}
          <Button size="sm" className="bg-brand-gradient text-primary-foreground">Reconcile</Button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-4 mb-6">
        <Kpi icon={<Banknote className="size-4" />} label="Amount" value={`$${stl.amount.toLocaleString()}`} hint={`${stl.asset} · ${stl.network}`} />
        <Kpi icon={<Clock className="size-4" />} label="Finality" value={isWire ? "~3h" : "42s"} hint={isWire ? "SWIFT" : "On-chain confirm"} />
        <Kpi icon={<Activity className="size-4" />} label="Fee" value={`$${fee.toLocaleString()}`} hint="0.09% of notional" />
        <Kpi icon={<ShieldCheck className="size-4" />} label="AML Score" value="4 / 100" hint="Chainalysis low risk" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <div className="lg:col-span-2 space-y-6">
          <SectionCard title="Transaction Details">
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <Row k="From (treasury)" v="0x4d12…aF09" mono />
              <Row k="To (merchant wallet)" v="0xC891…7d44" mono />
              <Row k="Tx hash" v={stl.tx} mono />
              <Row k="Block" v={isWire ? "—" : "#56,221,584"} />
              <Row k="Network" v={`${stl.network}${isWire ? "" : " (Chain " + (stl.network === "Arc Testnet" ? "137" : stl.network === "Base" ? "8453" : "1") + ")"}`} />
              <Row k="Confirmations" v={isWire ? "—" : "248 / 256"} />
              <Row k="Asset contract" v={stl.asset === "USD" ? "Fiat" : "0x2791…0174"} mono />
              <Row k="Approval policy" v="3-of-5 multisig" />
            </div>
          </SectionCard>

          <SectionCard title="Settlement Flow">
            <ol className="relative border-l border-border ml-3 space-y-4">
              <Time t="Step 1" label="Disbursement instruction signed by treasury (3-of-5)" />
              <Time t="Step 2" label={isWire ? "SWIFT MT103 sent via correspondent bank" : `${stl.asset} transfer broadcast to ${stl.network}`} />
              <Time t="Step 3" label="Travel Rule packet sent to receiving VASP" />
              <Time t="Step 4" label={isWire ? "Beneficiary bank confirms credit" : "Tx finalized on-chain (256 confirmations)"} />
              <Time t="Step 5" label="Reconciliation posted to GL · escrow updated" />
            </ol>
          </SectionCard>

          <SectionCard title="Reconciliation">
            <div className="grid sm:grid-cols-3 gap-3 text-sm">
              <Row k="GL entry" v="JE-228401" />
              <Row k="Escrow link" v="ESC-3301" />
              <Row k="Invoice" v="INV-10021" />
              <Row k="AR record" v="AR-9921" />
              <Row k="Match status" v="Auto-matched" />
              <Row k="Reviewer" v="ops@tmx" />
            </div>
          </SectionCard>
        </div>

        <div className="space-y-6">
          <SectionCard title="Counterparties">
            <div className="space-y-3 text-sm">
              <Party icon={<Wallet className="size-4" />} role="Sender" name="TMX Treasury" sub="Fireblocks · MAS-regulated" />
              <Party icon={<Building2 className="size-4" />} role="Receiver" name={stl.merchant} sub="KYB Tier 1 · Singapore" />
              <Party icon={<Network className="size-4" />} role="Rail" name={`${stl.network} (${stl.asset})`} sub={isWire ? "SWIFT" : "Healthy · low latency"} />
            </div>
          </SectionCard>

          <SectionCard title="Compliance Checks">
            <ul className="space-y-2 text-sm">
              <ComplianceRow icon={<ShieldCheck className="size-4" />} label="AML (Chainalysis)" val="4 / 100" tone="text-success" />
              <ComplianceRow icon={<Globe2 className="size-4" />} label="Travel Rule (TRP)" val="Delivered" tone="text-success" />
              <ComplianceRow icon={<Scale className="size-4" />} label="OFAC / UN / EU / MAS" val="Clear" tone="text-success" />
              <ComplianceRow icon={<Users className="size-4" />} label="VASP attestation" val="Signed" tone="text-success" />
            </ul>
          </SectionCard>

          <SectionCard title="Jurisdiction">
            <div className="space-y-2 text-sm">
              <Row k="Originator" v="Singapore (MAS)" />
              <Row k="Beneficiary" v="Singapore (MAS)" />
              <Row k="License" v="MPI · PS Act 2019" />
              <Row k="Reporting" v="STR · monthly" />
            </div>
          </SectionCard>
        </div>
      </div>
    </div>
  );
}

function Kpi({ icon, label, value, hint }: { icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border bg-card p-5 shadow-soft">
      <div className="flex items-center justify-between">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        <span className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</span>
      </div>
      <div className="mt-3 text-[22px] font-bold tracking-tight">{value}</div>
      <div className="text-xs text-muted-foreground mt-0.5">{hint}</div>
    </div>
  );
}
function Row({ k, v, mono }: { k: string; v: string; mono?: boolean }) {
  return (
    <div className="flex justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="text-muted-foreground text-xs">{k}</span>
      <span className={mono ? "font-mono text-xs" : "text-xs"}>{v}</span>
    </div>
  );
}
function Time({ t, label }: { t: string; label: string }) {
  return (
    <li className="ml-4">
      <div className="absolute -left-1.5 size-3 rounded-full bg-primary" />
      <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{t}</div>
      <div className="text-sm">{label}</div>
    </li>
  );
}
function Party({ icon, role, name, sub }: { icon: React.ReactNode; role: string; name: string; sub: string }) {
  return (
    <div className="flex items-start gap-3 py-2 border-b border-border/60 last:border-0">
      <span className="size-9 rounded-lg bg-card-muted/60 grid place-items-center shrink-0">{icon}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground">{role}</div>
        <div className="font-medium">{name}</div>
        <div className="text-xs text-muted-foreground">{sub}</div>
      </div>
    </div>
  );
}
function ComplianceRow({ icon, label, val, tone }: { icon: React.ReactNode; label: string; val: string; tone: string }) {
  return (
    <li className="flex items-center justify-between gap-3 py-1.5 border-b border-border/60 last:border-0">
      <span className="flex items-center gap-2"><span className="text-primary">{icon}</span>{label}</span>
      <span className={"font-semibold " + tone}>{val}</span>
    </li>
  );
}
