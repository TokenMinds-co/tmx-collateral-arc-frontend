export type Role = "merchant" | "financer";

const KEY = "tmx_auth";

export interface Session {
  role: Role;
  email: string;
}

export const CREDENTIALS: Record<string, { password: string; role: Role }> = {
  "merchant@tokenminds.co": { password: "tokenminds", role: "merchant" },
  "financer@tokenminds.co": { password: "tokenminds", role: "financer" },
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
  const s: Session = { email: email.toLowerCase(), role: c.role };
  setSession(s);
  return s;
}
