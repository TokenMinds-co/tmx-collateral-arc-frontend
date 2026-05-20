import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/decisions")({
  beforeLoad: () => { throw redirect({ to: "/financer/pipeline" }); },
  component: () => null,
});
