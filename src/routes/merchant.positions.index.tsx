import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { merchantPositions } from "@/lib/mock-data";
import { Layers, TrendingUp, CalendarClock, CheckCircle2, Loader2, AlertTriangle, Wallet as WalletIcon } from "lucide-react";

export const Route = createFileRoute("/merchant/positions/")({
  component: Positions,
});

// Wallet balances mirror merchant.wallet.tsx — kept simple for the modal.
const walletBalances = [
  { asset: "USDC", network: "Polygon", amount: 45000 },
  { asset: "USDT", network: "Ethereum", amount: 28000 },
  { asset: "USDC", network: "Base", amount: 18500 },
];

function fmt(n: number) { return "$" + n.toLocaleString(); }

function Positions() {
  const navigate = useNavigate();
  const totalFinanced = merchantPositions.reduce((s, r) => s + r.financed, 0);
  const outstanding = merchantPositions.reduce((s, r) => s + r.outstanding, 0);
  const active = merchantPositions.filter(r => r.status === "Active").length;
  const closed = merchantPositions.filter(r => r.status === "Closed").length;

  type Pos = typeof merchantPositions[number];
  const [repayOpen, setRepayOpen] = useState(false);
  const [repayPos, setRepayPos] = useState<Pos | null>(null);
  const [payAsset, setPayAsset] = useState(walletBalances[0]);
  const [amount, setAmount] = useState("");
  const [stage, setStage] = useState<"form" | "processing" | "done">("form");

  function openRepay(p: Pos) {
    setRepayPos(p);
    const total = p.outstanding + p.interest;
    setAmount(String(total));
    setPayAsset(walletBalances[0]);
    setStage("form");
    setRepayOpen(true);
  }

  function confirm() {
    setStage("processing");
    setTimeout(() => setStage("done"), 1400);
  }

  const apr = (p: Pos) => p.financed ? ((p.interest / p.financed) * 12 * 100).toFixed(2) + "%" : "—";
  const amtNum = parseFloat(amount.replace(/[^0-9.]/g, "")) || 0;
  const totalDue = repayPos ? repayPos.outstanding + repayPos.interest : 0;
  const insufficient = amtNum > payAsset.amount;

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Capital" title="Financing Positions" subtitle="All financings advanced against your approved collateral." />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Total Financed" value={`$${totalFinanced.toLocaleString()}`} hint={`${merchantPositions.length} positions`} icon={<Layers className="size-4" />} />
        <KpiCard label="Outstanding" value={`$${outstanding.toLocaleString()}`} hint="principal due" icon={<TrendingUp className="size-4" />} />
        <KpiCard label="Active" value={String(active)} hint="open positions" icon={<CalendarClock className="size-4" />} />
        <KpiCard label="Closed" value={String(closed)} hint="repaid in full" icon={<CheckCircle2 className="size-4" />} />
      </div>

      <SectionCard title="Open Positions" description="Each row links to the underlying collateral and supports early repayment using your wallet balance.">
        <DataTable
          data={merchantPositions}
          searchKeys={["id", "collateral", "invoice"]}
          onRowClick={(r) => navigate({ to: "/merchant/positions/$positionId", params: { positionId: r.id } })}
          filters={[{ key: "status", label: "Status", options: ["Active", "Closed"].map(v => ({ label: v, value: v })) }]}
          columns={[
            { key: "id", header: "Position ID" },
            { key: "collateral", header: "Collateral", render: r => (
              <span className="font-mono text-xs text-primary">{r.collateral} · {r.invoice}</span>
            ) },
            { key: "financed", header: "Financed", render: r => `$${r.financed.toLocaleString()}`, sortValue: r => r.financed },
            { key: "outstanding", header: "Outstanding", render: r => `$${r.outstanding.toLocaleString()}`, sortValue: r => r.outstanding },
            { key: "rate", header: "Interest Rate", render: r => <span className="text-xs">{apr(r)}</span> },
            { key: "interest", header: "Interest", render: r => `$${r.interest.toLocaleString()}` },
            { key: "due", header: "Due Date" },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            { key: "act", header: "", render: r => (
              <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <Button asChild size="sm" variant="ghost" className="h-7 px-2 text-xs">
                  <Link to="/merchant/positions/$positionId" params={{ positionId: r.id }}>View Position</Link>
                </Button>
                {r.status === "Active" && (
                  <Button size="sm" className="bg-brand-gradient text-primary-foreground h-7 px-2 text-xs" onClick={() => openRepay(r)}>Early Repayment</Button>
                )}
              </div>
            ) },
          ]}
        />
      </SectionCard>

      {/* EARLY REPAYMENT MODAL */}
      <Dialog open={repayOpen} onOpenChange={(o) => { setRepayOpen(o); if (!o) setStage("form"); }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Early Repayment{repayPos ? ` · ${repayPos.id}` : ""}</DialogTitle>
            <DialogDescription>
              {stage === "form" && "Repay using your wallet balance. Partial repayments allowed."}
              {stage === "processing" && "Submitting repayment to escrow contract…"}
              {stage === "done" && "Repayment broadcast on-chain."}
            </DialogDescription>
          </DialogHeader>

          {repayPos && stage === "form" && (
            <div className="grid gap-3 py-1">
              <div className="rounded-lg bg-card-muted/50 p-3 text-xs space-y-1.5">
                <div className="flex justify-between"><span className="text-muted-foreground">Collateral</span><span className="font-mono">{repayPos.collateral} · {repayPos.invoice}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Outstanding</span><span className="font-medium">{fmt(repayPos.outstanding)}</span></div>
                <div className="flex justify-between"><span className="text-muted-foreground">Accrued Interest</span><span className="font-medium">{fmt(repayPos.interest)}</span></div>
                <div className="flex justify-between border-t pt-1.5 mt-1"><span className="text-muted-foreground">Total Due</span><span className="font-semibold">{fmt(totalDue)}</span></div>
              </div>

              <div className="space-y-1.5">
                <Label>Pay From</Label>
                <select
                  value={`${payAsset.asset}-${payAsset.network}`}
                  onChange={(e) => {
                    const found = walletBalances.find(b => `${b.asset}-${b.network}` === e.target.value);
                    if (found) setPayAsset(found);
                  }}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                >
                  {walletBalances.map(b => (
                    <option key={`${b.asset}-${b.network}`} value={`${b.asset}-${b.network}`}>
                      {b.asset} · {b.network} — bal {fmt(b.amount)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Amount ({payAsset.asset})</Label>
                <div className="relative">
                  <Input value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <button type="button" onClick={() => setAmount(String(totalDue))} className="absolute right-2 top-1.5 text-[11px] font-semibold text-primary px-1.5 py-0.5 rounded hover:bg-primary/10">FULL</button>
                </div>
              </div>

              {insufficient && (
                <div className="text-xs text-warning flex items-center gap-1">
                  <AlertTriangle className="size-3" /> Amount exceeds wallet balance — reduce amount or top up wallet.
                </div>
              )}
            </div>
          )}

          {stage === "processing" && (
            <div className="py-8 text-center"><Loader2 className="size-10 mx-auto text-primary animate-spin mb-3" /><div className="text-sm font-medium">Settling via escrow contract…</div></div>
          )}
          {stage === "done" && repayPos && (
            <div className="py-6 text-center space-y-2">
              <CheckCircle2 className="size-12 mx-auto text-success" />
              <div className="font-semibold">Repayment confirmed</div>
              <div className="text-xs text-muted-foreground">{fmt(amtNum)} {payAsset.asset} applied to {repayPos.id}</div>
              <div className="text-[10px] text-muted-foreground font-mono">Tx 0x{Math.random().toString(16).slice(2, 10)}…{Math.random().toString(16).slice(2, 6)}</div>
            </div>
          )}

          <DialogFooter>
            {stage === "form" && (
              <>
                <Button variant="outline" onClick={() => setRepayOpen(false)}>Cancel</Button>
                <Button disabled={amtNum <= 0 || insufficient} className="bg-brand-gradient text-primary-foreground" onClick={confirm}>
                  <WalletIcon className="size-4 mr-1" /> Confirm Repayment
                </Button>
              </>
            )}
            {stage === "done" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setRepayOpen(false)}>Done</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
