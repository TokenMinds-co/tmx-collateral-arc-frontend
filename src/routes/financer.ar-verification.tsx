import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/ar-verification")({
  beforeLoad: () => { throw redirect({ to: "/financer/pipeline" }); },
  component: () => null,
});
