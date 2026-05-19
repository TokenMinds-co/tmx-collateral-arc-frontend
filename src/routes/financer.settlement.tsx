import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/settlement")({
  beforeLoad: () => { throw redirect({ to: "/financer/wallet" }); },
  component: () => null,
});
