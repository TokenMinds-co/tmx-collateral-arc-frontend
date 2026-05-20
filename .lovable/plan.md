# Financier Dashboard — Pipeline Refactor Plan

Restructure the Financer Portal from fragmented modules into a single lifecycle-driven pipeline. Every AR moves through a Kanban board, and each card surfaces its **Next Action**.

## 1. Navigation (sidebar)

New order in `src/lib/financer-nav.tsx`:

1. Dashboard (overview only — no actions)
2. **AR Pipeline** (new, main module)
3. Wallet
4. Portfolio (monitoring only)
5. Escrow Management (monitoring/audit only)
6. Transactions (new)
7. Compliance

Remove standalone: AR Verification, Financing (functionality absorbed into Pipeline). Old routes redirect to `/financer/pipeline`.

## 2. Unified Lifecycle Model

Introduce a single `ARPipelineItem` type in `src/lib/mock-data.ts` joining AR + financing + escrow + position into one record with one stage field:

```
Submitted → Under Review → Approved → Escrow Locked →
Awaiting Funding → Funded → Awaiting Buyer Payment → Released → Closed
```

Each item carries: AR ID, merchant, buyer, invoice amount, advance amount, collateral value, escrow status, risk score, APR, due date, **nextAction** (computed from stage), wallet address (when escrow exists), txn history.

Remove deprecated statuses: Completed, Partially Funded, Repayment*.

## 3. AR Pipeline (new main module)

`src/routes/financer.pipeline.tsx` — horizontal Kanban board with 9 columns matching the lifecycle stages. Each card shows AR ID, merchant, buyer, amounts, risk, APR, due date, and a prominent **Next Action** button.

`src/routes/financer.pipeline.$arId.tsx` — full-page detail with stage timeline + the contextual action panel:

- **Submitted / Under Review** → Approve / Reject / Request Evidence
- **Approved** → Create Escrow form (stablecoin, network, maturity, APR, amount) → Deploy → moves to *Escrow Locked*
- **Escrow Locked / Awaiting Funding** → Fund Escrow (shows treasury balance, escrow address) — disabled if escrow not locked → moves to *Funded* + auto-creates Position + Transaction record
- **Funded / Awaiting Buyer Payment** → read-only monitoring
- **Released** → auto-closes position → moves to *Closed*

Guardrail: Released escrow cannot coexist with an Active position (enforced by single stage field).

## 4. Dashboard (overview-only)

`src/routes/financer.dashboard.tsx` — strip operational CTAs. Show: pending AR reviews count, escrows awaiting funding, active positions, wallet balance, risk alerts, recent transactions. All cards link into Pipeline / Wallet / Portfolio.

## 5. Wallet

Keep existing `financer.wallet.tsx`; verify treasury/USDC/USDT/Yield balances, Withdraw, Swap, Yield, Transfer. Used during Fund Escrow flow.

## 6. Portfolio (monitoring only)

`src/routes/financer.portfolio.index.tsx` + detail — remove any funding actions. Show: active/closed positions, exposure, APR, concentration, insurance, settlement ETA, risk.

## 7. Escrow Management → Monitoring Console

`src/routes/financer.escrow.index.tsx` — search/audit/explorer links/manual release/compliance. **Remove "Create Escrow"** button (creation only via Pipeline). Detail page keeps release controls.

## 8. Transactions (new)

`src/routes/financer.transactions.tsx` — unified log: funding transfers, escrow funding, settlement payouts, wallet transfers, yield deposits, swaps, failed tx. Filterable table.

## 9. Files

**Create**
- `src/routes/financer.pipeline.tsx` (Kanban board)
- `src/routes/financer.pipeline.$arId.tsx` (detail + actions)
- `src/routes/financer.transactions.tsx`

**Update**
- `src/lib/mock-data.ts` — add `ARPipelineItem[]`, `pipelineStages`, `nextActionFor()`, transactions log
- `src/lib/financer-nav.tsx` — new sidebar order
- `src/routes/financer.dashboard.tsx` — overview-only
- `src/routes/financer.escrow.index.tsx` — remove create, monitoring focus
- `src/routes/financer.portfolio.index.tsx` — remove actions
- `src/routes/financer.ar-verification.tsx`, `financer.financing.tsx`, `financer.decisions.tsx` — redirect to `/financer/pipeline`

**Keep**
- `financer.wallet.tsx`, `financer.compliance.tsx`, escrow/portfolio detail pages (with action constraints)

## 10. UX Principles

- Every card answers: *current stage*, *next action*, *what unlocks next stage*.
- Actions are stage-gated (cannot Fund before Locked; cannot have Released + Active).
- Institutional fintech aesthetic (Linear/Stripe/Fireblocks): clean kanban columns, dense cards, accent-only color for next-action CTAs.
