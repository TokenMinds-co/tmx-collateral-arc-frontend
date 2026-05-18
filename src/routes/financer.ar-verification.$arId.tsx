import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/financer/ar-verification/$arId")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/ar-verification/$arId", params: { arId: params.arId } });
  },
});
