import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/investor/pools")({
  component: () => <Outlet />,
});
