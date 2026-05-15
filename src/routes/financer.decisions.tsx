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

export const Route = createFileRoute("/financer/decisions")({
  component: Decisions,
});

function Decisions() {
  const { open: openSheet } = useDetailSheet();
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState<string>("");

  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Financing Decisions" subtitle="Approve, reject, or partially approve verified ARs." />

      <DataTable
        data={financingDecisions}
        searchKeys={["ar"]}
        onRowClick={(r) => openSheet({ kind: "decision", data: r })}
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
            <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" className="bg-success text-success-foreground hover:bg-success/90" onClick={() => { setTarget(r.ar); setOpen(true); }}>Approve</Button>
              <Button size="sm" variant="outline" onClick={() => openSheet({ kind: "decision", data: r })}>Partial</Button>
              <Button size="sm" variant="outline" className="text-destructive" onClick={() => openSheet({ kind: "decision", data: { ...r, status: "Rejected" } })}>Reject</Button>
            </div>
          )},
        ]}
      />

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Approve Financing — {target}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-3 py-2">
            <div className="space-y-1.5"><Label>Financing Amount</Label><Input defaultValue="$70,000" /></div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5"><Label>Rate</Label><Input defaultValue="8.5%" /></div>
              <div className="space-y-1.5"><Label>Tenor</Label><Input defaultValue="60 days" /></div>
            </div>
            <div className="space-y-1.5"><Label>Haircut</Label><Input defaultValue="5%" /></div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="bg-brand-gradient text-primary-foreground" onClick={() => setOpen(false)}>Confirm Approval</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
