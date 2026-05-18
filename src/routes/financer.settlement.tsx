import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/settlement")({
  component: () => <Outlet />,
});
