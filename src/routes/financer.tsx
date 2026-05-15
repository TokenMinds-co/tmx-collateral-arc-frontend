import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  LayoutDashboard, Users, Building2, ShieldCheck, Gavel, LineChart,
  AlertTriangle, Lock, Coins, FileCheck, Settings,
} from "lucide-react";

const items: NavItem[] = [
  { to: "/financer/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/financer/merchants", label: "Merchant Pipeline", icon: <Users className="size-4" /> },
  { to: "/financer/buyers", label: "Buyer Profiles", icon: <Building2 className="size-4" /> },
  { to: "/financer/ar-verification", label: "AR Verification", icon: <ShieldCheck className="size-4" /> },
  { to: "/financer/decisions", label: "Financing Decisions", icon: <Gavel className="size-4" /> },
  { to: "/financer/portfolio", label: "Portfolio Monitoring", icon: <LineChart className="size-4" /> },
  { to: "/financer/risk", label: "Risk Alerts", icon: <AlertTriangle className="size-4" /> },
  { to: "/financer/escrow", label: "Escrow Management", icon: <Lock className="size-4" /> },
  { to: "/financer/settlement", label: "Stablecoin Settlement", icon: <Coins className="size-4" /> },
  { to: "/financer/compliance", label: "Compliance", icon: <FileCheck className="size-4" /> },
  { to: "/financer/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

export const Route = createFileRoute("/financer")({
  beforeLoad: () => {
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "financer") throw redirect({ to: "/merchant/dashboard" });
  },
  component: () => (
    <PortalShell items={items} portalLabel="Financer Portal">
      <Outlet />
    </PortalShell>
  ),
});
