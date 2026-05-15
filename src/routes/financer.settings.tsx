import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/portal-shell";

export const Route = createFileRoute("/financer/settings")({
  component: () => (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Settings" subtitle="Institution profile, team, and approval workflows." />
      <div className="rounded-2xl border bg-card shadow-soft p-8 text-sm text-muted-foreground">
        Workspace settings are coming soon.
      </div>
    </div>
  ),
});
