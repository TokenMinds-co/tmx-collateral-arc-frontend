import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/pools")({
  component: () => <Outlet />,
});
