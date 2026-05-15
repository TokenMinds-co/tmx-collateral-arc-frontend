import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { clearSession, getSession } from "@/lib/auth";
import { LogOut, Sparkles } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
}

interface PortalShellProps {
  items: NavItem[];
  portalLabel: string;
  children: ReactNode;
}

export function PortalShell({ items, portalLabel, children }: PortalShellProps) {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const session = getSession();

  const onLogout = () => {
    clearSession();
    navigate({ to: "/auth" });
  };

  return (
    <div className="min-h-screen flex bg-background">
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground">
        <div className="px-5 py-5 border-b border-sidebar-border">
          <div className="flex items-center gap-2">
            <div className="size-8 rounded-md bg-brand-gradient grid place-items-center">
              <Sparkles className="size-4 text-white" />
            </div>
            <div>
              <div className="text-sm font-semibold leading-tight">TMX Collateral</div>
              <div className="text-[11px] text-sidebar-foreground/60">{portalLabel}</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
          {items.map((item) => {
            const active = pathname === item.to || pathname.startsWith(item.to + "/");
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-3 rounded-md px-3 py-2 text-sm transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                    : "text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
                )}
              >
                <span className="shrink-0">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-sidebar-border">
          <div className="px-3 py-2 text-[11px] text-sidebar-foreground/60 truncate">
            {session?.email}
          </div>
          <button
            onClick={onLogout}
            className="w-full flex items-center gap-3 rounded-md px-3 py-2 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="size-4" /> Logout
          </button>
        </div>
      </aside>
      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-muted-foreground">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const tone =
    s.includes("fund") || s.includes("approv") || s.includes("verif") || s.includes("confirm") || s.includes("complet") || s.includes("releas") || s.includes("active") || s.includes("good") || s.includes("excellent") || s.includes("repaid") || s.includes("signed") || s.includes("low")
      ? "bg-success/10 text-success ring-success/20"
      : s.includes("pend") || s.includes("review") || s.includes("submit") || s.includes("process") || s.includes("upcom") || s.includes("verify") || s.includes("locked") || s.includes("medium") || s.includes("partial") || s.includes("average")
      ? "bg-warning/10 text-warning-foreground ring-warning/30"
      : s.includes("over") || s.includes("fail") || s.includes("reject") || s.includes("default") || s.includes("flag") || s.includes("high") || s.includes("block")
      ? "bg-destructive/10 text-destructive ring-destructive/20"
      : "bg-muted text-muted-foreground ring-border";
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset capitalize", tone)}>
      {status}
    </span>
  );
}

export function KpiCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string;
  hint?: string;
}) {
  return (
    <div className="rounded-2xl bg-card p-5 shadow-soft border">
      <div className="text-xs uppercase tracking-wide text-muted-foreground font-medium">{label}</div>
      <div className="mt-2 text-2xl font-bold text-foreground">{value}</div>
      {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}
