import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/buyers")({
  beforeLoad: () => { throw redirect({ to: "/financer/ar-verification" }); },
});
