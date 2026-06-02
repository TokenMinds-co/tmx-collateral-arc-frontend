// Public webhook for simulating (or accepting) external buyer-funding events.
// Proxies to the NestJS backend at API_URL/api/public/escrow-funded.

import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/public/escrow-funded")({
  server: {
    handlers: {
      OPTIONS: async () =>
        new Response(null, {
          status: 204,
          headers: {
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "POST, OPTIONS",
            "Access-Control-Allow-Headers": "Content-Type, x-webhook-secret",
          },
        }),
      POST: async ({ request }) => {
        const cors = {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
        };

        let body: unknown;
        try {
          body = await request.json();
        } catch {
          return new Response(JSON.stringify({ error: "invalid JSON" }), {
            status: 400,
            headers: cors,
          });
        }

        const apiUrl = process.env.API_URL ?? "http://localhost:8000";
        const secret = process.env.BUYER_FUNDING_SECRET;
        const headers: Record<string, string> = { "Content-Type": "application/json" };
        if (secret) headers["x-webhook-secret"] = secret;

        let resp: Response;
        try {
          resp = await fetch(`${apiUrl}/api/public/escrow-funded`, {
            method: "POST",
            headers,
            body: JSON.stringify(body),
          });
        } catch (err: any) {
          return new Response(
            JSON.stringify({ error: "upstream unreachable", detail: err?.message }),
            {
              status: 502,
              headers: cors,
            },
          );
        }

        const text = await resp.text();
        return new Response(text, { status: resp.status, headers: cors });
      },
    },
  },
});
