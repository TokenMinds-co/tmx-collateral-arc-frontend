import { createFileRoute, Outlet } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/pipeline")({
  component: () => <Outlet />,
});
