import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { PageHeader, KpiCard } from "@/components/portal-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  pipelineItems,
  pipelineStages,
  nextActionFor,
  type PipelineStage,
  type PipelineItem,
} from "@/lib/mock-data";
import {
  Search, Filter, ArrowRight, ShieldCheck, Lock, Banknote,
  Clock, CheckCircle2, Workflow, Wallet, AlertCircle, GripVertical,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/financer/pipeline/")({
  component: PipelineBoard,
});

const STAGE_META: Record<PipelineStage, { tone: string; icon: React.ReactNode; accent: string }> = {
  "Submitted":               { tone: "border-sky-200/60 bg-sky-50/40",     icon: <Workflow className="size-3.5" />,    accent: "text-sky-700" },
  "Under Review":            { tone: "border-amber-200/60 bg-amber-50/50", icon: <ShieldCheck className="size-3.5" />, accent: "text-amber-700" },
  "Approved":                { tone: "border-violet-200/60 bg-violet-50/40", icon: <CheckCircle2 className="size-3.5" />, accent: "text-violet-700" },
  "Escrow Locked":           { tone: "border-fuchsia-200/60 bg-fuchsia-50/40", icon: <Lock className="size-3.5" />, accent: "text-fuchsia-700" },
  "Awaiting Funding":        { tone: "border-indigo-200/60 bg-indigo-50/40", icon: <Wallet className="size-3.5" />, accent: "text-indigo-700" },
  "Funded":                  { tone: "border-emerald-200/60 bg-emerald-50/40", icon: <Banknote className="size-3.5" />, accent: "text-emerald-700" },
  "Awaiting Buyer Payment":  { tone: "border-orange-200/60 bg-orange-50/40", icon: <Clock className="size-3.5" />, accent: "text-orange-700" },
  "Released":                { tone: "border-teal-200/60 bg-teal-50/40", icon: <ArrowRight className="size-3.5" />, accent: "text-teal-700" },
  "Closed":                  { tone: "border-slate-200/60 bg-slate-50/40", icon: <CheckCircle2 className="size-3.5" />, accent: "text-slate-700" },
};

function PipelineBoard() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [merchantFilter, setMerchantFilter] = useState<string>("all");

  const merchants = useMemo(() => Array.from(new Set(pipelineItems.map(i => i.merchant))).sort(), []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return pipelineItems.filter(i => {
      if (merchantFilter !== "all" && i.merchant !== merchantFilter) return false;
      if (!q) return true;
      return [i.arId, i.merchant, i.buyer, i.escrowId ?? ""].some(s => s.toLowerCase().includes(q));
    });
  }, [query, merchantFilter]);

  const byStage = useMemo(() => {
    const m = new Map<PipelineStage, PipelineItem[]>();
    pipelineStages.forEach(s => m.set(s, []));
    filtered.forEach(i => m.get(i.stage)!.push(i));
    return m;
  }, [filtered]);

  const counts = {
    pendingReview: pipelineItems.filter(i => i.stage === "Submitted" || i.stage === "Under Review").length,
    awaitingFunding: pipelineItems.filter(i => i.stage === "Escrow Locked" || i.stage === "Awaiting Funding").length,
    active: pipelineItems.filter(i => i.stage === "Funded" || i.stage === "Awaiting Buyer Payment").length,
    closed: pipelineItems.filter(i => i.stage === "Closed" || i.stage === "Released").length,
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1700px] mx-auto">
      <PageHeader
        eyebrow="Operational Pipeline · Live"
        title="AR Pipeline"
        subtitle="One lifecycle, one board. Every receivable moves from submission → escrow → funding → settlement. Click a card for actions."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-6">
        <KpiCard label="Pending Review" value={String(counts.pendingReview)} hint="awaiting underwriting" icon={<ShieldCheck className="size-4" />} />
        <KpiCard label="Awaiting Funding" value={String(counts.awaitingFunding)} hint="escrow locked · ready" icon={<Wallet className="size-4" />} />
        <KpiCard label="Active Positions" value={String(counts.active)} hint="funded · monitoring" icon={<Banknote className="size-4" />} />
        <KpiCard label="Released / Closed" value={String(counts.closed)} hint="settlement complete" icon={<CheckCircle2 className="size-4" />} />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="relative flex-1 min-w-64 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search AR ID, merchant, buyer, escrow…" className="pl-9 bg-card" />
        </div>
        <select value={merchantFilter} onChange={e => setMerchantFilter(e.target.value)} className="h-9 rounded-md border bg-card px-3 text-sm">
          <option value="all">All merchants</option>
          {merchants.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <div className="text-xs text-muted-foreground inline-flex items-center gap-1 ml-1">
          <Filter className="size-3.5" /> {filtered.length} of {pipelineItems.length}
        </div>
      </div>

      <div className="overflow-x-auto -mx-6 px-6 pb-4">
        <div className="flex gap-3 min-w-max">
          {pipelineStages.map(stage => {
            const items = byStage.get(stage) ?? [];
            const meta = STAGE_META[stage];
            return (
              <div key={stage} className="w-[280px] shrink-0">
                <div className={cn("rounded-t-xl border border-b-0 px-3 py-2.5 flex items-center justify-between", meta.tone)}>
                  <div className={cn("inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider", meta.accent)}>
                    {meta.icon} {stage}
                  </div>
                  <span className="text-[10px] font-bold rounded-full bg-white/70 px-1.5 py-0.5 text-foreground/70 ring-1 ring-border/60">
                    {items.length}
                  </span>
                </div>
                <div className={cn("rounded-b-xl border border-t-0 p-2 min-h-[320px] space-y-2 bg-card/40")}>
                  {items.length === 0 && (
                    <div className="text-[11px] text-muted-foreground text-center py-8 italic">No items</div>
                  )}
                  {items.map(item => (
                    <PipelineCard
                      key={item.arId}
                      item={item}
                      onOpen={() => navigate({ to: "/financer/pipeline/$arId", params: { arId: item.arId } })}
                    />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-6 rounded-xl border bg-card-muted/40 p-4 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
        <div className="inline-flex items-center gap-1.5 font-semibold text-foreground">
          <AlertCircle className="size-3.5 text-primary" /> Lifecycle rules
        </div>
        <span>· Cannot Fund before escrow is <strong className="text-foreground">Locked</strong></span>
        <span>· Released escrow auto-closes position</span>
        <span>· No manual repayment — settlement is on-chain</span>
      </div>
    </div>
  );
}

function PipelineCard({ item, onOpen }: { item: PipelineItem; onOpen: () => void }) {
  const next = nextActionFor(item.stage);
  const riskTone = item.riskScore >= 85 ? "text-success" : item.riskScore >= 70 ? "text-warning-foreground" : "text-destructive";
  return (
    <button
      onClick={onOpen}
      className="w-full text-left rounded-lg border bg-card p-3 hover:border-primary/50 hover:shadow-soft transition group"
    >
      <div className="flex items-start justify-between gap-2 mb-1.5">
        <div className="min-w-0">
          <div className="font-mono text-[11px] text-muted-foreground">{item.arId}</div>
          <div className="font-semibold text-sm leading-tight text-foreground truncate">{item.merchant}</div>
        </div>
        <GripVertical className="size-3.5 text-muted-foreground/40 shrink-0 mt-1" />
      </div>
      <div className="text-[11px] text-muted-foreground truncate mb-2">→ {item.buyer}</div>

      <div className="grid grid-cols-2 gap-1.5 text-[11px] mb-2.5">
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Advance</div>
          <div className="font-semibold text-foreground">${(item.advanceAmount / 1000).toFixed(0)}K</div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">APR</div>
          <div className="font-semibold text-foreground">{item.apr}</div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Risk</div>
          <div className={cn("font-semibold", riskTone)}>{item.riskScore}</div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Due</div>
          <div className="font-semibold text-foreground truncate">{item.dueDate.split(",")[0]}</div>
        </div>
      </div>

      {item.escrowAddress && (
        <div className="mb-2 rounded bg-fuchsia-50/60 dark:bg-fuchsia-950/20 px-2 py-1 text-[10px] font-mono text-fuchsia-800 dark:text-fuchsia-300 truncate ring-1 ring-fuchsia-200/40">
          <Lock className="size-2.5 inline mr-1" />{item.escrowAddress.slice(0, 10)}…{item.escrowAddress.slice(-6)}
        </div>
      )}

      <div className={cn(
        "flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-[11px]",
        next.actionable ? "border-primary/30 bg-brand-gradient/5" : "border-border bg-muted/30",
      )}>
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Next action</div>
          <div className={cn("font-semibold truncate", next.actionable ? "text-primary" : "text-muted-foreground")}>
            {next.label}
          </div>
        </div>
        <ArrowRight className={cn("size-3.5 shrink-0 transition", next.actionable ? "text-primary group-hover:translate-x-0.5" : "text-muted-foreground")} />
      </div>
    </button>
  );
}
