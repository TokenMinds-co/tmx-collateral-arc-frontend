import { createFileRoute, Outlet, redirect, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { getSession, homePathFor } from "@/lib/auth";
import { PortalShell, type NavItem } from "@/components/portal-shell";
import {
  LayoutDashboard,
  FilePlus,
  Landmark,
  Layers,
  Wallet,
  FolderArchive,
  Settings,
} from "lucide-react";

const items: NavItem[] = [
  { to: "/merchant/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/merchant/receivables", label: "Add Receivable", icon: <FilePlus className="size-4" /> },
  { to: "/merchant/wallet", label: "Payments", icon: <Wallet className="size-4" /> },
  { to: "/merchant/payouts", label: "Bank & Payouts", icon: <Landmark className="size-4" /> },
  {
    to: "/merchant/positions",
    label: "Positions",
    icon: <Layers className="size-4" />,
    activePaths: ["/merchant/contracts"],
  },
  // "Settlements" (/merchant/escrow) is hidden: the escrow settlement mode is not
  // used in the pool flow, so the page is always empty. The page still exists.
  { to: "/merchant/documents", label: "Documents", icon: <FolderArchive className="size-4" /> },
  { to: "/merchant/settings", label: "Settings", icon: <Settings className="size-4" /> },
];

export const Route = createFileRoute("/merchant")({
  beforeLoad: () => {
    // localStorage is not available during SSR — skip redirect on server
    if (typeof window === "undefined") return;
    const s = getSession();
    if (!s) throw redirect({ to: "/auth" });
    if (s.role !== "merchant") throw redirect({ to: homePathFor(s.role) });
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
    if (s.role !== "merchant") navigate({ to: homePathFor(s.role), replace: true });
  }, [navigate]);

  return (
    <PortalShell items={items} portalLabel="Merchant Portal">
      <Outlet />
    </PortalShell>
  );
}
