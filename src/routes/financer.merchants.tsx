import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/merchants")({
  beforeLoad: () => { throw redirect({ to: "/financer/portfolio" }); },
});
