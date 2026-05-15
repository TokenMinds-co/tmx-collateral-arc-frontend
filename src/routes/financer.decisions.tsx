import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { PageHeader, StatusBadge } from "@/components/portal-shell";
import { DataTable } from "@/components/data-table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { financingDecisions } from "@/lib/mock-data";
import { useDetailSheet } from "@/components/detail-sheet";
import { Lock } from "lucide-react";

export const Route = createFileRoute("/financer/decisions")({
  component: Decisions,
});

function Decisions() {
  const { open: openSheet } = useDetailSheet();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<string>("");
  const [mode, setMode] = useState<"approve" | "partial" | "reject">("approve");

  const startAction = (ar: string, m: typeof mode) => { setTarget(ar); setMode(m); setOpen(true); };

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Underwriting" title="Financing Decisions" subtitle="Approve, reject, or partially approve verified ARs. Locked rows cannot be edited." />

      <div className="rounded-2xl border bg-card shadow-soft p-2">
        <DataTable
          data={financingDecisions}
          searchKeys={["ar"]}
          onRowClick={(r) => openSheet({ kind: "decision", data: r })}
          rowClassName={(r) => r.status === "Pending" ? "bg-warning/5 hover:bg-warning/10" : "opacity-95"}
          filters={[{
            key: "status", label: "Status",
            options: ["Approved","Pending","Partial","Rejected"].map(v => ({ label: v, value: v })),
          }]}
          columns={[
            { key: "ar", header: "AR" },
            { key: "requested", header: "Requested", render: r => `$${r.requested.toLocaleString()}`, sortValue: r => r.requested },
            { key: "approved", header: "Approved", render: r => r.approved ? `$${r.approved.toLocaleString()}` : "—", sortValue: r => r.approved },
            { key: "rate", header: "Rate" },
            { key: "tenor", header: "Tenor" },
            { key: "status", header: "Status", render: r => <StatusBadge status={r.status} /> },
            { key: "act", header: "", render: r => (
              <div className="flex gap-1 justify-end" onClick={(e) => e.stopPropagation()}>
                {r.status === "Pending" ? (
                  <>
                    <Button size="sm" className="bg-success text-success-foreground hover:bg-success/90" onClick={() => startAction(r.ar, "approve")}>Approve</Button>
                    <Button size="sm" variant="outline" onClick={() => startAction(r.ar, "partial")}>Partial</Button>
                    <Button size="sm" variant="outline" className="text-destructive border-destructive/40 hover:bg-destructive/10" onClick={() => startAction(r.ar, "reject")}>Reject</Button>
                  </>
                ) : (
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground px-2 py-1 rounded-md bg-muted/50">
                    <Lock className="size-3" /> Locked
                  </span>
                )}
              </div>
            )},
          ]}
        />
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {mode === "approve" && `Approve Financing — ${target}`}
              {mode === "partial" && `Partial Approval — ${target}`}
              {mode === "reject" && `Reject Financing — ${target}`}
            </DialogTitle>
          </DialogHeader>
          {mode === "reject" ? (
            <div className="grid gap-3 py-2">
              <div className="space-y-1.5"><Label>Rejection Reason</Label><Input defaultValue="Insufficient buyer credit history" /></div>
              <p className="text-xs text-muted-foreground">Once rejected, this decision is locked and cannot be re-opened.</p>
            </div>
          ) : (
            <div className="grid gap-3 py-2">
              <div className="space-y-1.5"><Label>Financing Amount</Label><Input defaultValue={mode === "partial" ? "$56,000" : "$70,000"} /></div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5"><Label>Rate</Label><Input defaultValue="8.5%" /></div>
                <div className="space-y-1.5"><Label>Tenor</Label><Input defaultValue="60 days" /></div>
              </div>
              <div className="space-y-1.5"><Label>Haircut</Label><Input defaultValue="5%" /></div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button
              className={mode === "reject" ? "bg-destructive text-destructive-foreground" : "bg-brand-gradient text-primary-foreground"}
              onClick={() => setOpen(false)}
            >
              {mode === "reject" ? "Confirm Rejection" : "Confirm"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
