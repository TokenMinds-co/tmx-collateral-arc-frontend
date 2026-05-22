import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { clearSession, getSession } from "@/lib/auth";
import { LogOut, Sparkles, ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface NavItem {
  to: string;
  label: string;
  icon: ReactNode;
  activePaths?: string[];
  indent?: boolean;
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

  const initials = (session?.email ?? "U").slice(0, 2).toUpperCase();

  return (
    <div className="h-screen flex bg-background overflow-hidden">
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-mesh text-sidebar-foreground relative h-screen sticky top-0">
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent to-black/30 pointer-events-none" />
        <div className="px-5 py-6 border-b border-white/5 relative">
          <div className="flex items-center gap-3">
            <div className="size-10 rounded-xl bg-white/10 backdrop-blur grid place-items-center ring-1 ring-white/20">
              <Sparkles className="size-5 text-white" />
            </div>
            <div>
              <div className="text-[15px] font-semibold leading-tight tracking-tight">TMX Collateral</div>
              <div className="text-[11px] text-white/60 uppercase tracking-wider mt-0.5">{portalLabel}</div>
            </div>
          </div>
        </div>
        <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto relative">
          {items.map((item) => {
            const active = pathname === item.to || pathname.startsWith(item.to + "/") || item.activePaths?.some((path) => pathname === path || pathname.startsWith(path + "/"));
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all relative",
                  item.indent && "ml-4 text-[13px]",
                  active
                    ? "bg-white/10 text-white font-medium ring-1 ring-white/15"
                    : "text-white/70 hover:bg-white/5 hover:text-white",
                )}
              >
                {active && <span className="absolute left-0 top-1/2 -translate-y-1/2 h-5 w-0.5 rounded-r bg-[#D92DFF]" />}
                <span className={cn("shrink-0 transition-colors", active ? "text-[#D92DFF]" : "text-white/50 group-hover:text-white/80")}>{item.icon}</span>
                <span className="truncate flex-1">{item.label}</span>
                {active && <ChevronRight className="size-3.5 text-white/40" />}
              </Link>
            );
          })}
        </nav>
        <div className="px-3 py-3 border-t border-white/5 relative">
          <div className="flex items-center gap-3 px-2 py-2 rounded-lg bg-white/5">
            <div className="size-8 rounded-full bg-brand-gradient grid place-items-center text-xs font-semibold text-white">{initials}</div>
            <div className="min-w-0 flex-1">
              <div className="text-xs text-white truncate">{session?.email}</div>
              <div className="text-[10px] text-white/50 uppercase tracking-wider">{session?.role}</div>
            </div>
            <button
              onClick={onLogout}
              title="Logout"
              className="size-8 grid place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white transition"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 min-w-0 h-screen overflow-y-auto">{children}</main>
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
  eyebrow,
  tone = "light",
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  eyebrow?: string;
  tone?: "light" | "dark";
}) {
  const dark = tone === "dark";
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-8">
      <div>
        {eyebrow && (
          <div className={cn("text-[11px] font-semibold uppercase tracking-[0.18em] mb-2 inline-flex items-center gap-1.5",
            dark ? "text-white/80" : "text-primary/80")}>
            {dark && <span className="size-1.5 rounded-full bg-white/80 animate-pulse" />}
            {eyebrow}
          </div>
        )}
        <h1 className={cn("text-[28px] sm:text-[32px] font-bold tracking-tight leading-[1.1]",
          dark ? "text-white" : "text-foreground")}>{title}</h1>
        {subtitle && (
          <p className={cn("mt-2 text-sm max-w-xl", dark ? "text-white/75" : "text-muted-foreground")}>{subtitle}</p>
        )}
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
      ? "bg-warning/15 text-warning-foreground ring-warning/40"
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
  icon,
  trend,
}: {
  label: string;
  value: string;
  hint?: string;
  icon?: ReactNode;
  trend?: { value: string; positive?: boolean };
}) {
  return (
    <div className="group relative rounded-2xl bg-card p-5 shadow-soft border overflow-hidden transition-all hover:shadow-elevated hover:-translate-y-0.5">
      <div className="absolute -top-12 -right-12 size-32 rounded-full bg-brand-gradient opacity-0 group-hover:opacity-10 blur-2xl transition-opacity" />
      <div className="flex items-start justify-between relative">
        <div className="text-[11px] uppercase tracking-wider text-muted-foreground font-semibold">{label}</div>
        {icon && <div className="size-8 rounded-lg bg-brand-gradient/10 text-primary grid place-items-center">{icon}</div>}
      </div>
      <div className="mt-3 text-[26px] font-bold tracking-tight text-foreground relative">{value}</div>
      <div className="flex items-center gap-2 mt-1 relative">
        {trend && (
          <span className={cn("text-[11px] font-semibold px-1.5 py-0.5 rounded",
            trend.positive ? "text-success bg-success/10" : "text-destructive bg-destructive/10")}>
            {trend.positive ? "↑" : "↓"} {trend.value}
          </span>
        )}
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
    </div>
  );
}

export function SectionCard({
  title, description, action, children, className,
}: { title: string; description?: string; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <div className={cn("rounded-2xl border bg-card shadow-soft p-6", className)}>
      <div className="flex items-start justify-between mb-4 gap-3">
        <div>
          <h3 className="font-semibold text-foreground">{title}</h3>
          {description && <p className="text-xs text-muted-foreground mt-0.5">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
