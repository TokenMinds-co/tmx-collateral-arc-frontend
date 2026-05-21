// Demo auth — maps email/password to a seeded Supabase user id so the
// rest of the app can query DB rows scoped to "the current user".

import {
  DEMO_FINANCIER_ID,
  DEMO_MERCHANT_HELIOS_ID,
} from "./lifecycle";

export type Role = "merchant" | "financer";

const KEY = "tmx_auth";

export interface Session {
  role: Role;
  email: string;
  userId: string;
}

export const CREDENTIALS: Record<string, { password: string; role: Role; userId: string }> = {
  "merchant@tokenminds.co": { password: "tokenminds", role: "merchant", userId: DEMO_MERCHANT_HELIOS_ID },
  "financer@tokenminds.co": { password: "tokenminds", role: "financer", userId: DEMO_FINANCIER_ID },
};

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
