import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  LayoutDashboard, FileText, ScrollText, Wallet, RefreshCw, Settings,
} from "lucide-react";

const items: NavItem[] = [
  { to: "/merchant/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/merchant/receivables", label: "Receivables", icon: <FileText className="size-4" /> },
  { to: "/merchant/contracts", label: "Contracts", icon: <ScrollText className="size-4" /> },
  { to: "/merchant/wallet", label: "Wallet", icon: <Wallet className="size-4" /> },
  { to: "/merchant/repayments", label: "Repayments", icon: <RefreshCw className="size-4" /> },
  { to: "/merchant/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

export const Route = createFileRoute("/merchant")({
  beforeLoad: () => {
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "merchant") throw redirect({ to: "/financer/dashboard" });
  },
  component: () => (
    <PortalShell items={items} portalLabel="Merchant Portal">
      <Outlet />
    </PortalShell>
  ),
});
