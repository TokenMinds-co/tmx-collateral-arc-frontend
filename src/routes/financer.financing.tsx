import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Wallet, CheckCircle2, Clock, Layers, ArrowRight } from "lucide-react";

export const Route = createFileRoute("/financer/financing")({
  component: Financing,
});

type Row = {
  ar: string;
  merchant: string;
  buyer: string;
  invoice: number;
  eligible: number;
  funded: number;
  score: number;
  escrow: "Locked" | "Pending Funding" | "Released" | "Completed";
  funding: "Not Funded" | "Partially Funded" | "Fully Funded";
  apr: string;
  tenor: string;
};

const rows: Row[] = [
  { ar: "AR-9921", merchant: "Atlas Trading", buyer: "Global Imports Ltd", invoice: 75000, eligible: 67500, funded: 67500, score: 94, escrow: "Released", funding: "Fully Funded", apr: "8.5%", tenor: "60d" },
  { ar: "AR-9924", merchant: "Stratos Retail", buyer: "Vertex Wholesale", invoice: 89000, eligible: 80100, funded: 56000, score: 88, escrow: "Locked", funding: "Partially Funded", apr: "9.0%", tenor: "75d" },
  { ar: "AR-9928", merchant: "Helios Logistics", buyer: "Apex Distribution", invoice: 128000, eligible: 115200, funded: 0, score: 86, escrow: "Locked", funding: "Not Funded", apr: "9.2%", tenor: "60d" },
  { ar: "AR-9926", merchant: "Pinnacle Industries", buyer: "Helix Trading Co", invoice: 64000, eligible: 54400, funded: 0, score: 83, escrow: "Pending Funding", funding: "Not Funded", apr: "10.1%", tenor: "45d" },
  { ar: "AR-9931", merchant: "Marlin Exports", buyer: "Nova Retail LLC", invoice: 210000, eligible: 178500, funded: 178500, score: 91, escrow: "Completed", funding: "Fully Funded", apr: "8.2%", tenor: "90d" },
];

function Financing() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"fund" | "release">("fund");
  const [active, setActive] = useState<Row | null>(null);

  const start = (r: Row, m: "fund" | "release") => { setActive(r); setMode(m); setOpen(true); };

  const totals = {
    queue: rows.filter(r => r.funding !== "Fully Funded").length,
    eligible: rows.reduce((s, r) => s + r.eligible, 0),
    deployed: rows.reduce((s, r) => s + r.funded, 0),
    avgApr: (rows.reduce((s, r) => s + parseFloat(r.apr), 0) / rows.length).toFixed(2) + "%",
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Capital Deployment"
        title="Financing"
        subtitle="Approved collateral ready to be funded. Only ARs cleared in AR Verification appear in this queue."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="In Funding Queue" value={String(totals.queue)} hint="awaiting capital" icon={<Clock className="size-4" />} />
        <KpiCard label="Eligible Capital" value={`$${(totals.eligible / 1000).toFixed(0)}K`} hint="advance-ready" icon={<Layers className="size-4" />} />
        <KpiCard label="Deployed" value={`$${(totals.deployed / 1000).toFixed(0)}K`} hint="across queue" icon={<Wallet className="size-4" />} />
        <KpiCard label="Avg APR" value={totals.avgApr} hint="weighted" icon={<CheckCircle2 className="size-4" />} />
      </div>

      <div className="rounded-2xl bg-brand-soft border p-4 mb-6 flex items-center gap-3 text-sm">
        <div className="size-8 rounded-lg bg-brand-gradient text-white grid place-items-center"><ArrowRight className="size-4" /></div>
        <div className="flex-1">
          <div className="font-medium text-foreground">Sequential workflow</div>
          <div className="text-xs text-muted-foreground">AR Verification approves collateral → Financing funds the position → Escrow locks settlement.</div>
        </div>
        <Button size="sm" variant="outline" onClick={() => navigate({ to: "/financer/ar-verification" })}>Review AR Queue</Button>
      </div>

      <SectionCard title="Approved Collateral — Funding Queue" description="Only AR records approved by underwriting appear here.">
        <DataTable
          data={rows}
          searchKeys={["ar", "merchant", "buyer"]}
          onRowClick={(r) => navigate({ to: "/ar-verification/$arId", params: { arId: r.ar } })}
          filters={[
            { key: "funding", label: "Funding", options: ["Not Funded", "Partially Funded", "Fully Funded"].map(v => ({ label: v, value: v })) },
            { key: "escrow", label: "Escrow", options: ["Locked", "Pending Funding", "Released", "Completed"].map(v => ({ label: v, value: v })) },
          ]}
          columns={[
            { key: "ar", header: "AR ID" },
            { key: "merchant", header: "Merchant" },
            { key: "buyer", header: "Buyer" },
            { key: "invoice", header: "Invoice", render: r => `$${r.invoice.toLocaleString()}`, sortValue: r => r.invoice },
            { key: "eligible", header: "Eligible", render: r => `$${r.eligible.toLocaleString()}`, sortValue: r => r.eligible },
            { key: "score", header: "Score", render: r => (
              <div className="flex items-center gap-2">
                <div className="h-1.5 w-20 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full ${r.score >= 90 ? "bg-success" : r.score >= 80 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${r.score}%` }} />
                </div>
                <span className="text-xs font-mono text-muted-foreground">{r.score}</span>
              </div>
            ), sortValue: r => r.score },
            { key: "escrow", header: "Escrow", render: r => <StatusBadge status={r.escrow} /> },
            { key: "funding", header: "Funding", render: r => <StatusBadge status={r.funding} /> },
            { key: "act", header: "", render: r => (
              <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                {r.funding !== "Fully Funded" && (
                  <Button size="sm" className="bg-brand-gradient text-white" onClick={() => start(r, "fund")}>Fund</Button>
                )}
                {r.escrow === "Locked" && r.funding === "Fully Funded" && (
                  <Button size="sm" variant="outline" onClick={() => start(r, "release")}>Release</Button>
                )}
                <Button size="sm" variant="ghost" onClick={() => navigate({ to: "/ar-verification/$arId", params: { arId: r.ar } })}>Details</Button>
              </div>
            ) },
          ]}
        />
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {mode === "fund" ? `Fund Collateral — ${active?.ar}` : `Release Escrow — ${active?.ar}`}
            </DialogTitle>
            <DialogDescription>
              {mode === "fund"
                ? `Deploy capital against approved collateral for ${active?.merchant}.`
                : `Release locked funds from escrow to ${active?.merchant}.`}
            </DialogDescription>
          </DialogHeader>
          {active && (
            <div className="grid gap-3 py-2">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg bg-muted/40 p-2.5"><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Buyer</div><div className="font-medium text-foreground mt-0.5">{active.buyer}</div></div>
                <div className="rounded-lg bg-muted/40 p-2.5"><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Invoice</div><div className="font-medium text-foreground mt-0.5">${active.invoice.toLocaleString()}</div></div>
              </div>
              <div className="space-y-1.5"><Label>{mode === "fund" ? "Funding Amount (USDC)" : "Release Amount (USDC)"}</Label><Input defaultValue={`${(active.eligible - active.funded).toLocaleString()}`} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>APR</Label><Input defaultValue={active.apr} /></div>
                <div className="space-y-1.5"><Label>Tenor</Label><Input defaultValue={active.tenor} /></div>
              </div>
              <div className="space-y-1.5"><Label>Settlement Network</Label><Input defaultValue="Polygon · USDC" /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="bg-brand-gradient text-white" onClick={() => setOpen(false)}>
              {mode === "fund" ? "Deploy Capital" : "Release to Merchant"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
