// Demo auth — maps email/password to a seeded user id so the
// rest of the app can query DB rows scoped to "the current user".

import { useEffect, useState } from "react";
import { DEMO_FINANCIER_ID, DEMO_INVESTOR_ID, DEMO_MERCHANT_HELIOS_ID } from "./lifecycle";

export type Role = "merchant" | "financer" | "investor";

const KEY = "tmx_auth";

export interface Session {
  role: Role;
  email: string;
  userId: string;
}

export const CREDENTIALS: Record<string, { password: string; role: Role; userId: string }> = {
  "merchant@tokenminds.co": {
    password: "tokenminds",
    role: "merchant",
    userId: DEMO_MERCHANT_HELIOS_ID,
  },
  "financer@tokenminds.co": { password: "tokenminds", role: "financer", userId: DEMO_FINANCIER_ID },
  "investor@tokenminds.co": { password: "tokenminds", role: "investor", userId: DEMO_INVESTOR_ID },
};

/** Landing page for each role; used by every role guard and the login page. */
export function homePathFor(role: Role) {
  if (role === "merchant") return "/merchant/dashboard" as const;
  if (role === "investor") return "/investor/dashboard" as const;
  return "/financer/dashboard" as const;
}

export function getSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setSession(s: Session) {
  localStorage.setItem(KEY, JSON.stringify(s));
}

export function clearSession() {
  localStorage.removeItem(KEY);
}

export function login(email: string, password: string): Session | null {
  const c = CREDENTIALS[email.toLowerCase()];
  if (!c || c.password !== password) return null;
  const s: Session = { email: email.toLowerCase(), role: c.role, userId: c.userId };
  setSession(s);
  return s;
}

export function getCurrentUserId(): string | null {
  return getSession()?.userId ?? null;
}

/**
 * Session for use during render. It is null on the server and on the first
 * client render (localStorage is not readable there), then fills in after
 * mount, so server and client markup always match.
 */
export function useSession(): Session | null {
  const [session, setSessionState] = useState<Session | null>(null);
  useEffect(() => setSessionState(getSession()), []);
  return session;
}
