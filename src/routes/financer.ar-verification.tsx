import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge, KpiCard, SectionCard } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { arVerifications } from "@/lib/mock-data";
import { ShieldCheck, Eye, Check, X, FileQuestion } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/financer/ar-verification")({
  component: ARVerification,
});

type Row = typeof arVerifications[number] & { buyer?: string; amount?: number };

const buyers: Record<string, { buyer: string; amount: number }> = {
  "AR-9921": { buyer: "Global Imports Ltd", amount: 75000 },
  "AR-9922": { buyer: "Apex Distribution", amount: 128000 },
  "AR-9923": { buyer: "Nova Retail LLC", amount: 56000 },
  "AR-9924": { buyer: "Vertex Wholesale", amount: 89000 },
  "AR-9925": { buyer: "Helix Trading Co", amount: 210000 },
  "AR-9926": { buyer: "Orion Supply Group", amount: 64000 },
  "AR-9927": { buyer: "Global Imports Ltd", amount: 42000 },
  "AR-9928": { buyer: "Apex Distribution", amount: 128000 },
};

const rows: Row[] = arVerifications.map(r => ({ ...r, ...buyers[r.id] }));

function ARVerification() {
  const navigate = useNavigate();
  const [modal, setModal] = useState<{ kind: "approve" | "reject" | "evidence"; row: Row } | null>(null);
  const [note, setNote] = useState("");

  const totals = {
    verified: rows.filter(a => a.status === "Verified").length,
    pending: rows.filter(a => a.status === "Pending").length,
    flagged: rows.filter(a => a.status === "Flagged").length,
    avg: Math.round(rows.reduce((s, a) => s + a.score, 0) / rows.length),
  };

  function act(kind: "approve" | "reject" | "evidence") {
    if (!modal) return;
    const labels = { approve: "approved", reject: "rejected", evidence: "evidence requested for" };
    toast.success(`${modal.row.id} ${labels[kind]}`);
    setModal(null);
    setNote("");
  }

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader
        eyebrow="Underwriting"
        title="AR Verification"
        subtitle="Approval queue for receivables submitted as collateral. Approve to release into the Financing queue."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mb-8">
        <KpiCard label="Verified" value={String(totals.verified)} hint="ready to fund" icon={<ShieldCheck className="size-4" />} />
        <KpiCard label="Pending" value={String(totals.pending)} hint="in review" />
        <KpiCard label="Flagged" value={String(totals.flagged)} hint="manual escalation" />
        <KpiCard label="Avg Score" value={`${totals.avg}/100`} hint="across pipeline" />
      </div>

      <SectionCard title="Receivables Under Review" description="Click a row to open the full underwriting page.">
        <DataTable
          data={rows}
          searchKeys={["id", "merchant", "buyer"]}
          onRowClick={(r) => navigate({ to: "/ar-verification/$arId", params: { arId: r.id } })}
          rowClassName={(r) => r.status === "Flagged" ? "bg-destructive/5" : r.status === "Pending" ? "bg-warning/5" : ""}
          filters={[{ key: "status", label: "Status", options: ["Verified","Pending","Flagged"].map(v => ({ label: v, value: v })) }]}
          columns={[
            { key: "id", header: "AR ID" },
            { key: "merchant", header: "Merchant" },
            { key: "buyer", header: "Buyer", render: r => r.buyer ?? "—" },
            { key: "amount", header: "Amount", render: r => r.amount ? `$${r.amount.toLocaleString()}` : "—", sortValue: r => r.amount ?? 0 },
            { key: "score", header: "Verification Score", render: r => (
              <div className="flex items-center gap-2">
                <div className="h-2 w-24 rounded-full bg-muted overflow-hidden">
                  <div className={`h-full ${r.score >= 85 ? "bg-success" : r.score >= 70 ? "bg-warning" : "bg-destructive"}`} style={{ width: `${r.score}%` }} />
                </div>
                <span className="text-xs text-muted-foreground font-mono">{r.score}/100</span>
              </div>
            ), sortValue: r => r.score },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            { key: "act", header: "Actions", render: r => (
              <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                <Button size="sm" variant="ghost" onClick={() => navigate({ to: "/ar-verification/$arId", params: { arId: r.id } })}><Eye className="size-3.5 mr-1" /> Review</Button>
                <Button size="sm" className="bg-success/15 text-success hover:bg-success/25" onClick={() => setModal({ kind: "approve", row: r })}><Check className="size-3.5 mr-1" /> Approve</Button>
                <Button size="sm" variant="outline" onClick={() => setModal({ kind: "evidence", row: r })}><FileQuestion className="size-3.5 mr-1" /> Evidence</Button>
                <Button size="sm" variant="ghost" className="text-destructive hover:bg-destructive/10" onClick={() => setModal({ kind: "reject", row: r })}><X className="size-3.5 mr-1" /> Reject</Button>
              </div>
            )},
          ]}
        />
      </SectionCard>

      <Dialog open={!!modal} onOpenChange={(o) => { if (!o) { setModal(null); setNote(""); } }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {modal?.kind === "approve" && `Approve ${modal.row.id}`}
              {modal?.kind === "reject" && `Reject ${modal.row.id}`}
              {modal?.kind === "evidence" && `Request Evidence — ${modal?.row.id}`}
            </DialogTitle>
            <DialogDescription>
              {modal?.kind === "approve" && `Approve this collateral and release it into the Financing queue for ${modal.row.merchant}.`}
              {modal?.kind === "reject" && `Reject this receivable. Merchant will be notified with your reason.`}
              {modal?.kind === "evidence" && `Request additional documents from the merchant before underwriting can proceed.`}
            </DialogDescription>
          </DialogHeader>
          {modal && (
            <div className="space-y-3 text-sm">
              <div className="rounded-lg bg-muted/40 p-3 grid grid-cols-2 gap-2 text-xs">
                <div><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Buyer</div><div className="font-medium">{modal.row.buyer}</div></div>
                <div><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Amount</div><div className="font-medium">${modal.row.amount?.toLocaleString()}</div></div>
                <div><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Score</div><div className="font-medium">{modal.row.score}/100</div></div>
                <div><div className="text-muted-foreground uppercase tracking-wider text-[10px]">Status</div><div className="font-medium">{modal.row.status}</div></div>
              </div>
              {modal.kind !== "approve" && (
                <Textarea placeholder={modal.kind === "reject" ? "Reason for rejection…" : "Documents required (BoL, packing list, invoice copy, …)"} value={note} onChange={(e) => setNote(e.target.value)} rows={4} />
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => { setModal(null); setNote(""); }}>Cancel</Button>
            {modal?.kind === "approve" && <Button className="bg-success text-white hover:bg-success/90" onClick={() => act("approve")}>Approve Collateral</Button>}
            {modal?.kind === "reject" && <Button variant="destructive" onClick={() => act("reject")}>Reject</Button>}
            {modal?.kind === "evidence" && <Button className="bg-brand-gradient text-primary-foreground" onClick={() => act("evidence")}>Send Request</Button>}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
