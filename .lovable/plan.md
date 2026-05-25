
# Verified Receivables Financing Refactor

Large refactor — touches lifecycle, DB schema, financier + merchant dashboards, settlement flows. Escrow becomes one of two settlement options; payment routing becomes the default.

## 1. Lifecycle overhaul (`src/lib/lifecycle.ts`)

Replace `AR_STAGES` with the unified 11-stage lifecycle:

```
Submitted → Under Review → Verified → Buyer Confirmed → Receivable Assigned
→ Approved → Settlement Setup → Financing Sent → Awaiting Repayment
→ Settlement Completed → Closed
```

- Update `nextActionFor()`:
  - Verified → "Request Buyer Confirmation"
  - Buyer Confirmed → "Record Receivable Assignment"
  - Receivable Assigned → "Approve Financing"
  - Approved → "Choose Settlement Method" (opens dual-flow selector)
  - Settlement Setup → "Send Financing"
  - Financing Sent → "Mark Awaiting Repayment" (auto)
  - Awaiting Repayment → "Record Repayment" (routing) OR "Release Escrow" (escrow)
  - Settlement Completed → "Distribute & Close"
- Update `merchantStageLabel()` and `positionStageFor()` to map new stages.
- Update `STAGE_TONE` for new stages.

## 2. Database changes (single migration)

- Extend `ar_stage` enum with: `Verified`, `Buyer Confirmed`, `Receivable Assigned`, `Settlement Setup`, `Financing Sent`, `Awaiting Repayment`, `Settlement Completed`. Keep old values to avoid breaking seed/historic rows; UI will only surface the new set.
- New table `settlement_config` (ar_id, settlement_method enum `payment_routing|escrow`, settlement_wallet, repayment_account, buyer_payment_instruction, assignment_status, repayment_status, settlement_status, timestamps). RLS demo-open (matches existing pattern).
- New table `buyer_confirmations` (ar_id, buyer_name, confirmation_status, confirmed_amount, confirmed_due_date, dispute_status, repayment_acknowledged, confirmed_at).
- New table `receivable_assignments` (ar_id, assignment_type, assignment_status, notice_sent, buyer_acknowledged, repayment_rights_status, assigned_at).
- Keep `escrows` table unchanged — only populated when `settlement_method = escrow`.

## 3. Query/mutation layer (`src/lib/ar-queries.ts`)

- Add `useBuyerConfirmation`, `useRecordBuyerConfirmation`.
- Add `useReceivableAssignment`, `useRecordAssignment`.
- Add `useSettlementConfig`, `useChooseSettlementMethod` (creates either `settlement_config` row with `payment_routing`, or both `settlement_config` + `escrows` row for `escrow`).
- Add `useRecordRepayment`, `useDistributeSettlement`.
- Refactor `advanceStage` helpers to drive the new transitions.
- `BLOCKCHAIN_STEPS`: split into `escrowSteps` (existing) and `routingSteps` (payment instruction creation) so the simulated on-chain loader fires only when relevant.

## 4. Financier pipeline page (`src/routes/financer.pipeline.$arId.tsx`)

- **Stage gating**: rewrite action panel to handle new stages.
- **Verified panel**: invoice-to-contract / shipment / buyer / delivery match checks (mock booleans), duplicate-financing check, receivable fingerprint card.
- **Buyer Confirmed panel**: form to record confirmation (amount, due date, dispute, repayment acknowledged) → writes `buyer_confirmations`.
- **Receivable Assigned panel**: assignment type selector (Assignment / Notice / Payment Undertaking), status, notice sent, buyer acknowledged → writes `receivable_assignments`.
- **Settlement Setup panel** (new, replaces "Create Escrow"):
  - Tabbed selector: **Controlled Repayment** (default, recommended) vs **Smart Contract Escrow** (optional).
  - Routing form: settlement wallet, repayment account, buyer payment instruction, due date, routing rules.
  - Escrow form: existing fields (wallet, network, stablecoin, funding amount, release conditions).
- **Awaiting Repayment panel**: "Record Repayment" (routing) or "Release Escrow" (escrow). Show simulated buyer payment for demo.
- **Settlement Completed panel**: "Distribute Settlement" → splits to financier principal+interest, merchant residual, fee/treasury; writes `transactions` rows.
- Pipeline kanban (`financer.pipeline.index.tsx`): update column list, stage tones, and merchant-labels.

## 5. Merchant side

- `merchant.dashboard.tsx`: **remove Sumsub/merchant KYC widget**; replace with "Buyer Profiles" widget (buyer identity, KYB/AML, confirmation status, repayment history — mocked).
- New route `src/routes/merchant.buyers.tsx` for buyer profile detail (verification badges, payment reliability, dispute history, financing history). Add to merchant nav.
- `merchant.receivables.$arId.tsx`: show new merchant lifecycle labels; surface settlement method, buyer confirmation status, assignment status.
- Merchant lifecycle labels per spec section 9.

## 6. Terminology pass

Across financier + merchant routes, dashboards, copy:
- Lead language: "Verified Receivables Financing", "Controlled Repayment Account", "Settlement Wallet", "Payment Routing", "Buyer Payment Instruction", "Settlement Distribution".
- Escrow demoted to "Optional Smart Contract Settlement Layer".
- Update hero subtitles, KPI labels, action labels on `financer.dashboard.tsx` and `merchant.dashboard.tsx`.

## 7. AR Verification page

- `ar-verification.$arId.tsx`: add Verification Layer card (match checks), Receivable Fingerprint, Buyer Confirmation status, Assignment status, Settlement Method panel.

## 8. Out of scope

- No real KYB/AML provider — buyer profile data is mocked but UI-complete.
- No real on-chain integration — keep fake hashes, blocks, simulated delays.
- Existing seed data stays; new stage values only appear on new ARs (old rows keep their legacy stages, shown via fallback labels).
- Auth provider untouched.

## Files

**Edit**
- `src/lib/lifecycle.ts`
- `src/lib/ar-queries.ts`
- `src/routes/financer.pipeline.$arId.tsx`
- `src/routes/financer.pipeline.index.tsx`
- `src/routes/financer.dashboard.tsx`
- `src/routes/merchant.dashboard.tsx`
- `src/routes/merchant.receivables.$arId.tsx`
- `src/routes/ar-verification.$arId.tsx`
- `src/lib/financer-nav.tsx` (rename "Escrow" item → "Settlements")

**Create**
- `src/routes/merchant.buyers.tsx` (+ nav entry)
- Migration adding enum values + 3 new tables

**Keep as-is**
- `src/routes/financer.escrow.*` (still works for escrow-method ARs)
- Wallet pages, transactions pages
