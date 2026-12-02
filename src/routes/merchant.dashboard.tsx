import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, KpiCard, SectionCard } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Plus, Wallet, Clock, ArrowDownLeft, Activity, Banknote, ArrowRight, Copy, ShieldCheck, BadgeCheck, Loader2, CheckCircle2, Users } from "lucide-react";
import { payoutLabel, useARList, useEscrowsForMerchant, usePayoutSetup, useTransactionsForMerchant } from "@/lib/ar-queries";
import { isMoneyIn, merchantTransactions, merchantTxLabel } from "@/lib/merchant-tx";
import { merchantStageLabel, type ARStage } from "@/lib/lifecycle";
import { getSession } from "@/lib/auth";
import { toast } from "sonner";

export const Route = createFileRoute("/merchant/dashboard")({
  component: MerchantDashboard,
});

function fmt(n: number) { return "$" + Number(n || 0).toLocaleString(); }

function MerchantDashboard() {
  const session = getSession();
  const merchantId = session?.userId;
  const navigate = useNavigate();
  const [kycOpen, setKycOpen] = useState(false);
  const [kycStage, setKycStage] = useState<"intro" | "verifying" | "done">("intro");

  function startKyc() {
    setKycStage("verifying");
    setTimeout(() => setKycStage("done"), 2200);
  }
  function closeKyc() { setKycOpen(false); setTimeout(() => setKycStage("intro"), 250); }


  const { data: ars = [] } = useARList(merchantId);
  const { data: escrows = [] } = useEscrowsForMerchant(merchantId);
  const { data: allTxs = [] } = useTransactionsForMerchant(merchantId);
  // Only the merchant's own money, not the invoice being settled with the pool.
  const txs = merchantTransactions(allTxs);
  // The seller has no wallet on the platform: they are paid to a bank account or their own wallet.
  const { data: payoutSetup } = usePayoutSetup(merchantId ?? "");

  // Pipeline buckets (using merchant-facing labels)
  const submitted = ars.filter(a => ["Submitted", "Under Review", "Verified", "Buyer Confirmed", "Receivable Assigned"].includes(a.current_stage as ARStage));
  const awaitingBuyer = escrows.filter(e => e.escrow_status === "Shared");
  const incoming = ars.filter(a => ["Approved", "Settlement Setup"].includes(a.current_stage as ARStage));
  const activeMonitoring = ars.filter(a =>
    ["Financing Sent", "Awaiting Repayment"].includes(a.current_stage as ARStage));
  const inboundFin = txs.filter(t => t.tx_type === "Financing Sent to Merchant").slice(0, 5);
  const recentActivity = txs.slice(0, 6);

  const totalReceivables = ars.reduce((s, a) => s + Number(a.financing_amount), 0);
  const financingReceived = txs
    .filter(t => t.tx_type === "Financing Sent to Merchant")
    .reduce((s, t) => s + Number(t.amount), 0);

  function copy(s: string) { navigator.clipboard?.writeText(s); toast.success("Copied"); }

  return (
    <div className="p-4 sm:p-6 lg:p-10 max-w-[1400px] mx-auto">
      <div className="rounded-2xl bg-hero p-5 sm:p-8 lg:p-10 text-white mb-6 sm:mb-8 relative overflow-hidden">
        <div className="relative">
          <PageHeader
            tone="dark"
            eyebrow="Merchant Portal · Live"
            title="Receivables Financing Portal"
            subtitle="Submit invoice-backed receivables and monitor financing settlements."
            actions={
              <>
                <Button asChild className="bg-white text-primary hover:bg-white/90 shadow-glow">
                  <Link to="/merchant/receivables"><Plus className="size-4 mr-1" /> Add Receivable</Link>
                </Button>
                <Button onClick={() => setKycOpen(true)} className="bg-white/15 text-white border border-white/40 hover:bg-white/25">
                  <ShieldCheck className="size-4 mr-1" /> Verify KYC / KYB
                </Button>
                <Button asChild variant="outline" className="bg-transparent text-white border-white/40 hover:bg-white/10 hover:text-white">
                  <Link to="/merchant/wallet"><Wallet className="size-4 mr-1" /> View Payments</Link>
                </Button>
              </>
            }
          />
        </div>
      </div>

      <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mb-6 sm:mb-8">
        <KpiCard label="Total Receivables" value={fmt(totalReceivables)} hint={`${ars.length} submitted`} icon={<Activity className="size-4" />} />
        <KpiCard label="Financing Received" value={fmt(financingReceived)} hint="lifetime, on-chain" icon={<ArrowDownLeft className="size-4" />} />
        <KpiCard label="You Are Paid To" value={payoutSetup?.method === "bank" ? "Bank account" : payoutSetup?.method === "wallet" ? "Crypto wallet" : "Not set up"} hint={payoutLabel(payoutSetup) ?? "Set a payout method"} icon={<Wallet className="size-4" />} />
        <KpiCard label="Active Invoices" value={String(activeMonitoring.length + awaitingBuyer.length + incoming.length)} hint="in lifecycle" icon={<Banknote className="size-4" />} />
      </div>

      <div className={`grid gap-4 sm:gap-6 lg:grid-cols-2 mb-6 sm:mb-8 ${awaitingBuyer.length > 0 ? "xl:grid-cols-4" : "xl:grid-cols-3"}`}>
        {/* Submitted — newly created ARs awaiting financier review */}
        <SectionCard title="Submitted" description="Awaiting financier review & approval.">
          {submitted.length === 0 ? (
            <Empty msg="No receivables submitted yet." />
          ) : (
            <ul className="space-y-2">
              {submitted.map(a => (
                <li key={a.id}>
                  <Link
                    to="/merchant/receivables/$arId"
                    params={{ arId: a.ar_number }}
                    className="block rounded-lg border bg-card p-3 text-sm hover:border-primary/40 hover:shadow-soft transition"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-medium truncate">{a.buyer_name}</div>
                        <div className="text-[11px] text-muted-foreground font-mono">{a.ar_number}</div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-semibold">{fmt(Number(a.financing_amount))}</div>
                        <div className="text-[10px] text-sky-700">{merchantStageLabel(a.current_stage as ARStage)}</div>
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>


        {/* Escrow is not used in the pool flow: this card only shows for an old escrow invoice. */}
        {awaitingBuyer.length > 0 && (
        <SectionCard title="Buyer Funding Pending" description="Share the escrow wallet with your buyer.">
          {awaitingBuyer.length === 0 ? (
            <Empty msg="No escrows are waiting on buyer payment." />
          ) : (
            <ul className="space-y-2">
              {awaitingBuyer.map(e => {
                const ar = e.ar;
                return (
                  <li key={e.id} className="rounded-lg border bg-card p-3 text-sm">
                    <div className="flex items-center justify-between gap-2 mb-1.5">
                      <div className="min-w-0">
                        {ar?.buyer_name ? (
                          <div className="font-medium truncate">{ar.buyer_name}</div>
                        ) : (
                          <div className="font-medium truncate">Buyer</div>
                        )}
                        {ar?.ar_number ? (
                          <Link
                            to="/merchant/receivables/$arId"
                            params={{ arId: ar.ar_number }}
                            className="text-[11px] text-muted-foreground font-mono hover:text-primary block"
                          >
                            {e.escrow_number} · {ar.ar_number}
                          </Link>
                        ) : (
                          <div className="text-[11px] text-muted-foreground font-mono">{e.escrow_number}</div>
                        )}
                      </div>
                      <span className="text-sm font-semibold shrink-0">{fmt(Number(ar?.financing_amount ?? 0))}</span>
                    </div>
                    <button onClick={() => copy(e.wallet_address)}
                      className="w-full text-left inline-flex items-center gap-2 rounded bg-muted/40 px-2 py-1.5 font-mono text-[10px] hover:text-primary">
                      <Copy className="size-3 shrink-0" />
                      <span className="truncate">{e.wallet_address}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </SectionCard>
        )}

        {/* Financing incoming */}
        <SectionCard title="Financing Incoming" description="Buyer paid — capital arriving from financier.">
          {incoming.length === 0 ? (
            <Empty msg="No financing in flight right now." />
          ) : (
            <ul className="space-y-2">
              {incoming.map(a => (
                <li key={a.id}>
                  <Link
                    to="/merchant/receivables/$arId"
                    params={{ arId: a.ar_number }}
                    className="rounded-lg border bg-card p-3 flex items-center justify-between gap-2 text-sm hover:border-primary/40 transition"
                  >
                    <div className="min-w-0">
                      <div className="font-medium truncate">{a.buyer_name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{a.ar_number}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold">{fmt(Number(a.financing_amount))}</div>
                      <div className="text-[10px] text-amber-600">{merchantStageLabel(a.current_stage as ARStage)}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>

        {/* Active monitoring */}
        <SectionCard title="Active Lifecycle" description="Financing received — fulfill shipment then await release.">
          {activeMonitoring.length === 0 ? (
            <Empty msg="Nothing in active monitoring." />
          ) : (
            <ul className="space-y-2">
              {activeMonitoring.map(a => (
                <li key={a.id}>
                  <Link to="/financer/pipeline/$arId" params={{ arId: a.ar_number }}
                    className="rounded-lg border bg-card p-3 flex items-center justify-between gap-2 text-sm hover:border-primary/40 transition">
                    <div className="min-w-0">
                      <div className="font-medium truncate">{a.buyer_name}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{a.ar_number}</div>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-semibold">{fmt(Number(a.financing_amount))}</div>
                      <div className="text-[10px] text-emerald-700">{merchantStageLabel(a.current_stage as ARStage)}</div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </SectionCard>
      </div>

      <SectionCard title="Recent Payments" description="What you have been paid for your invoices."
        action={<Button size="sm" variant="outline" onClick={() => navigate({ to: "/merchant/wallet" })}>All payments <ArrowRight className="size-3.5 ml-1" /></Button>}>
        {recentActivity.length === 0 ? (
          <Empty msg="No transactions yet." />
        ) : (
          <ul className="divide-y">
            {recentActivity.map(t => {
              const inbound = isMoneyIn(t.tx_type);
              return (
                <li key={t.id}>
                  <Link
                    to="/merchant/transactions/$txId"
                    params={{ txId: t.id }}
                    className="py-2.5 flex items-center justify-between gap-3 text-sm hover:bg-muted/40 rounded-md px-2 -mx-2 transition"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={`size-8 rounded-lg grid place-items-center shrink-0 ${inbound ? "bg-success/15 text-success" : "bg-muted text-muted-foreground"}`}>
                        {inbound ? <ArrowDownLeft className="size-4" /> : <Clock className="size-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium truncate">{merchantTxLabel(t.tx_type)}</div>
                        <div className="text-[11px] text-muted-foreground font-mono truncate">{t.tx_number} · {(t as any).ar?.ar_number ?? "—"}</div>
                      </div>
                    </div>
                    <div className={`text-sm font-semibold shrink-0 ${inbound ? "text-success" : "text-foreground"}`}>
                      {inbound ? "+" : ""}{fmt(Number(t.amount))}
                    </div>
                  </Link>
                </li>

              );
            })}
          </ul>
        )}
      </SectionCard>

      <div className="mt-6 sm:mt-8">
        <SectionCard
          title="Buyer Profiles"
          description="Counterparties tied to your receivables — KYB, payment reliability, risk band."
        >
          {(() => {
            const buyersMap = new Map<string, { count: number; total: number }>();
            ars.forEach(a => {
              const prev = buyersMap.get(a.buyer_name) ?? { count: 0, total: 0 };
              buyersMap.set(a.buyer_name, { count: prev.count + 1, total: prev.total + Number(a.financing_amount) });
            });
            const buyers = Array.from(buyersMap.entries());
            if (buyers.length === 0) return <Empty msg="No buyers yet — submit a receivable to add one." />;
            return (
              <ul className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {buyers.map(([name, stats]) => (
                  <li key={name}>
                    <Link
                      to="/merchant/buyers/$buyer"
                      params={{ buyer: name }}
                      className="block rounded-xl border bg-card p-3 hover:border-primary/40 hover:shadow-soft transition"
                    >
                      <div className="flex items-center gap-2.5">
                        <div className="size-9 rounded-lg bg-brand-gradient grid place-items-center text-white shrink-0">
                          <Users className="size-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-medium truncate text-sm">{name}</div>
                          <div className="text-[11px] text-muted-foreground">{stats.count} receivable{stats.count > 1 ? "s" : ""} · {fmt(stats.total)}</div>
                        </div>
                        <ArrowRight className="size-3.5 text-muted-foreground ml-auto shrink-0" />
                      </div>
                    </Link>
                  </li>
                ))}
              </ul>
            );
          })()}
        </SectionCard>
      </div>


      <Dialog open={kycOpen} onOpenChange={(v) => (v ? setKycOpen(true) : closeKyc())}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              Merchant KYC / KYB Verification
              <span className="text-[10px] font-semibold uppercase tracking-wider rounded-full bg-primary/10 text-primary px-2 py-0.5">
                Powered by Sumsub
              </span>
            </DialogTitle>
          </DialogHeader>
          {kycStage === "intro" && (
            <div className="space-y-4 py-2">
              <p className="text-sm text-muted-foreground">
                A regulated identity-verification flow delivered via <span className="font-semibold text-foreground">Sumsub</span> — used by 4,000+ financial institutions worldwide. Verify your business registry, beneficial owners, and AML status to enable receivable financing.
              </p>

              <div className="rounded-lg border bg-muted/30 p-3 space-y-2">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">What Sumsub will run</div>
                <ul className="text-xs space-y-1.5">
                  <li className="flex items-start gap-2"><BadgeCheck className="size-3.5 text-success mt-0.5 shrink-0" /> <span><span className="font-medium text-foreground">KYB · Corporate verification</span> — registry lookup (UEN / Companies House / OpenCorporates), incorporation docs, good-standing certificate.</span></li>
                  <li className="flex items-start gap-2"><BadgeCheck className="size-3.5 text-success mt-0.5 shrink-0" /> <span><span className="font-medium text-foreground">UBO &amp; directors KYC</span> — government ID + liveness/biometric check for every 25%+ beneficial owner.</span></li>
                  <li className="flex items-start gap-2"><BadgeCheck className="size-3.5 text-success mt-0.5 shrink-0" /> <span><span className="font-medium text-foreground">AML screening</span> — sanctions (OFAC, EU, UN, UK HMT), PEP and adverse-media checks with daily re-screening.</span></li>
                  <li className="flex items-start gap-2"><BadgeCheck className="size-3.5 text-success mt-0.5 shrink-0" /> <span><span className="font-medium text-foreground">Source-of-funds &amp; wallet attestation</span> — bank statement parsing + on-chain wallet ownership proof.</span></li>
                  <li className="flex items-start gap-2"><BadgeCheck className="size-3.5 text-success mt-0.5 shrink-0" /> <span><span className="font-medium text-foreground">Ongoing monitoring</span> — perpetual KYB refresh, sanctions delta alerts, transaction-monitoring webhooks.</span></li>
                </ul>
              </div>

              <div className="grid grid-cols-3 gap-2 text-[11px]">
                <div className="rounded-md border p-2 bg-card">
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Avg. completion</div>
                  <div className="font-semibold">~6 min</div>
                </div>
                <div className="rounded-md border p-2 bg-card">
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Pass rate</div>
                  <div className="font-semibold">94%</div>
                </div>
                <div className="rounded-md border p-2 bg-card">
                  <div className="text-[9px] uppercase tracking-wider text-muted-foreground">Compliance</div>
                  <div className="font-semibold">SOC 2 · ISO 27001</div>
                </div>
              </div>

              <p className="text-[11px] text-muted-foreground">
                You'll be redirected to Sumsub's secure widget. Documents are encrypted in transit and at rest; we never store raw ID images on our servers.
              </p>
            </div>
          )}
          {kycStage === "verifying" && (
            <div className="py-6 flex flex-col items-center gap-3 text-sm">
              <Loader2 className="size-8 text-primary animate-spin" />
              <span>Connecting to Sumsub · Running KYB · UBO · AML screening…</span>
              <div className="text-[11px] text-muted-foreground">applicantId: <span className="font-mono">sub_demo_a1b2c3d4</span></div>
            </div>
          )}
          {kycStage === "done" && (
            <div className="py-6 flex flex-col items-center gap-2 text-center">
              <CheckCircle2 className="size-12 text-success" />
              <div className="font-semibold">Verification cleared by Sumsub</div>
              <div className="text-xs text-muted-foreground">KYB · UBO · AML all GREEN. Ongoing monitoring active.</div>
              <div className="text-[11px] text-muted-foreground mt-1">reviewAnswer: <span className="font-mono text-success">GREEN</span> · level: <span className="font-mono">basic-kyb-aml</span></div>
            </div>
          )}
          <DialogFooter>
            {kycStage === "intro" && (
              <Button onClick={startKyc} className="bg-brand-gradient text-white"><ShieldCheck className="size-4 mr-1.5" /> Start Sumsub Verification</Button>
            )}
            {kycStage === "done" && <Button onClick={closeKyc}>Close</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Empty({ msg }: { msg: string }) {
  return <div className="text-xs text-muted-foreground italic py-3">{msg}</div>;
}
