import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSession, homePathFor } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import { ArrowLeftRight, Building2, Landmark, LayoutDashboard, LineChart } from "lucide-react";

const items: NavItem[] = [
  { to: "/investor/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/investor/funding", label: "Bank & Funding", icon: <Building2 className="size-4" /> },
  { to: "/investor/pools", label: "Pools", icon: <Landmark className="size-4" /> },
  { to: "/investor/portfolio", label: "Portfolio", icon: <LineChart className="size-4" /> },
  {
    to: "/investor/transactions",
    label: "Transactions",
    icon: <ArrowLeftRight className="size-4" />,
  },
];

export const Route = createFileRoute("/investor")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "investor") throw redirect({ to: homePathFor(s.role) });
  },
  component: InvestorLayout,
});

function InvestorLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const s = getSession();
    if (!s) {
      navigate({ to: "/auth", replace: true });
      return;
    }
    if (s.role !== "investor") navigate({ to: homePathFor(s.role), replace: true });
  }, [navigate]);

  return (
    <PortalShell items={items} portalLabel="Investor Portal">
      <Outlet />
    </PortalShell>
  );
}
