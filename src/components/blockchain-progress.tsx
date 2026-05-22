import { useEffect, useState } from "react";
import { Loader2, CheckCircle2, Circle, Zap, Network, Hash, Fuel } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BlockchainMeta {
  network: string;
  contract?: string;
  estGas?: string;
  gasPriceGwei?: string;
  nonce?: number;
}

export function BlockchainProgress({
  active,
  steps,
  totalMs = 6000,
  meta,
}: {
  active: boolean;
  steps: string[];
  totalMs?: number;
  meta?: BlockchainMeta;
}) {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    if (!active) { setIdx(0); return; }
    setIdx(0);
    const per = Math.max(700, Math.floor(totalMs / steps.length));
    const id = setInterval(() => {
      setIdx((i) => (i < steps.length - 1 ? i + 1 : i));
    }, per);
    return () => clearInterval(id);
  }, [active, steps.length, totalMs]);

  return (
    <div className="rounded-xl border bg-muted/30 p-4 space-y-3">
      <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider font-semibold text-muted-foreground">
        <Zap className="size-3.5 text-primary" />
        On-chain execution
        <span className="ml-auto inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-2 py-0.5 text-[10px] normal-case tracking-normal">
          <Loader2 className="size-3 animate-spin" /> Broadcasting
        </span>
      </div>

      {meta && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[10px]">
          <MetaPill icon={<Network className="size-3" />} label="Network" value={meta.network} />
          {meta.estGas && <MetaPill icon={<Fuel className="size-3" />} label="Est. Gas" value={meta.estGas} />}
          {meta.gasPriceGwei && <MetaPill icon={<Fuel className="size-3" />} label="Gas Price" value={`${meta.gasPriceGwei} gwei`} />}
          {meta.nonce !== undefined && <MetaPill icon={<Hash className="size-3" />} label="Nonce" value={String(meta.nonce)} />}
        </div>
      )}

      <ul className="space-y-1.5">
        {steps.map((s, i) => {
          const done = i < idx;
          const current = i === idx;
          return (
            <li key={s} className={cn(
              "flex items-center gap-2 text-xs rounded-md px-2 py-1.5 transition",
              current && "bg-primary/5 text-foreground",
              done && "text-muted-foreground",
              !done && !current && "text-muted-foreground/60",
            )}>
              {done ? <CheckCircle2 className="size-3.5 text-success shrink-0" /> :
                current ? <Loader2 className="size-3.5 animate-spin text-primary shrink-0" /> :
                <Circle className="size-3.5 shrink-0" />}
              <span className="font-medium">{s}</span>
              {current && (
                <span className="ml-auto font-mono text-[10px] text-muted-foreground">
                  pending…
                </span>
              )}
              {done && (
                <span className="ml-auto font-mono text-[10px] text-success">
                  ✓ confirmed
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function MetaPill({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-md bg-background border px-2 py-1.5">
      <div className="flex items-center gap-1 text-muted-foreground uppercase tracking-wider">{icon}{label}</div>
      <div className="font-mono text-[11px] text-foreground mt-0.5 truncate">{value}</div>
    </div>
  );
}
