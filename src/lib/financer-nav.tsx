import type { NavItem } from "@/components/portal-shell";
import {
  FileCheck,
  LayoutDashboard,
  LineChart,
  Wallet,
  KanbanSquare,
  ArrowLeftRight,
  Landmark,
  Settings,
} from "lucide-react";

export const financerNavItems: NavItem[] = [
  { to: "/financer/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  {
    to: "/financer/pipeline",
    label: "AR Pipeline",
    icon: <KanbanSquare className="size-4" />,
    activePaths: ["/financer/ar-verification", "/financer/financing", "/financer/decisions", "/ar-verification", "/financer/buyers"],
  },
  { to: "/financer/pools", label: "Investor Pools", icon: <Landmark className="size-4" /> },
  { to: "/financer/wallet", label: "Wallet", icon: <Wallet className="size-4" />, activePaths: ["/financer/settlement"] },
  { to: "/financer/portfolio", label: "Portfolio", icon: <LineChart className="size-4" />, activePaths: ["/financer/risk", "/financer/merchants"] },
  // "Settlements" (/financer/escrow) is hidden: the escrow settlement mode is not
  // used in the pool flow, so the page is always empty. The page still exists.
  { to: "/financer/transactions", label: "Transactions", icon: <ArrowLeftRight className="size-4" /> },
  { to: "/financer/compliance", label: "Compliance", icon: <FileCheck className="size-4" /> },
  { to: "/financer/settings", label: "Settings", icon: <Settings className="size-4" /> },
];
