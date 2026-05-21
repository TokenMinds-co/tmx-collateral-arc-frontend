# AR Financing Platform — Operational Refactor Plan

Move the platform from disconnected mock screens to a synchronized, persistent, escrow-first financing system. Both portals (Merchant + Financier) read/write the same lifecycle state through Lovable Cloud (Supabase).

---

## 1. New Unified Lifecycle (10 stages)

Replace existing stages with the correct trade-finance order:

```
Submitted
 → Under Review
 → Approved
 → Escrow Created
 → Escrow Shared With Buyer
 → Buyer Funded Escrow
 → Financing Sent To Merchant
 → Awaiting Shipment Completion
 → Escrow Released
 → Closed
```

Key change: **Financing transfer happens AFTER buyer funds escrow**, not before. Release / Close only appear during/after shipment.

Stage → primary CTA mapping (financier):

| Stage | CTA |
|---|---|
| Submitted | Review AR |
| Under Review | Approve / Reject |
| Approved | Create Escrow |
| Escrow Created | Share Escrow With Buyer |
| Escrow Shared | (await buyer funding) |
| Buyer Funded | Send Financing To Merchant |
| Financing Sent | (await shipment) |
| Awaiting Shipment | Release Escrow |
| Released | Close Position |
| Closed | — |

---

## 2. Enable Lovable Cloud + Schema

Enable Lovable Cloud and create persistent tables (single source of truth):

- `accounts_receivable` — ar_number, merchant_id, buyer_name, invoice_amount, financing_amount, current_stage, due_date, risk_score, apr
- `escrows` — ar_id, wallet_address, stablecoin, network, escrow_status, buyer_funded_amount, financed_amount, shared_with_buyer_at, funded_at, released_at
- `financing_positions` — ar_id, financier_id, principal_amount, apr, financing_status, sent_at
- `transactions` — tx_hash, ar_id, escrow_id, tx_type, amount, status, block_number, created_at
- `wallets` — user_id, wallet_address, stablecoin_balance
- `stage_events` — ar_id, from_stage, to_stage, actor, created_at (audit trail)

RLS: Merchant sees only own ARs; financier sees all. `has_role()` via separate `user_roles` table.

Auth: keep existing mock auth (user explicitly allowed). Seed users + sample ARs so the UI is populated on first load.

---

## 3. Financier Pipeline Refactor

- **Kanban board** (`/financer/pipeline`) — 10 columns matching new lifecycle, reads from `accounts_receivable.current_stage` via React Query
- **AR detail** (`/financer/pipeline/$arId`) — stage-gated action panel:
  - Approved → **Create Escrow** form (stablecoin, network, APR, maturity, amount, buyer wallet) → inserts `escrows` row, advances stage
  - Escrow Created → **Share Escrow With Buyer** button → marks shared, advances stage
  - Buyer Funded → **Send Financing To Merchant** → creates financing_position + transaction, debits financier wallet, credits merchant wallet, advances stage
  - Awaiting Shipment → **Release Escrow** → releases funds, advances stage
  - Released → **Close Position** → archives
- Embedded escrow mini-stepper, buyer payment address with copy, on-chain balance snapshot
- Remove early Release/Close buttons (only show in correct stage)
- Add a **dev-only "Simulate Buyer Funding"** button on Escrow Shared stage to advance demo flow (since no real on-chain listener)

Pipeline card shows: stage, next action, escrow status, buyer payment status, financing status, risk, APR, due date.

---

## 4. Merchant Portal Refactor

Align merchant view with new lifecycle. Merchant-facing stage labels:

```
Submitted → Under Review → Approved → Escrow Created
→ Escrow Shared With Buyer → Buyer Funding Pending
→ Financing Incoming → Financing Received
→ Awaiting Shipment Completion → Settlement Completed → Closed
```

- Merchant dashboard new widgets: **Escrows Awaiting Buyer Funding**, **Financing Incoming**, **Active Escrow Monitoring**, **Recent Funding Activity**
- Merchant AR detail mirrors financier stage, shows escrow address / buyer funding progress / financing receipts (read-only)
- Wallet balance updates when financing arrives

---

## 5. Persistence + Sync Rules

Every action persists via TanStack Server Functions (`createServerFn` + `requireSupabaseAuth`):
- Insert/update DB row
- Append `stage_events` audit entry
- Generate realistic fake `tx_hash` (`0x...`), block number, timestamp
- Update wallet balances
- `queryClient.invalidateQueries` so both portals (if open) re-fetch

No more toast-only actions. No `globalThis` state.

---

## 6. Files

**New / heavy edits**
- `src/integrations/supabase/*` (auto-generated when Cloud enabled)
- `src/lib/ar.functions.ts` — `listARs`, `getAR`, `approveAR`, `createEscrow`, `shareEscrow`, `simulateBuyerFunding`, `sendFinancing`, `releaseEscrow`, `closePosition`
- `src/lib/merchant.functions.ts` — merchant-scoped reads
- `src/lib/lifecycle.ts` — stage enum, CTA map, allowed-transition guard
- `src/routes/financer.pipeline.tsx` (10-col board, live data)
- `src/routes/financer.pipeline.$arId.tsx` (new action panel)
- `src/routes/merchant.dashboard.tsx`, `merchant.receivables.tsx`, `merchant.escrow.tsx` (live data + new widgets)
- Migration: create all tables + RLS + seed

**Updates**
- `src/lib/mock-data.ts` → reduced to seed helpers only (or removed)
- `src/lib/financer-nav.tsx` — unchanged

---

## 7. Out of Scope (this pass)

- Real on-chain integration (buyer funding is simulated by button or webhook stub)
- Real auth provider swap (mock auth stays)
- Disputes, partial funding, multi-tranche financing

---

## 8. Confirmation needed

1. **Enable Lovable Cloud** for persistence — required for "operational" behavior. OK?
2. **Buyer funding simulation**: ship a "Simulate Buyer Funding" dev button (fastest demo path), or also expose a `/api/public/escrow-funded` webhook?
3. **Auth**: keep current mock auth, or migrate to Lovable Cloud email/password now?

Once confirmed I'll execute end-to-end.
