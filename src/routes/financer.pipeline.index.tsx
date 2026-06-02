import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { PageHeader, KpiCard } from "@/components/portal-shell";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DISPLAY_STAGES,
  displayStageFor,
  STAGE_TONE,
  nextActionFor,
  stageLabel,
  type ARStage,
} from "@/lib/lifecycle";
import { useARList, type ARRow } from "@/lib/ar-queries";
import {
  Search,
  Filter,
  ArrowRight,
  ShieldCheck,
  Wallet,
  Banknote,
  CheckCircle2,
  XCircle,
  ChevronLeft,
  ChevronRight as ChevronRightIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/financer/pipeline/")({
  component: PipelineBoard,
});

function PipelineBoard() {
  const navigate = useNavigate();
  const { data: items = [], isLoading } = useARList();
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((i) =>
      [i.ar_number, i.buyer_name].some((s) => s.toLowerCase().includes(q)),
    );
  }, [items, query]);

  const byStage = useMemo(() => {
    const m = new Map<ARStage, ARRow[]>();
    DISPLAY_STAGES.forEach((s) => m.set(s, []));
    filtered.forEach((i) => m.get(displayStageFor(i.current_stage))?.push(i));
    return m;
  }, [filtered]);

  const counts = {
    review: items.filter((i) =>
      [
        "Submitted",
        "Buyer Not Verified",
        "Review Pending",
        "Under Review",
        "Verified",
        "Approved",
      ].includes(i.current_stage as string),
    ).length,
    rejected: items.filter((i) => i.current_stage === "Rejected").length,
    setup: items.filter((i) =>
      ["Payment Route Ready", "Notice Sent", "Buyer Acknowledged", "Settlement Setup"].includes(
        i.current_stage as string,
      ),
    ).length,
    active: items.filter((i) =>
      ["Financing Sent", "Awaiting Repayment"].includes(i.current_stage as string),
    ).length,
    done: items.filter((i) =>
      ["Settlement Completed", "Closed"].includes(i.current_stage as string),
    ).length,
  };

  return (
    <div className="p-6 lg:p-8 max-w-[1700px] mx-auto">
      <PageHeader
        eyebrow="Operational Pipeline · Live"
        title="AR Pipeline"
        subtitle="Verified receivables financing lifecycle. Payment routing is default; smart-contract escrow is optional."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5 mb-6">
        <KpiCard
          label="In Review"
          value={String(counts.review)}
          hint="verification · buyer confirmation"
          icon={<ShieldCheck className="size-4" />}
        />
        <KpiCard
          label="Rejected"
          value={String(counts.rejected)}
          hint="declined receivables"
          icon={<XCircle className="size-4" />}
        />
        <KpiCard
          label="Settlement Setup"
          value={String(counts.setup)}
          hint="assignment · approval · routing"
          icon={<Wallet className="size-4" />}
        />
        <KpiCard
          label="Active Financing"
          value={String(counts.active)}
          hint="capital deployed · awaiting buyer"
          icon={<Banknote className="size-4" />}
        />
        <KpiCard
          label="Settled / Closed"
          value={String(counts.done)}
          hint="distribution complete"
          icon={<CheckCircle2 className="size-4" />}
        />
      </div>

      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="relative flex-1 min-w-64 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search AR ID or buyer…"
            className="pl-9 bg-card"
          />
        </div>
        <div className="text-xs text-muted-foreground inline-flex items-center gap-1 ml-1">
          <Filter className="size-3.5" /> {filtered.length} of {items.length}
        </div>
      </div>

      {isLoading ? (
        <div className="text-sm text-muted-foreground p-8 text-center">Loading pipeline…</div>
      ) : (
        <PipelineBoardScroller>
          {DISPLAY_STAGES.map((stage) => {
            const stageItems = byStage.get(stage) ?? [];
            const tone = STAGE_TONE[stage];
            return (
              <StageColumn
                key={stage}
                stage={stage}
                items={stageItems}
                tone={tone}
                onOpen={(item) =>
                  navigate({ to: "/financer/pipeline/$arId", params: { arId: item.ar_number } })
                }
              />
            );
          })}
        </PipelineBoardScroller>
      )}
    </div>
  );
}

const PAGE_SIZE = 10;

function StageColumn({
  stage,
  items,
  tone,
  onOpen,
}: {
  stage: ARStage;
  items: ARRow[];
  tone: { bar: string; chip: string };
  onOpen: (i: ARRow) => void;
}) {
  const [page, setPage] = useState(0);
  const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const slice = items.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  return (
    <div className="w-[270px] shrink-0">
      <div
        className={cn(
          "rounded-t-xl border border-b-0 px-3 py-2.5 flex items-center justify-between",
          tone.bar,
        )}
      >
        <div className={cn("text-xs font-semibold uppercase tracking-wider", tone.chip)}>
          {stageLabel(stage)}
        </div>
        <span className="text-[10px] font-bold rounded-full bg-white/70 px-1.5 py-0.5 text-foreground/70 ring-1 ring-border/60">
          {items.length}
        </span>
      </div>
      <div className="rounded-b-xl border border-t-0 p-2 min-h-[320px] space-y-2 bg-card/40">
        {items.length === 0 && (
          <div className="text-[11px] text-muted-foreground text-center py-8 italic">No items</div>
        )}
        {slice.map((item) => (
          <PipelineCard key={item.id} item={item} onOpen={() => onOpen(item)} />
        ))}
        {totalPages > 1 && (
          <div className="flex items-center justify-between pt-2 border-t mt-2">
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2"
              disabled={safePage === 0}
              onClick={() => setPage(safePage - 1)}
            >
              <ChevronLeft className="size-3.5" />
            </Button>
            <span className="text-[10px] text-muted-foreground">
              {safePage + 1} / {totalPages}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-7 px-2"
              disabled={safePage >= totalPages - 1}
              onClick={() => setPage(safePage + 1)}
            >
              <ChevronRightIcon className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Renders a top + bottom horizontal scrollbar pair that share the same scroll position. */
function PipelineBoardScroller({ children }: { children: React.ReactNode }) {
  const topRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const innerRef = useRef<HTMLDivElement>(null);
  const [innerWidth, setInnerWidth] = useState(0);
  const syncing = useRef(false);

  useEffect(() => {
    if (!innerRef.current) return;
    const ro = new ResizeObserver(() => {
      if (innerRef.current) setInnerWidth(innerRef.current.scrollWidth);
    });
    ro.observe(innerRef.current);
    setInnerWidth(innerRef.current.scrollWidth);
    return () => ro.disconnect();
  }, []);

  function onScroll(from: "top" | "bottom") {
    if (syncing.current) {
      syncing.current = false;
      return;
    }
    const src = from === "top" ? topRef.current : bottomRef.current;
    const dst = from === "top" ? bottomRef.current : topRef.current;
    if (!src || !dst) return;
    syncing.current = true;
    dst.scrollLeft = src.scrollLeft;
  }

  return (
    <div className="-mx-6 px-6 pb-4">
      <div
        ref={topRef}
        onScroll={() => onScroll("top")}
        className="overflow-x-auto overflow-y-hidden mb-2"
      >
        <div style={{ width: innerWidth, height: 1 }} />
      </div>
      <div ref={bottomRef} onScroll={() => onScroll("bottom")} className="overflow-x-auto">
        <div ref={innerRef} className="flex gap-3 min-w-max">
          {children}
        </div>
      </div>
    </div>
  );
}

function PipelineCard({ item, onOpen }: { item: ARRow; onOpen: () => void }) {
  const next = nextActionFor(item.current_stage as ARStage);
  const risk = item.risk_score;
  const riskTone =
    risk >= 85 ? "text-success" : risk >= 70 ? "text-warning-foreground" : "text-destructive";
  const isRejected = item.current_stage === "Rejected";
  return (
    <button
      onClick={onOpen}
      className={cn(
        "w-full text-left rounded-lg border bg-card p-3 hover:shadow-soft transition group",
        isRejected
          ? "border-rose-200 bg-rose-50/30 hover:border-rose-400"
          : "hover:border-primary/50",
      )}
    >
      <div className="font-mono text-[11px] text-muted-foreground">{item.ar_number}</div>
      <div className="font-semibold text-sm leading-tight text-foreground truncate">
        {item.buyer_name}
      </div>

      <div className="grid grid-cols-2 gap-1.5 text-[11px] mt-2 mb-2.5">
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Financing</div>
          <div className="font-semibold text-foreground">
            ${(Number(item.financing_amount) / 1000).toFixed(0)}K
          </div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">APR</div>
          <div className="font-semibold text-foreground">{item.apr}%</div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Risk</div>
          <div className={cn("font-semibold", riskTone)}>{risk}</div>
        </div>
        <div className="rounded bg-muted/50 px-2 py-1">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Due</div>
          <div className="font-semibold text-foreground truncate">{item.due_date}</div>
        </div>
      </div>

      <div
        className={cn(
          "flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-[11px]",
          next.actionable ? "border-primary/30 bg-brand-gradient/5" : "border-border bg-muted/30",
        )}
      >
        <div className="min-w-0">
          <div className="text-[9px] uppercase tracking-wider text-muted-foreground">
            Next action
          </div>
          <div
            className={cn(
              "font-semibold truncate",
              next.actionable ? "text-primary" : "text-muted-foreground",
            )}
          >
            {next.label}
          </div>
        </div>
        <ArrowRight
          className={cn(
            "size-3.5 shrink-0 transition",
            next.actionable ? "text-primary group-hover:translate-x-0.5" : "text-muted-foreground",
          )}
        />
      </div>
    </button>
  );
}
