import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/financing")({
  beforeLoad: () => { throw redirect({ to: "/financer/pipeline" }); },
  component: () => null,
});
