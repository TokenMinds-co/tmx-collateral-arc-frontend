import { createFileRoute, redirect } from "@tanstack/react-router";
import { getSession } from "@/lib/auth";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    if (typeof window === "undefined") return;
    const s = getSession();
    if (s?.role === "merchant") throw redirect({ to: "/merchant/dashboard" });
    if (s?.role === "financer") throw redirect({ to: "/financer/dashboard" });
    throw redirect({ to: "/auth" });
  },
  component: () => null,
});
