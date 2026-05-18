import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/risk")({
  beforeLoad: () => { throw redirect({ to: "/financer/portfolio" }); },
});
