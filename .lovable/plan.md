# AR Financing Platform — Synchronization Refactor

Builds on the existing Lovable Cloud schema (`accounts_receivable`, `escrows`, `financing_positions`, `transactions`, `wallets`, `stage_events`, `app_users`) and the operational mutations already in `src/lib/ar-queries.ts`. No schema changes required — the gaps are all in the UI surfaces and a few missing mutations.

## 1. Merchant → Financier sync (Receivables)

- Refactor `src/routes/merchant.receivables.tsx` to read from `accounts_receivable` filtered by the logged-in merchant (via `useARList(merchantId)`), replacing the remaining mock array.
- Add a "Create Receivable" dialog that inserts a row with `current_stage = 'Submitted'` and seeds a `stage_events` entry. The same row is automatically visible to the financier pipeline (already DB-driven), satisfying the shared-state requirement.
- Show lifecycle stage chips using the unified 10-stage labels from `src/lib/lifecycle.ts`.

## 2. AR detail action panel — gate by stage

`src/routes/financer.pipeline.$arId.tsx` already uses `nextActionFor()`. Audit and confirm:
- `Approved` → only "Create Escrow Account"
- `Escrow Created` → only "Share Escrow With Buyer"
- `Escrow Shared With Buyer` → only "Simulate Buyer Funding" (dev) + webhook hint
- `Buyer Funded Escrow` → only "Send Financing To Merchant"
- `Awaiting Shipment Completion` → only "Release Escrow"
- `Escrow Released` → only "Close Position"

Add a "View Full Verification" link on this page pointing to `/ar-verification/$arId`.

## 3. AR Verification page refactor

- Refactor `src/routes/ar-verification.$arId.tsx` to read the live AR via `useAR(arNumber)` instead of `mock-data`.
- Render: invoice details, buyer details, risk score, financing terms, escrow snapshot, transaction history, stage event timeline. Read-only due-diligence view — no lifecycle controls.

## 4. Dashboard "Open AR" routing

Audit `src/routes/financer.dashboard.tsx` and merchant dashboard widget links. Any "Open AR" / "View AR" CTA must route to `/financer/pipeline/$arId` (financier side) or `/merchant/receivables` detail (merchant side). Replace any legacy `/ar-verification/...` or `/financer/ar-verification/...` primary links.

## 5. Transactions detail upgrade

Refactor `src/routes/financer.transactions.$txId.tsx`:
- Keep the on-chain summary card; add a synthetic gas fee + confirmation count.
- New "Linked Lifecycle" section: fetch the AR (via `tx.ar_id`), escrow (via `tx.escrow_id`), and any financing position. Render compact preview cards with stage chips and merchant/buyer.
- Add CTAs: "View AR Pipeline" → `/financer/pipeline/$arId`, "View Escrow" → `/financer/escrow/$escrowId`, "View Position" → `/financer/portfolio/$positionId` when each exists.

## 6. Wallet → Transactions wiring

In `src/routes/financer.wallet.tsx`:
- Replace local mock action handlers with mutations that insert into `transactions` with appropriate `tx_type`: `Wallet Withdrawal`, `Token Swap`, `Wallet Transfer`, `Yield Deposit`. Update the financier `wallets.balance` accordingly.
- Replace the transaction list on the wallet page with rows that link to `/financer/transactions/$txId` (use the `tx_number`). Remove any local modal-only behavior.

Add a `useWalletAction` mutation set in `src/lib/ar-queries.ts` to centralize this.

## 7. Portfolio synchronization

- Refactor `src/routes/financer.portfolio.index.tsx` and `financer.portfolio.$positionId.tsx` to read from `financing_positions` joined to `accounts_receivable` + `escrows`.
- Map AR stage → position lifecycle label (`Created → Escrow Pending → Buyer Funded → Financing Active → Awaiting Shipment Completion → Released → Closed`) via a helper in `lifecycle.ts`.
- Position detail page: implement the four action buttons as dialogs/sheets:
  - **On Track** → lifecycle progress modal (AR stage, escrow state, buyer funding, settlement ETA = AR `due_date`)
  - **Released** → release tx summary (pulled from `transactions` where `tx_type = 'Escrow Released'`)
  - **Audit Trail** → full `stage_events` + `transactions` timeline for the AR
  - **Manage Position** → side sheet with exposure, APR, linked AR/escrow/txns, plus "Close Position" if eligible

## 8. Small consistency fixes

- Ensure every AR card (pipeline, dashboard, merchant receivables) uses the same stage badge component reading from `lifecycle.ts`.
- Remove `mock-data` imports from any route still using them for AR/transaction/escrow data; keep only as seed reference.

## Files to add / edit

- edit: `src/routes/merchant.receivables.tsx` (DB-driven + create dialog)
- edit: `src/routes/ar-verification.$arId.tsx` (DB-driven verification view)
- edit: `src/routes/financer.pipeline.$arId.tsx` (verify stage gating, add verification link)
- edit: `src/routes/financer.transactions.$txId.tsx` (linked lifecycle + cross-links)
- edit: `src/routes/financer.wallet.tsx` (real mutations → transactions table)
- edit: `src/routes/financer.portfolio.index.tsx`, `financer.portfolio.$positionId.tsx` (DB-driven + 4 action panels)
- edit: `src/routes/financer.dashboard.tsx`, `src/routes/merchant.dashboard.tsx` (fix Open AR routes)
- edit: `src/lib/ar-queries.ts` (add `useCreateAR`, `useWalletAction`, `usePosition`, `usePositionList`)
- edit: `src/lib/lifecycle.ts` (position lifecycle mapper)

## Out of scope (confirming)

- No schema changes — current tables cover everything.
- No real on-chain integration; fake hashes/blocks/gas continue.
- Buyer funding still uses the existing simulate button + `/api/public/escrow-funded` webhook.
- No auth provider swap.
