import { createFileRoute, redirect } from "@tanstack/react-router";
import { getSession, homePathFor } from "@/lib/auth";

export const Route = createFileRoute("/")({
  beforeLoad: () => {
    const s = getSession();
    if (s) throw redirect({ to: homePathFor(s.role) });
    throw redirect({ to: "/auth" });
  },
  component: () => null,
});
