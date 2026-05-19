import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  LayoutDashboard, FilePlus, Layers, Lock, Wallet, RefreshCw, FolderArchive, Settings,
} from "lucide-react";

const items: NavItem[] = [
  { to: "/merchant/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/merchant/receivables", label: "Add Receivable", icon: <FilePlus className="size-4" /> },
  { to: "/merchant/positions", label: "Positions", icon: <Layers className="size-4" />, activePaths: ["/merchant/contracts"] },
  { to: "/merchant/escrow", label: "Escrow Accounts", icon: <Lock className="size-4" /> },
  { to: "/merchant/wallet", label: "Wallet", icon: <Wallet className="size-4" /> },
  { to: "/merchant/repayments", label: "Early Repayment", icon: <RefreshCw className="size-4" /> },
  { to: "/merchant/documents", label: "Documents", icon: <FolderArchive className="size-4" /> },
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
