import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { PortalShell } from "@/components/portal-shell";
import { getSession } from "@/lib/auth";
import { financerNavItems } from "@/lib/financer-nav";

export const Route = createFileRoute("/ar-verification")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "financer") throw redirect({ to: "/merchant/dashboard" });
  },
  component: ArVerificationLayout,
});

function ArVerificationLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const s = getSession();
    if (!s) {
      navigate({ to: "/auth", replace: true });
      return;
    }
    if (s.role !== "financer") navigate({ to: "/merchant/dashboard", replace: true });
  }, [navigate]);

  return (
    <PortalShell items={financerNavItems} portalLabel="Financer Portal">
      <Outlet />
    </PortalShell>
  );
}
