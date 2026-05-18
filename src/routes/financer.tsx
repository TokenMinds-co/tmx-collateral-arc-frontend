import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";
import { financerNavItems } from "@/lib/financer-nav";

export const Route = createFileRoute("/financer")({
  beforeLoad: () => {
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "financer") throw redirect({ to: "/merchant/dashboard" });
  },
  component: () => (
    <PortalShell items={financerNavItems} portalLabel="Financer Portal">
      <Outlet />
    </PortalShell>
  ),
});
