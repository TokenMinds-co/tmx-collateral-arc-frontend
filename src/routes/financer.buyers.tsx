import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/buyers")({
  component: () => <Outlet />,
});
