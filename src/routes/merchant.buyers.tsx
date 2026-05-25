import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/merchant/buyers")({
  component: () => <Outlet />,
});
