import type { NavItem } from "@/components/portal-shell";
import {
  FileCheck,
  LayoutDashboard,
  LineChart,
  Lock,
  Wallet,
  KanbanSquare,
  ArrowLeftRight,
} from "lucide-react";

export const financerNavItems: NavItem[] = [
  { to: "/financer/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  {
    to: "/financer/pipeline",
    label: "AR Pipeline",
    icon: <KanbanSquare className="size-4" />,
    activePaths: ["/financer/ar-verification", "/financer/financing", "/financer/decisions", "/ar-verification"],
  },
  { to: "/financer/wallet", label: "Wallet", icon: <Wallet className="size-4" />, activePaths: ["/financer/settlement"] },
  { to: "/financer/portfolio", label: "Portfolio", icon: <LineChart className="size-4" />, activePaths: ["/financer/risk", "/financer/merchants", "/financer/buyers"] },
  { to: "/financer/escrow", label: "Escrow Management", icon: <Lock className="size-4" /> },
  { to: "/financer/transactions", label: "Transactions", icon: <ArrowLeftRight className="size-4" /> },
  { to: "/financer/compliance", label: "Compliance", icon: <FileCheck className="size-4" /> },
];
