import type { NavItem } from "@/components/portal-shell";
import {
  FileCheck,
  LayoutDashboard,
  LineChart,
  Lock,
  ShieldCheck,
  Wallet,
  Banknote,
} from "lucide-react";

export const financerNavItems: NavItem[] = [
  { to: "/financer/dashboard", label: "Dashboard", icon: <LayoutDashboard className="size-4" /> },
  { to: "/financer/ar-verification", label: "AR Verification", icon: <ShieldCheck className="size-4" />, activePaths: ["/ar-verification"] },
  { to: "/financer/wallet", label: "Wallet", icon: <Wallet className="size-4" />, activePaths: ["/financer/settlement"] },
  { to: "/financer/financing", label: "Financing", icon: <Banknote className="size-4" />, activePaths: ["/financer/decisions"] },
  { to: "/financer/portfolio", label: "Financing Portfolio", icon: <LineChart className="size-4" />, indent: true, activePaths: ["/financer/risk", "/financer/merchants", "/financer/buyers"] },
  { to: "/financer/escrow", label: "Escrow Management", icon: <Lock className="size-4" /> },
  { to: "/financer/compliance", label: "Compliance", icon: <FileCheck className="size-4" /> },
];
