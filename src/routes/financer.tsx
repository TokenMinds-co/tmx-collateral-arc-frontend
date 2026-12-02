import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSession, homePathFor } from "@/lib/auth";
import { PortalShell } from "@/components/portal-shell";
import { financerNavItems } from "@/lib/financer-nav";

export const Route = createFileRoute("/financer")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "financer") throw redirect({ to: homePathFor(s.role) });
  },
  component: FinancerLayout,
});

function FinancerLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const s = getSession();
    if (!s) {
      navigate({ to: "/auth", replace: true });
      return;
    }
    if (s.role !== "financer") navigate({ to: homePathFor(s.role), replace: true });
  }, [navigate]);

  return (
    <PortalShell items={financerNavItems} portalLabel="Financer Portal">
      <Outlet />
    </PortalShell>
  );
}
