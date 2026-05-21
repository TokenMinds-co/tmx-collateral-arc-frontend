// Public webhook for simulating (or accepting) external buyer-funding events.
//
// POST /api/public/escrow-funded
//   body: { escrow_number: string, amount: number, tx_hash?: string }
//   header (optional): x-webhook-secret: <BUYER_FUNDING_SECRET>
//
// Demo-grade: signature is OPTIONAL — if the BUYER_FUNDING_SECRET env var is set,
// the header must match. Otherwise the endpoint is open (intended for demos only).

import { createFileRoute } from "@tanstack/react-router";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

function fakeTxHash() {
  const HEX = "0123456789abcdef";
  return "0x" + Array.from({ length: 64 }, () => HEX[Math.floor(Math.random() * 16)]).join("");
}
function fakeBlockNumber() {
  return String(52_000_000 + Math.floor(Math.random() * 1_000_000));
}
function nextNumber(prefix: string) {
  return `${prefix}-${Math.floor(1000 + Math.random() * 9000)}`;
}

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

        const secret = process.env.BUYER_FUNDING_SECRET;
        if (secret) {
          const given = request.headers.get("x-webhook-secret");
          if (given !== secret) {
            return new Response(JSON.stringify({ error: "invalid signature" }), {
              status: 401, headers: cors,
            });
          }
        }

        let body: any;
        try { body = await request.json(); }
        catch { return new Response(JSON.stringify({ error: "invalid JSON" }), { status: 400, headers: cors }); }

        const escrowNumber = String(body.escrow_number ?? "").trim();
        const amount = Number(body.amount);
        if (!escrowNumber || !Number.isFinite(amount) || amount <= 0) {
          return new Response(JSON.stringify({ error: "escrow_number and positive amount are required" }), {
            status: 400, headers: cors,
          });
        }

        // Look up escrow + AR
        const { data: escrow, error: eErr } = await supabaseAdmin
          .from("escrows")
          .select("id, ar_id, wallet_address, escrow_status")
          .eq("escrow_number", escrowNumber)
          .maybeSingle();
        if (eErr) return new Response(JSON.stringify({ error: eErr.message }), { status: 500, headers: cors });
        if (!escrow) return new Response(JSON.stringify({ error: "escrow not found" }), { status: 404, headers: cors });

        if (escrow.escrow_status === "Funded" || escrow.escrow_status === "Financed" || escrow.escrow_status === "Released") {
          return new Response(JSON.stringify({ ok: true, idempotent: true, status: escrow.escrow_status }), {
            status: 200, headers: cors,
          });
        }

        const txHash = String(body.tx_hash ?? fakeTxHash());

        await supabaseAdmin
          .from("escrows")
          .update({
            escrow_status: "Funded",
            buyer_funded_amount: amount,
            buyer_funded_at: new Date().toISOString(),
          })
          .eq("id", escrow.id);

        await supabaseAdmin.from("transactions").insert({
          tx_number: nextNumber("TX"),
          tx_hash: txHash,
          ar_id: escrow.ar_id,
          escrow_id: escrow.id,
          tx_type: "Escrow Funded by Buyer",
          amount,
          status: "Confirmed",
          block_number: fakeBlockNumber(),
          network: "Polygon",
          from_address: "0xBuyerWebhook",
          to_address: escrow.wallet_address,
        });

        await supabaseAdmin
          .from("accounts_receivable")
          .update({ current_stage: "Buyer Funded Escrow" })
          .eq("id", escrow.ar_id);

        await supabaseAdmin.from("stage_events").insert({
          ar_id: escrow.ar_id,
          from_stage: "Escrow Shared With Buyer",
          to_stage: "Buyer Funded Escrow",
          actor_role: "webhook",
          note: `Buyer funding confirmed via /api/public/escrow-funded (tx ${txHash.slice(0, 12)}…)`,
        });

        return new Response(JSON.stringify({ ok: true, escrow_number: escrowNumber, tx_hash: txHash }), {
          status: 200, headers: cors,
        });
      },
    },
  },
});
