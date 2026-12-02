import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Coins, Landmark, Plus, TrendingUp, Wallet } from "lucide-react";
import { PageHeader, KpiCard, SectionCard, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getSession } from "@/lib/auth";
import { errorMessage, formatUsd } from "@/lib/utils";
import { useCreatePool, usePoolList } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/pools/")({
  component: FinancerPools,
});

const EMPTY_FORM = {
  name: "",
  description: "",
  targetApy: "9",
  lockDays: "60",
  maxSize: "1000000",
};

function FinancerPools() {
  const navigate = useNavigate();
  const { data: pools = [], isLoading } = usePoolList();
  const createPool = useCreatePool();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);

  const sum = (pick: (p: (typeof pools)[number]) => number) =>
    pools.reduce((s, p) => s + Number(pick(p)), 0);
  const apy = Number(form.targetApy);
  const lock = Number(form.lockDays);
  const max = Number(form.maxSize);
  const valid = form.name.trim() !== "" && apy > 0 && lock > 0 && Number.isInteger(lock) && max > 0;

  async function submit() {
    if (!valid) return;
    try {
      await createPool.mutateAsync({
        managerId: getSession()?.userId ?? "",
        name: form.name.trim(),
        description: form.description.trim(),
        targetApy: apy,
        lockDays: lock,
        maxSize: max,
      });
      toast.success("Pool created");
      setOpen(false);
      setForm(EMPTY_FORM);
    } catch (e) {
      toast.error(errorMessage(e, "Could not create the pool"));
    }
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        title="Investor Pools"
        subtitle="Capital from investors that you allocate to approved invoices."
        actions={
          <Button className="bg-brand-gradient text-white" onClick={() => setOpen(true)}>
            <Plus className="size-4 mr-1.5" /> Create pool
          </Button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard
          label="Total pool capital"
          value={formatUsd(sum((p) => p.nav))}
          hint={`${pools.length} pools`}
          icon={<Landmark className="size-4" />}
        />
        <KpiCard
          label="Deployed in invoices"
          value={formatUsd(sum((p) => p.deployed_capital))}
          hint="Out in active invoices"
          icon={<Coins className="size-4" />}
        />
        <KpiCard
          label="Idle liquidity"
          value={formatUsd(sum((p) => p.available_liquidity))}
          hint="Available to fund invoices"
          icon={<Wallet className="size-4" />}
        />
        <KpiCard
          label="Yield paid to investors"
          value={formatUsd(
            sum((p) => p.total_yield_paid),
            2,
          )}
          hint="From repaid invoices"
          icon={<TrendingUp className="size-4" />}
        />
      </div>

      <SectionCard title="Pools">
        <DataTable
          data={pools}
          searchKeys={["name", "pool_number"]}
          empty={isLoading ? "Loading…" : "No pools yet. Create the first one."}
          onRowClick={(r) =>
            navigate({ to: "/financer/pools/$poolId", params: { poolId: r.pool_number } })
          }
          columns={[
            { key: "name", header: "Pool" },
            { key: "target_apy", header: "Target APY", render: (r) => `${r.target_apy}%` },
            { key: "lock_days", header: "Lock", render: (r) => `${r.lock_days} days` },
            {
              key: "nav",
              header: "Pool size",
              render: (r) => formatUsd(r.nav),
              sortValue: (r) => r.nav,
            },
            {
              key: "deployed_capital",
              header: "Deployed",
              render: (r) => formatUsd(r.deployed_capital),
              sortValue: (r) => r.deployed_capital,
            },
            {
              key: "available_liquidity",
              header: "Idle",
              render: (r) => formatUsd(r.available_liquidity),
              sortValue: (r) => r.available_liquidity,
            },
            {
              key: "utilization_pct",
              header: "Utilization",
              render: (r) => `${r.utilization_pct}%`,
            },
            { key: "investor_count", header: "Investors" },
            { key: "active_invoice_count", header: "Active invoices" },
            { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
          ]}
        />
      </SectionCard>

      <Dialog open={open} onOpenChange={(o) => !o && !createPool.isPending && setOpen(false)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create pool</DialogTitle>
            <DialogDescription>
              Investors deposit USDC into the pool; you fund approved invoices from it.
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="pool-name">
                Pool name<span className="text-destructive ml-0.5">*</span>
              </Label>
              <Input
                id="pool-name"
                placeholder="Cargo Receivables Pool 30D"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="pool-description">Description</Label>
              <Textarea
                id="pool-description"
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="pool-apy">Target APY (%)</Label>
                <Input
                  id="pool-apy"
                  type="number"
                  min="0"
                  step="0.1"
                  value={form.targetApy}
                  onChange={(e) => setForm({ ...form, targetApy: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pool-lock">Lock period (days)</Label>
                <Input
                  id="pool-lock"
                  type="number"
                  min="1"
                  step="1"
                  value={form.lockDays}
                  onChange={(e) => setForm({ ...form, lockDays: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="pool-max">Maximum size (USDC)</Label>
                <Input
                  id="pool-max"
                  type="number"
                  min="1"
                  value={form.maxSize}
                  onChange={(e) => setForm({ ...form, maxSize: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setOpen(false)}
              disabled={createPool.isPending}
            >
              Cancel
            </Button>
            <Button
              className="bg-brand-gradient text-white"
              onClick={submit}
              disabled={!valid || createPool.isPending}
            >
              {createPool.isPending ? "Creating…" : "Create pool"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
