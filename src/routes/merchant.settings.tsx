import { createFileRoute } from "@tanstack/react-router";
import { PageHeader } from "@/components/portal-shell";

export const Route = createFileRoute("/merchant/settings")({
  component: () => (
    <div className="p-6 lg:p-10 max-w-[1400px] mx-auto">
      <PageHeader title="Settings" subtitle="Organization profile, banking, and notification preferences." />
      <div className="rounded-2xl border bg-card shadow-soft p-8 text-sm text-muted-foreground">
        Settings configuration is coming soon.
      </div>
    </div>
  ),
});
