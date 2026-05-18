import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { ShieldCheck, ListChecks, Users, Ban, Plus, X, FileCheck, Globe2, Eye } from "lucide-react";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/financer/compliance")({
  component: Compliance,
});

type PolicyType = "Transfer Limit" | "Address Whitelist" | "Address Blacklist" | "Multi-Approval";
type Policy = {
  id: string; name: string; type: PolicyType; summary: string; wallets: string[];
  status: "Active" | "Suspended"; threshold?: string; approvers?: string; blocks?: number;
};

const initialPolicies: Policy[] = [
  { id: "POL-001", name: "High-Value Transfer Approval", type: "Multi-Approval", summary: "2-of-3 approval for tx > $50,000", wallets: ["Bank Alpha Treasury", "Gulf Finance", "Noor Digital Bank"], status: "Active", approvers: "2 of 3", threshold: "$50,000" },
  { id: "POL-002", name: "Daily Outbound Cap", type: "Transfer Limit", summary: "Transfer Limit · Max $2,000,000 daily", wallets: ["Bank Alpha Treasury", "Gulf Finance", "Noor Digital Bank", "Cedar Capital", "Levant Trust", "Atlas MENA Bank"], status: "Active", threshold: "$2,000,000 / day" },
  { id: "POL-003", name: "Sanctions Blacklist", type: "Address Blacklist", summary: "Address Blacklist · Block 3 address(es)", wallets: ["Bank Alpha Treasury", "Gulf Finance", "Noor Digital Bank", "Cedar Capital", "Levant Trust", "Atlas MENA Bank"], status: "Active", blocks: 3 },
  { id: "POL-004", name: "Whitelisted Counterparties — Cedar", type: "Address Whitelist", summary: "Address Whitelist · Allow only 2 address(es)", wallets: ["Cedar Capital"], status: "Suspended" },
];

const walletPool = ["Bank Alpha Treasury", "Gulf Finance", "Noor Digital Bank", "Cedar Capital", "Levant Trust", "Atlas MENA Bank"];

const typeMeta: Record<PolicyType, { icon: React.ReactNode; tone: string }> = {
  "Transfer Limit": { icon: <ListChecks className="size-4" />, tone: "bg-primary/10 text-primary" },
  "Address Whitelist": { icon: <ShieldCheck className="size-4" />, tone: "bg-success/10 text-success" },
  "Address Blacklist": { icon: <Ban className="size-4" />, tone: "bg-destructive/10 text-destructive" },
  "Multi-Approval": { icon: <Users className="size-4" />, tone: "bg-warning/15 text-warning-foreground" },
};

function Compliance() {
  const [policies, setPolicies] = useState<Policy[]>(initialPolicies);
  const [selectedId, setSelectedId] = useState(policies[0].id);
  const [open, setOpen] = useState(false);
  const [newType, setNewType] = useState<PolicyType>("Transfer Limit");
  const selected = policies.find(p => p.id === selectedId) ?? policies[0];

  const kpis = [
    { label: "Total Policies", value: policies.length, icon: <ShieldCheck className="size-4" />, tone: "bg-muted text-foreground" },
    { label: "Active", value: policies.filter(p => p.status === "Active").length, icon: <FileCheck className="size-4" />, tone: "bg-success/10 text-success" },
    { label: "Multi-Approval", value: policies.filter(p => p.type === "Multi-Approval").length, icon: <Users className="size-4" />, tone: "bg-primary/10 text-primary" },
    { label: "Blacklists Enforced", value: policies.filter(p => p.type === "Address Blacklist").length, icon: <Ban className="size-4" />, tone: "bg-destructive/10 text-destructive" },
  ];

  const toggleStatus = () => {
    setPolicies(prev => prev.map(p => p.id === selected.id ? { ...p, status: p.status === "Active" ? "Suspended" : "Active" } : p));
  };
  const removeWallet = (w: string) => {
    setPolicies(prev => prev.map(p => p.id === selected.id ? { ...p, wallets: p.wallets.filter(x => x !== w) } : p));
  };
  const addWallet = (w: string) => {
    setPolicies(prev => prev.map(p => p.id === selected.id ? { ...p, wallets: [...p.wallets, w] } : p));
  };

  const createPolicy = () => {
    const id = `POL-${String(policies.length + 1).padStart(3, "0")}`;
    setPolicies(prev => [...prev, { id, name: "New Policy", type: newType, summary: `${newType} · pending configuration`, wallets: [], status: "Active" }]);
    setOpen(false);
    setSelectedId(id);
  };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Compliance"
        title="Policy & Risk Controls"
        subtitle="Define transfer limits, address allow/deny lists, and multi-approval workflows. Assign policies to wallets to enforce them across stablecoin transactions."
        actions={
          <Button className="bg-brand-gradient text-white shadow-glow" onClick={() => setOpen(true)}>
            <Plus className="size-4 mr-1" /> New Policy
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        {kpis.map(k => (
          <div key={k.label} className="rounded-2xl border bg-card p-5 shadow-soft">
            <div className={cn("size-10 rounded-xl grid place-items-center", k.tone)}>{k.icon}</div>
            <div className="mt-4 text-3xl font-bold tracking-tight text-foreground">{k.value}</div>
            <div className="text-xs text-muted-foreground mt-1">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2 mb-8">
        <SectionCard title="Policy List" description="LIBRARY" action={<span className="text-xs text-muted-foreground">{policies.length} policies</span>}>
          <div className="divide-y divide-border -mx-2">
            {policies.map(p => (
              <button key={p.id} onClick={() => setSelectedId(p.id)}
                className={cn("w-full flex items-start gap-3 px-3 py-3 text-left transition rounded-lg hover:bg-accent/40",
                  selectedId === p.id && "bg-primary/5 ring-1 ring-primary/20")}>
                <div className={cn("size-9 rounded-lg grid place-items-center shrink-0", typeMeta[p.type].tone)}>{typeMeta[p.type].icon}</div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <div className="font-semibold text-foreground truncate">{p.name}</div>
                    <span className="text-[10px] font-mono text-muted-foreground">{p.id}</span>
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5 truncate">{p.summary}</div>
                </div>
                <div className="flex flex-col items-end gap-1 shrink-0">
                  <span className="text-[10px] text-muted-foreground">{p.wallets.length} wallets</span>
                  <span className={cn("inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full",
                    p.status === "Active" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
                    <span className={cn("size-1.5 rounded-full", p.status === "Active" ? "bg-success" : "bg-destructive")} />
                    {p.status}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </SectionCard>

        <SectionCard title={selected.name}
          description={selected.type.toUpperCase()}
          action={<span className={cn("inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-full",
            selected.status === "Active" ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive")}>
            <span className={cn("size-1.5 rounded-full", selected.status === "Active" ? "bg-success" : "bg-destructive")} />
            {selected.status}
          </span>}>
          <div className="space-y-5">
            <div>
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Rule Summary</Label>
              <div className="mt-1.5 rounded-lg bg-muted/50 px-3 py-2.5 text-sm text-foreground">{selected.summary}</div>
            </div>

            {(selected.threshold || selected.approvers) && (
              <div className="grid grid-cols-2 gap-3">
                {selected.approvers && (
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Required approvers</div>
                    <div className="font-semibold text-foreground mt-0.5">{selected.approvers}</div>
                  </div>
                )}
                {selected.threshold && (
                  <div className="rounded-lg bg-muted/40 px-3 py-2">
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Trigger threshold</div>
                    <div className="font-semibold text-foreground mt-0.5">{selected.threshold}</div>
                  </div>
                )}
              </div>
            )}

            <div>
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Assigned Wallets</Label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {selected.wallets.length === 0 && <span className="text-xs text-muted-foreground italic">No wallets assigned</span>}
                {selected.wallets.map(w => (
                  <span key={w} className="inline-flex items-center gap-1.5 text-xs rounded-full bg-primary/10 text-primary px-2.5 py-1">
                    {w}
                    <button onClick={() => removeWallet(w)} className="hover:text-destructive transition"><X className="size-3" /></button>
                  </span>
                ))}
              </div>
            </div>

            <div>
              <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">Assign Wallet</Label>
              <div className="flex flex-wrap gap-1.5 mt-1.5">
                {walletPool.filter(w => !selected.wallets.includes(w)).map(w => (
                  <button key={w} onClick={() => addWallet(w)} className="inline-flex items-center gap-1 text-xs rounded-full border border-dashed border-border hover:border-primary hover:bg-primary/5 px-2.5 py-1 text-foreground/70 hover:text-primary transition">
                    <Plus className="size-3" /> {w}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2 border-t">
              <Button size="sm" variant="outline" onClick={toggleStatus}>
                {selected.status === "Active" ? "Deactivate" : "Activate"}
              </Button>
              <Button size="sm" variant="outline" className="text-destructive border-destructive/40 hover:bg-destructive/10"
                onClick={() => { setPolicies(prev => prev.filter(p => p.id !== selected.id)); setSelectedId(policies[0]?.id); }}>
                Delete
              </Button>
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard title="Continuous Monitoring" description="Active compliance controls across the financing lifecycle.">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            { icon: <Eye className="size-4" />, t: "AML / Transaction Monitoring", d: "Real-time pattern detection. Auto SAR triggers per jurisdiction.", v: "92%" },
            { icon: <Globe2 className="size-4" />, t: "Sanctions Screening", d: "OFAC, UN, EU, HMT continuous screening on every counterparty.", v: "100%" },
            { icon: <FileCheck className="size-4" />, t: "Audit Trail", d: "Immutable record of every approval, override and document.", v: "100%" },
          ].map(c => (
            <div key={c.t} className="rounded-xl border bg-card-muted/40 p-4">
              <div className="flex items-center gap-2 text-xs uppercase tracking-wider text-muted-foreground">
                <span className="size-7 rounded-md bg-brand-gradient text-white grid place-items-center">{c.icon}</span>
                {c.t}
              </div>
              <p className="text-xs text-foreground/70 mt-3 leading-relaxed">{c.d}</p>
              <div className="mt-3 flex items-center justify-between">
                <span className="text-xs text-muted-foreground">Coverage</span>
                <span className="text-sm font-semibold text-foreground">{c.v}</span>
              </div>
              <div className="mt-1.5 h-1 rounded-full bg-muted overflow-hidden">
                <div className="h-full bg-brand-gradient" style={{ width: c.v }} />
              </div>
            </div>
          ))}
        </div>
      </SectionCard>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>New Compliance Policy</DialogTitle>
            <DialogDescription>BUILDER · configure a policy and assign it to wallets.</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-2">
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wider">Policy Name</Label>
              <Input placeholder="e.g. High-Value Wires Approval" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-[10px] uppercase tracking-wider">Policy Type</Label>
              <div className="grid grid-cols-2 gap-2">
                {(Object.keys(typeMeta) as PolicyType[]).map(t => (
                  <button key={t} onClick={() => setNewType(t)}
                    className={cn("flex items-center gap-2 rounded-lg border px-3 py-2.5 text-sm text-left transition",
                      newType === t ? "border-primary bg-primary/5 text-foreground" : "hover:border-primary/40 text-foreground/80")}>
                    <span className={cn("size-7 rounded-md grid place-items-center", typeMeta[t].tone)}>{typeMeta[t].icon}</span>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase tracking-wider">Max Amount (USD)</Label>
                <Input defaultValue="100000" />
              </div>
              <div className="space-y-1.5">
                <Label className="text-[10px] uppercase tracking-wider">Period</Label>
                <Input defaultValue="Daily" />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="bg-brand-gradient text-white" onClick={createPolicy}>Create Policy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
