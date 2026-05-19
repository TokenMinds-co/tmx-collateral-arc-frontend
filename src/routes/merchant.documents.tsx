import { createFileRoute } from "@tanstack/react-router";
import { PageHeader, SectionCard, StatusBadge } from "@/components/portal-shell";
import { Button } from "@/components/ui/button";
import { merchantContracts } from "@/lib/mock-data";
import { FileText, Download, ScrollText, FileSignature } from "lucide-react";

export const Route = createFileRoute("/merchant/documents")({
  component: Documents,
});

const shipmentDocs = [
  { id: "BOL-44102", name: "Bill of Lading", invoice: "INV-10021", uploaded: "May 28, 2026", status: "Verified" },
  { id: "AWB-22117", name: "Airway Bill", invoice: "INV-10024", uploaded: "Jun 02, 2026", status: "Verified" },
  { id: "PKL-90213", name: "Packing List", invoice: "INV-10025", uploaded: "Jun 04, 2026", status: "Pending" },
  { id: "INS-30055", name: "Insurance Certificate", invoice: "INV-10025", uploaded: "Jun 04, 2026", status: "Verified" },
];

function Documents() {
  return (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader eyebrow="Records" title="Documents" subtitle="Signed agreements, shipment documents and compliance attachments." />

      <div className="grid gap-6 lg:grid-cols-2">
        <SectionCard title="Signed Agreements" description="Pledge & financing contracts you have e-signed.">
          <ul className="divide-y divide-border">
            {merchantContracts.map(c => (
              <li key={c.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="size-9 rounded-lg bg-primary/10 text-primary grid place-items-center"><FileSignature className="size-4" /></div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{c.type}</div>
                  <div className="text-xs text-muted-foreground">{c.id} · invoice {c.invoice} · signed {c.signed}</div>
                </div>
                <StatusBadge status={c.status} />
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0"><Download className="size-4" /></Button>
              </li>
            ))}
          </ul>
        </SectionCard>

        <SectionCard title="Shipment Documents" description="Bill of Lading, AWB, packing lists, insurance.">
          <ul className="divide-y divide-border">
            {shipmentDocs.map(d => (
              <li key={d.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="size-9 rounded-lg bg-card-muted/60 grid place-items-center"><FileText className="size-4" /></div>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium">{d.name}</div>
                  <div className="text-xs text-muted-foreground">{d.id} · invoice {d.invoice} · {d.uploaded}</div>
                </div>
                <StatusBadge status={d.status} />
                <Button size="sm" variant="ghost" className="h-8 w-8 p-0"><Download className="size-4" /></Button>
              </li>
            ))}
          </ul>
          <Button variant="outline" size="sm" className="w-full mt-4"><ScrollText className="size-4 mr-1.5" /> Upload Document</Button>
        </SectionCard>
      </div>
    </div>
  );
}
