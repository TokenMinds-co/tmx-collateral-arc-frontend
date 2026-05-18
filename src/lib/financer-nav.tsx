import type { NavItem } from "@/components/portal-shell";
import {
  AlertTriangle,
  Building2,
  Coins,
  FileCheck,
  Gavel,
  LayoutDashboard,
  LineChart,
  Lock,
  ShieldCheck,
  Users,
} from "lucide-react";

export const financerNavItems: NavItem[] = [
  { to: "/financer/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/financer/merchants", label: "Merchant Pipeline", icon: <Users className="size-4" /> },
  { to: "/financer/buyers", label: "Buyer Profiles", icon: <Building2 className="size-4" /> },
  { to: "/financer/ar-verification", label: "AR Verification", icon: <ShieldCheck className="size-4" />, activePaths: ["/ar-verification"] },
  { to: "/financer/decisions", label: "Financing Decisions", icon: <Gavel className="size-4" /> },
  { to: "/financer/portfolio", label: "Portfolio Monitoring", icon: <LineChart className="size-4" /> },
  { to: "/financer/risk", label: "Risk Alerts", icon: <AlertTriangle className="size-4" /> },
  { to: "/financer/escrow", label: "Escrow Management", icon: <Lock className="size-4" /> },
  { to: "/financer/settlement", label: "Stablecoin Settlement", icon: <Coins className="size-4" /> },
  { to: "/financer/compliance", label: "Compliance", icon: <FileCheck className="size-4" /> },
];
