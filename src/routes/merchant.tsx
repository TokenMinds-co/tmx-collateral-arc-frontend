import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSession } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  LayoutDashboard,
  FilePlus,
  Layers,
  Lock,
  Wallet,
  FolderArchive,
  Settings,
} from "lucide-react";

const items: NavItem[] = [
  { to: "/merchant/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/merchant/receivables", label: "Add Receivable", icon: <FilePlus className="size-4" /> },
  { to: "/merchant/wallet", label: "Wallet and Transactions", icon: <Wallet className="size-4" /> },
  {
    to: "/merchant/positions",
    label: "Positions",
    icon: <Layers className="size-4" />,
    activePaths: ["/merchant/contracts"],
  },
  { to: "/merchant/escrow", label: "Settlements", icon: <Lock className="size-4" /> },
  { to: "/merchant/documents", label: "Documents", icon: <FolderArchive className="size-4" /> },
  { to: "/merchant/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

export const Route = createFileRoute("/merchant")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "merchant") throw redirect({ to: "/financer/dashboard" });
  },
  component: MerchantLayout,
});

function MerchantLayout() {
  const navigate = useNavigate();

  useEffect(() => {
    const s = getSession();
    if (!s) {
      navigate({ to: "/auth", replace: true });
      return;
    }
    if (s.role !== "merchant") navigate({ to: "/financer/dashboard", replace: true });
  }, [navigate]);

  return (
    <PortalShell items={items} portalLabel="Merchant Portal">
      <Outlet />
    </PortalShell>
  );
}
