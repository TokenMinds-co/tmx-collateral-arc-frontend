import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import {
  Activity,
  ArrowRight,
  Banknote,
  CheckCircle2,
  FileSearch,
  Landmark,
  Send,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { PageHeader, KpiCard, StatusBadge, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { formatUsd } from "@/lib/utils";
import { displayStageFor, normalizeStage } from "@/lib/lifecycle";
import { useARList, usePoolList } from "@/lib/ar-queries";

export const Route = createFileRoute("/financer/dashboard")({
  component: FinancerDashboard,
});

// Every number on this page comes from live data (invoices and pools), so it
// starts at zero after a demo reset and moves as the demo is played.
function FinancerDashboard() {
  const navigate = useNavigate();
  const { data: ars = [] } = useARList();
  const { data: pools = [] } = usePoolList();

  // One bucket per invoice: where it is in the pipeline.
  const stageOf = (raw: string) => displayStageFor(normalizeStage(raw));
  const count = (stage: string) => ars.filter((a) => stageOf(a.current_stage) === stage).length;
  const inProgress = ars.filter(
    (a) => !["Closed", "Rejected"].includes(stageOf(a.current_stage)),
  ).length;
  const closed = ars.filter((a) => stageOf(a.current_stage) === "Closed");

  const deployed = pools.reduce((s, p) => s + Number(p.deployed_capital), 0);
  const poolCapital = pools.reduce((s, p) => s + Number(p.nav), 0);
  const idle = pools.reduce((s, p) => s + Number(p.available_liquidity), 0);
  const feesEarned = closed.reduce((s, a) => s + Number(a.platform_fee ?? 0), 0);

  // What is waiting, and on whom.
  const queue = [
    {
      label: "Waiting for buyer confirmation",
      count: count("Submitted"),
      icon: <Send className="size-4" />,
    },
    {
      label: "Ready for your review",
      count: count("Review Pending"),
      icon: <FileSearch className="size-4" />,
    },
    {
      label: "Ready to fund",
      count: count("Payment Route Ready"),
      icon: <Banknote className="size-4" />,
    },
    {
      label: "Ready to close",
      count: count("Settlement Completed"),
      icon: <CheckCircle2 className="size-4" />,
    },
  ];

  const pipelineRows = ars.slice(0, 8).map((a) => ({
    arId: a.ar_number,
    buyer: a.buyer_name,
    amount: Number(a.invoice_amount),
    status: normalizeStage(a.current_stage),
  }));

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-2xl bg-hero p-8 lg:p-10 text-white mb-8 relative overflow-hidden">
        <div className="relative">
          <PageHeader
            tone="dark"
            eyebrow="Financer Portal"
            title="Trade Finance Dashboard"
            subtitle="Review invoices, fund them from investor pools, and close them when the buyer pays."
            actions={
              <>
                <Button
                  asChild
                  className="bg-white text-primary hover:bg-white/90 font-semibold shadow-glow"
                >
                  <Link to="/financer/pipeline">
                    <ShieldCheck className="size-4 mr-1" /> Open pipeline
                  </Link>
                </Button>
                <Button
                  asChild
                  variant="outline"
                  className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white"
                >
                  <Link to="/financer/pools">
                    <Landmark className="size-4 mr-1" /> Investor pools
                  </Link>
                </Button>
              </>
            }
          />
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard
          label="Invoices in progress"
          value={String(inProgress)}
          hint={`${ars.length} submitted in total`}
          icon={<Activity className="size-4" />}
        />
        <KpiCard
          label="Out in invoices"
          value={formatUsd(deployed)}
          hint="Paid to sellers, waiting for the buyer"
          icon={<Banknote className="size-4" />}
        />
        <KpiCard
          label="Pool capital"
          value={formatUsd(poolCapital)}
          hint={`${formatUsd(idle)} idle in ${pools.length} pool${pools.length === 1 ? "" : "s"}`}
          icon={<Landmark className="size-4" />}
        />
        <KpiCard
          label="Platform fees earned"
          value={formatUsd(feesEarned, 2)}
          hint={`From ${closed.length} closed invoice${closed.length === 1 ? "" : "s"}`}
          icon={<Wallet className="size-4" />}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-3 mb-8">
        <SectionCard
          title="Invoice queue"
          description="How many invoices are at each step"
          className="lg:col-span-1"
        >
          <ul className="space-y-2.5 text-sm">
            {queue.map((q) => (
              <li key={q.label}>
                <button
                  onClick={() => navigate({ to: "/financer/pipeline" })}
                  className="w-full flex items-center justify-between rounded-xl border bg-card p-3 hover:border-primary/40 hover:shadow-soft transition group"
                >
                  <div className="flex items-center gap-3 text-foreground/90">
                    <div className="size-9 rounded-lg bg-brand-gradient text-white grid place-items-center shadow-soft">
                      {q.icon}
                    </div>
                    <span className="font-medium text-left">{q.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`text-lg font-bold ${q.count > 0 ? "text-primary" : "text-muted-foreground"}`}
                    >
                      {q.count}
                    </span>
                    <ArrowRight className="size-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-0.5 transition" />
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </SectionCard>

        <div className="lg:col-span-2">
          <SectionCard
            title="Recent invoices"
            description="The latest invoices and where each one is"
            action={
              <Button asChild size="sm" variant="outline">
                <Link to="/financer/pipeline">View all</Link>
              </Button>
            }
          >
            <DataTable
              data={pipelineRows}
              searchKeys={["buyer", "arId"]}
              empty="No invoices yet. They appear here when a seller submits one."
              onRowClick={(r) =>
                navigate({ to: "/financer/pipeline/$arId", params: { arId: r.arId } })
              }
              columns={[
                { key: "arId", header: "Invoice" },
                { key: "buyer", header: "Buyer" },
                {
                  key: "amount",
                  header: "Amount",
                  render: (r) => formatUsd(r.amount),
                  sortValue: (r) => r.amount,
                },
                {
                  key: "status",
                  header: "Stage",
                  render: (r) => <StatusBadge status={r.status} />,
                },
              ]}
            />
          </SectionCard>
        </div>
      </div>
    </div>
  );
}
