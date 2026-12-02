import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { clearSession, getSession, type Session } from "@/lib/auth";
import { LogOut } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { TmxLogo } from "@/components/tmx-logo";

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

  // The session lives in localStorage, which the server render cannot see.
  // Reading it after mount keeps the server and client markup identical.
  const [session, setSessionState] = useState<Session | null>(null);
  useEffect(() => setSessionState(getSession()), []);

  const onLogout = () => {
    clearSession();
    navigate({ to: "/auth" });
  };

  const initials = (session?.email ?? "").slice(0, 2).toUpperCase();
  const isActive = (item: NavItem) =>
    pathname === item.to ||
    pathname.startsWith(item.to + "/") ||
    !!item.activePaths?.some((path) => pathname === path || pathname.startsWith(path + "/"));

  return (
    <div className="h-screen flex flex-col md:flex-row bg-background overflow-hidden">
      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-64 shrink-0 flex-col bg-sidebar text-sidebar-foreground h-screen">
        <div className="px-5 pt-6 pb-5">
          <TmxLogo height={16} tone="dark" />
          <div className="mt-2.5 text-[10.5px] font-semibold uppercase tracking-[0.16em] text-white/45">
            {portalLabel}
          </div>
        </div>

        <nav className="flex-1 px-3 pb-4 space-y-0.5 overflow-y-auto">
          {items.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "group flex items-center gap-3 rounded-lg px-3 py-2 text-[13.5px] transition-colors",
                  item.indent && "ml-4 text-[13px]",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    : "text-white/65 hover:bg-white/5 hover:text-white",
                )}
              >
                <span
                  className={cn(
                    "shrink-0 transition-colors",
                    active ? "text-sidebar-primary" : "text-white/40 group-hover:text-white/75",
                  )}
                >
                  {item.icon}
                </span>
                <span className="truncate flex-1">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <div className="size-8 shrink-0 rounded-full bg-brand-gradient ring-1 ring-white/25 grid place-items-center text-[11px] font-semibold text-white">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-medium text-white truncate">{session?.email}</div>
              <div className="text-[11px] text-white/50 capitalize">{session?.role}</div>
            </div>
            <button
              onClick={onLogout}
              title="Log out"
              aria-label="Log out"
              className="size-8 grid place-items-center rounded-md text-white/55 hover:bg-white/10 hover:text-white transition-colors"
            >
              <LogOut className="size-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Mobile top bar */}
      <header className="md:hidden shrink-0 bg-sidebar text-sidebar-foreground">
        <div className="flex items-center justify-between h-14 px-4">
          <TmxLogo height={14} tone="dark" />
          <button
            onClick={onLogout}
            title="Log out"
            aria-label="Log out"
            className="size-9 grid place-items-center rounded-md text-white/60 hover:bg-white/10 hover:text-white"
          >
            <LogOut className="size-4" />
          </button>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-2.5">
          {items.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "shrink-0 inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs transition-colors",
                  active
                    ? "bg-sidebar-accent text-sidebar-accent-foreground font-semibold"
                    : "text-white/65 hover:bg-white/5",
                )}
              >
                {item.icon}
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="flex-1 min-w-0 min-h-0 overflow-y-auto md:h-screen">{children}</main>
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
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8">
      <div className="min-w-0">
        {eyebrow && (
          <div
            className={cn(
              "text-[11px] font-semibold uppercase tracking-[0.16em] mb-2 inline-flex items-center gap-1.5",
              dark ? "text-white/70" : "text-primary",
            )}
          >
            {dark && <span className="size-1.5 rounded-full bg-emerald-300" />}
            {eyebrow}
          </div>
        )}
        <h1
          className={cn(
            "text-[26px] sm:text-[28px] font-semibold tracking-tight leading-[1.15]",
            dark ? "text-white" : "text-foreground",
          )}
        >
          {title}
        </h1>
        {subtitle && (
          <p
            className={cn(
              "mt-1.5 text-sm max-w-2xl",
              dark ? "text-white/70" : "text-muted-foreground",
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap gap-2 shrink-0">{actions}</div>}
    </div>
  );
}

const BADGE_TONES = {
  success: "bg-emerald-50 text-emerald-700 ring-emerald-600/15",
  warning: "bg-amber-50 text-amber-700 ring-amber-600/20",
  danger: "bg-rose-50 text-rose-700 ring-rose-600/15",
  neutral: "bg-slate-100 text-slate-600 ring-slate-500/15",
};

function badgeTone(status: string): keyof typeof BADGE_TONES {
  const s = status.toLowerCase();
  const has = (...words: string[]) => words.some((w) => s.includes(w));
  if (
    has(
      "fund",
      "approv",
      "verif",
      "confirm",
      "complet",
      "releas",
      "active",
      "good",
      "excellent",
      "repaid",
      "signed",
      "low",
      "open",
    )
  )
    return "success";
  if (
    has(
      "pend",
      "review",
      "submit",
      "process",
      "upcom",
      "verify",
      "locked",
      "medium",
      "partial",
      "average",
    )
  )
    return "warning";
  if (has("over", "fail", "reject", "default", "flag", "high", "block")) return "danger";
  return "neutral";
}

export function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset capitalize whitespace-nowrap",
        BADGE_TONES[badgeTone(status)],
      )}
    >
      <span className="size-1.5 rounded-full bg-current opacity-70" />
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
    <div className="h-full rounded-xl border bg-card p-5 shadow-soft transition-colors hover:border-primary/30">
      <div className="flex items-start justify-between gap-3">
        <div className="text-[13px] font-medium text-muted-foreground">{label}</div>
        {icon && (
          <div className="size-8 shrink-0 rounded-lg bg-accent text-primary grid place-items-center">
            {icon}
          </div>
        )}
      </div>
      <div className="mt-2 font-display text-[26px] font-semibold tracking-tight leading-tight text-foreground tabular-nums break-words">
        {value}
      </div>
      <div className="flex items-center gap-2 mt-1.5">
        {trend && (
          <span
            className={cn(
              "text-[11px] font-semibold px-1.5 py-0.5 rounded",
              trend.positive ? "text-emerald-700 bg-emerald-50" : "text-rose-700 bg-rose-50",
            )}
          >
            {trend.positive ? "↑" : "↓"} {trend.value}
          </span>
        )}
        {hint && <div className="text-xs text-muted-foreground">{hint}</div>}
      </div>
    </div>
  );
}

export function SectionCard({
  title,
  description,
  action,
  children,
  className,
}: {
  title: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("tmx-section rounded-xl border bg-card shadow-soft p-6", className)}>
      <div className="flex items-start justify-between mb-4 gap-3">
        <div className="min-w-0">
          <h3 className="text-[15px] font-semibold text-foreground">{title}</h3>
          {description && <p className="text-[13px] text-muted-foreground mt-0.5">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </div>
  );
}
