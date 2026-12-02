// Operational data layer for the verified receivables financing platform.
// All HTTP calls go through the NestJS backend API at VITE_API_URL (default localhost:8000).
// React Query handles caching and cross-portal sync via invalidation.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "@/lib/api-client";
import type { ARStage, SettlementMethod } from "./lifecycle";

// ---------- Row type aliases (snake_case, matching backend API response) ----------

export type ARRow = {
  id: string;
  ar_number: string;
  merchant_id: string;
  buyer_name: string;
  buyer_wallet: string | null;
  buyer_contact: string | null;
  buyer_jurisdiction: string | null;
  buyer_reg_no: string | null;
  buyer_confirmation_sent_at: string | null;
  buyer_confirmation_token: string | null;
  invoice_amount: number;
  financing_amount: number;
  apr: number;
  due_date: string;
  risk_score: number;
  current_stage: string;
  cargo_trade_ref: string | null;
  cargo_bl_number: string | null;
  cargo_shipment_id: string | null;
  cargo_commodity: string | null;
  cargo_carrier: string | null;
  cargo_origin: string | null;
  cargo_destination: string | null;
  cargo_delivery_date: string | null;
  /** Pool pricing: set when the seller picked a pool. `apr` is then the pool's yearly rate. */
  requested_pool_id: string | null;
  fee_term_days: number | null;
  investor_yield: number | null;
  platform_fee: number | null;
  created_at: string;
  updated_at: string;
};

export type EscrowRow = {
  id: string;
  escrow_number: string;
  ar_id: string;
  wallet_address: string;
  stablecoin: string;
  network: string;
  escrow_status: string;
  buyer_funded_amount: number;
  financed_amount: number;
  maturity_date: string | null;
  buyer_funded_at: string | null;
  shared_with_buyer_at: string | null;
  released_at: string | null;
  created_at: string;
};

export type TxRow = {
  id: string;
  tx_number: string;
  tx_hash: string;
  ar_id: string | null;
  escrow_id: string | null;
  pool_id: string | null;
  tx_type: string;
  amount: number;
  status: string;
  block_number: string | null;
  network: string | null;
  from_address: string | null;
  to_address: string | null;
  created_at: string;
};

export type WalletRow = {
  id: string;
  user_id: string;
  wallet_address: string;
  stablecoin: string;
  network: string;
  balance: number;
  /** Investors: when they connected their own crypto wallet. Null = not connected. */
  connected_at?: string | null;
  created_at: string;
};

export type UserRow = {
  id: string;
  email: string;
  role: string;
  company_name: string;
  wallet_address: string | null;
  created_at: string;
};

export type PositionRow = {
  id: string;
  position_number: string;
  ar_id: string;
  financier_id: string;
  pool_id: string | null;
  principal_amount: number;
  apr: number;
  financing_status: string;
  sent_at: string | null;
  closed_at: string | null;
  created_at: string;
};

export type SettlementConfigRow = {
  id: string;
  ar_id: string;
  settlement_method: string;
  settlement_wallet: string | null;
  repayment_account: string | null;
  buyer_payment_instruction: string | null;
  notice_of_assignment: string | null;
  buyer_email: string | null;
  payment_token: string | null;
  payment_email_sent_at: string | null;
  assignment_status: string;
  repayment_status: string;
  settlement_status: string;
  due_date: string | null;
  routing_rules: string | null;
  notice_sent_at: string | null;
  buyer_acknowledged_at: string | null;
  buyer_dispute_reason: string | null;
  created_at: string;
};

export type BuyerConfirmationRow = {
  id: string;
  ar_id: string;
  buyer_name: string;
  confirmation_status: string;
  confirmed_amount: number;
  confirmed_due_date: string | null;
  dispute_status: string;
  repayment_acknowledged: boolean;
  confirmed_at: string | null;
  created_at: string;
};

export type ReceivableAssignmentRow = {
  id: string;
  ar_id: string;
  assignment_type: string;
  assignment_status: string;
  notice_sent: boolean;
  buyer_acknowledged: boolean;
  repayment_rights_status: string;
  assigned_at: string | null;
  created_at: string;
};

export type BuyerKycRow = {
  id: string;
  ar_id: string;
  full_name: string;
  date_of_birth: string;
  document_type: string;
  document_number: string;
  nationality: string;
  kyc_status: string;
  verified_at: string | null;
  failure_reason: string | null;
  created_at: string;
};

// ---------- Queries ----------

export function useARList(merchantId?: string) {
  return useQuery({
    queryKey: ["ar-list", merchantId ?? "all"],
    queryFn: () => apiFetch<ARRow[]>(`/api/v1/ar${merchantId ? `?merchant_id=${merchantId}` : ""}`),
  });
}

export function useAR(arNumber: string) {
  return useQuery({
    queryKey: ["ar", arNumber],
    queryFn: () =>
      apiFetch<{
        ar: ARRow;
        escrow: EscrowRow | null;
        transactions: TxRow[];
        merchant: UserRow | null;
        positions: PositionRow[];
        events: {
          id: string;
          ar_id: string;
          from_stage: string | null;
          to_stage: string;
          actor_role: string;
          note: string | null;
          created_at: string;
        }[];
        settlement: SettlementConfigRow | null;
        confirmation: BuyerConfirmationRow | null;
        assignment: ReceivableAssignmentRow | null;
        kyc: BuyerKycRow | null;
        pool: PoolRef | null;
        /** How the seller is paid. `label` is null until they set a method. */
        merchant_payout?: { method: "bank" | "wallet" | null; label: string | null };
      } | null>(`/api/v1/ar/${arNumber}`),
    enabled: !!arNumber,
    // Poll every 5 s while awaiting an external actor (buyer confirmation, repayment, etc.)
    refetchInterval: (query) => {
      const stage = query.state.data?.ar?.current_stage;
      const waitingForExternal =
        stage === "Submitted" ||
        stage === "Notice_Sent" ||
        stage === "Escrow_Shared_With_Buyer" ||
        stage === "Financing_Sent" ||
        stage === "Financing Sent";
      return waitingForExternal ? 5000 : false;
    },
  });
}

export function useTransactionList() {
  return useQuery({
    queryKey: ["transactions"],
    queryFn: () => apiFetch<TxRow[]>("/api/v1/transactions"),
  });
}

export function useTransaction(txNumber: string) {
  return useQuery({
    queryKey: ["transaction", txNumber],
    queryFn: () =>
      apiFetch<
        | (TxRow & {
            ar: ARRow | null;
            escrow: EscrowRow | null;
            position: PositionRow | null;
            merchant: UserRow | null;
          })
        | null
      >(`/api/v1/transactions/${txNumber}`),
    enabled: !!txNumber,
  });
}

export function useTransactionsForMerchant(merchantId?: string) {
  return useQuery({
    queryKey: ["transactions-merchant", merchantId ?? "none"],
    queryFn: () =>
      apiFetch<
        (TxRow & { ar: Pick<ARRow, "id" | "ar_number" | "buyer_name" | "merchant_id"> | null })[]
      >(`/api/v1/transactions?merchant_id=${merchantId}`),
    enabled: !!merchantId,
  });
}

export function useEscrowList() {
  return useQuery({
    queryKey: ["escrows"],
    queryFn: () =>
      apiFetch<
        (EscrowRow & {
          accounts_receivable: Pick<
            ARRow,
            | "ar_number"
            | "buyer_name"
            | "merchant_id"
            | "financing_amount"
            | "invoice_amount"
            | "apr"
            | "due_date"
          > | null;
        })[]
      >("/api/v1/escrows"),
  });
}

export function useEscrowsForMerchant(merchantId?: string) {
  return useQuery({
    queryKey: ["escrows-merchant", merchantId ?? "none"],
    queryFn: () =>
      apiFetch<
        (EscrowRow & {
          ar: Pick<
            ARRow,
            | "id"
            | "ar_number"
            | "buyer_name"
            | "financing_amount"
            | "invoice_amount"
            | "current_stage"
          > | null;
        })[]
      >(`/api/v1/escrows/by-merchant/${merchantId}`),
    enabled: !!merchantId,
  });
}

export function useEscrow(escrowNumber: string) {
  return useQuery({
    queryKey: ["escrow", escrowNumber],
    queryFn: () =>
      apiFetch<
        | (EscrowRow & {
            accounts_receivable: ARRow | null;
            transactions: TxRow[];
            merchant: UserRow | null;
          })
        | null
      >(`/api/v1/escrows/${escrowNumber}`),
    enabled: !!escrowNumber,
  });
}

export function useWallet(userId: string) {
  return useQuery({
    queryKey: ["wallet", userId],
    queryFn: () => apiFetch<WalletRow | null>(`/api/v1/wallets/user/${userId}`),
    enabled: !!userId,
  });
}

// ---------- Mutations ----------

function invalidateAll(qc: ReturnType<typeof useQueryClient>) {
  qc.invalidateQueries({ queryKey: ["ar-list"] });
  qc.invalidateQueries({ queryKey: ["ar"] });
  qc.invalidateQueries({ queryKey: ["transactions"] });
  qc.invalidateQueries({ queryKey: ["transactions-merchant"] });
  qc.invalidateQueries({ queryKey: ["escrows"] });
  qc.invalidateQueries({ queryKey: ["escrows-merchant"] });
  qc.invalidateQueries({ queryKey: ["escrow"] });
  qc.invalidateQueries({ queryKey: ["wallet"] });
  qc.invalidateQueries({ queryKey: ["pools"] });
  qc.invalidateQueries({ queryKey: ["pool"] });
  qc.invalidateQueries({ queryKey: ["investor-portfolio"] });
  qc.invalidateQueries({ queryKey: ["bank-account"] });
  qc.invalidateQueries({ queryKey: ["money-setup"] });
  qc.invalidateQueries({ queryKey: ["positions"] });
}

export function useStartReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) => apiFetch(`/api/v1/ar/${arId}/start-review`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRunBuyerVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, passed }: { arId: string; currentStage?: string; passed: boolean }) =>
      apiFetch(`/api/v1/ar/${arId}/run-buyer-verification`, {
        method: "POST",
        body: JSON.stringify({ currentStage: "auto", passed }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSimulateBuyerVerified() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch(`/api/v1/ar/${arId}/simulate-buyer-verified`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRunVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch(`/api/v1/ar/${arId}/run-verification`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

export interface RecordBuyerConfirmationInput {
  arId: string;
  buyerName: string;
  confirmedAmount: number;
  confirmedDueDate: string;
  dispute: boolean;
  acknowledged: boolean;
}

export function useRecordBuyerConfirmation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: RecordBuyerConfirmationInput) =>
      apiFetch(`/api/v1/ar/${arId}/record-buyer-confirmation`, {
        method: "POST",
        body: JSON.stringify({
          buyerName: rest.buyerName,
          confirmedAmount: rest.confirmedAmount,
          confirmedDueDate: rest.confirmedDueDate,
          dispute: rest.dispute,
          acknowledged: rest.acknowledged,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSendBuyerConfirmation() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch<{ sent: boolean; to: string }>(`/api/v1/ar/${arId}/send-buyer-confirmation`, {
        method: "POST",
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export interface RecordAssignmentInput {
  arId: string;
  assignmentType: string;
  noticeSent: boolean;
  buyerAcknowledged: boolean;
}

export function useRecordAssignment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: RecordAssignmentInput) =>
      apiFetch(`/api/v1/ar/${arId}/record-assignment`, {
        method: "POST",
        body: JSON.stringify({
          assignmentType: rest.assignmentType,
          noticeSent: rest.noticeSent,
          buyerAcknowledged: rest.buyerAcknowledged,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useApproveAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: string | { arId: string; fromStage?: string }) => {
      const arId = typeof input === "string" ? input : input.arId;
      const fromStage =
        typeof input === "string" ? "Under Review" : (input.fromStage ?? "Under Review");
      return apiFetch(`/api/v1/ar/${arId}/approve`, {
        method: "POST",
        body: JSON.stringify({ fromStage }),
      });
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRejectAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      arId,
      currentStage,
      reason,
    }: {
      arId: string;
      currentStage: string;
      reason?: string;
    }) =>
      apiFetch(`/api/v1/ar/${arId}/reject`, {
        method: "POST",
        body: JSON.stringify({ currentStage, reason }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRequestDetails() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      arId,
      currentStage,
      note,
    }: {
      arId: string;
      currentStage: string;
      note?: string;
    }) =>
      apiFetch(`/api/v1/ar/${arId}/request-details`, {
        method: "POST",
        body: JSON.stringify({ currentStage, note }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Approve + automatically create payment route ----------

export interface ApproveAndCreateRouteInput {
  arId: string;
  fromStage: string;
  financingAmount: number;
  apr: number;
  dueDate: string;
  merchantPayoutAccount: string;
  buyerEmail: string;
  settlementMethod: SettlementMethod;
  arNumber: string;
}

export function useApproveAndCreateRoute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: ApproveAndCreateRouteInput) =>
      apiFetch<{ settlement_wallet: string; escrow_id: string | null }>(
        `/api/v1/ar/${arId}/approve-and-create-route`,
        {
          method: "POST",
          body: JSON.stringify({
            fromStage: rest.fromStage,
            financingAmount: rest.financingAmount,
            apr: rest.apr,
            dueDate: rest.dueDate,
            merchantPayoutAccount: rest.merchantPayoutAccount,
            buyerEmail: rest.buyerEmail,
            settlementMethod: rest.settlementMethod,
            arNumber: rest.arNumber,
          }),
        },
      ),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSendBuyerNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch(`/api/v1/ar/${arId}/send-buyer-notice`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useResendBuyerInstructions() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch<{ sent: boolean; to: string }>(`/api/v1/ar/${arId}/resend-buyer-instructions`, {
        method: "POST",
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useBuyerAcknowledge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) =>
      apiFetch(`/api/v1/ar/${arId}/buyer-acknowledge`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useBuyerDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      arId,
      reason,
      fromStage,
    }: {
      arId: string;
      reason?: string;
      fromStage?: string;
    }) =>
      apiFetch(`/api/v1/ar/${arId}/buyer-dispute`, {
        method: "POST",
        body: JSON.stringify({ reason, fromStage }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Settlement setup (dual flow) ----------

export interface PaymentRoutingInput {
  arId: string;
  settlementWallet: string;
  repaymentAccount: string;
  buyerPaymentInstruction: string;
  dueDate: string;
  routingRules: string;
}

export function useSetupPaymentRouting() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: PaymentRoutingInput) =>
      apiFetch(`/api/v1/ar/${arId}/setup-payment-routing`, {
        method: "POST",
        body: JSON.stringify({
          settlementWallet: rest.settlementWallet,
          repaymentAccount: rest.repaymentAccount,
          buyerPaymentInstruction: rest.buyerPaymentInstruction,
          dueDate: rest.dueDate,
          routingRules: rest.routingRules,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export interface EscrowSettlementInput {
  arId: string;
  stablecoin: string;
  network: string;
  apr: number;
  maturityDate: string;
  amount: number;
}

export function useSetupEscrowSettlement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: EscrowSettlementInput) =>
      apiFetch(`/api/v1/ar/${arId}/setup-escrow-settlement`, {
        method: "POST",
        body: JSON.stringify({
          stablecoin: rest.stablecoin,
          network: rest.network,
          apr: rest.apr,
          maturityDate: rest.maturityDate,
          amount: rest.amount,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Financing send ----------

export interface SendFinancingInput {
  arId: string;
  merchantId: string;
  amount: number;
  apr: number;
  escrowId?: string | null;
  txHash?: string;
  /** Fund from this investor pool instead of the financer's own wallet. */
  poolId?: string;
}

export function useSendFinancing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, fromStage, ...rest }: SendFinancingInput & { fromStage?: string }) =>
      apiFetch(`/api/v1/ar/${arId}/send-financing`, {
        method: "POST",
        body: JSON.stringify({
          merchantId: rest.merchantId,
          amount: rest.amount,
          apr: rest.apr,
          escrowId: rest.escrowId ?? null,
          fromStage,
          txHash: rest.txHash ?? undefined,
          poolId: rest.poolId ?? undefined,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Repayment + release ----------

export interface RecordRepaymentInput {
  arId: string;
  amount: number;
  settlementWallet: string;
}

export function useRecordRepayment() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: RecordRepaymentInput) =>
      apiFetch(`/api/v1/ar/${arId}/record-repayment`, {
        method: "POST",
        body: JSON.stringify({ amount: rest.amount, settlementWallet: rest.settlementWallet }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export interface ReleaseEscrowInput {
  arId: string;
  escrowId: string;
  escrowWallet: string;
  amount: number;
}

export function useReleaseEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: ReleaseEscrowInput) =>
      apiFetch(`/api/v1/ar/${arId}/release-escrow`, {
        method: "POST",
        body: JSON.stringify({
          escrowId: rest.escrowId,
          escrowWallet: rest.escrowWallet,
          amount: rest.amount,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Distribute & close ----------

export interface DistributeSettlementInput {
  arId: string;
  totalAmount: number;
  financierPrincipal: number;
  financierInterest: number;
  merchantResidual: number;
  fee: number;
  merchantId: string;
  settlementWallet: string;
  merchantPayoutAddress?: string;
}

export function useDistributeSettlement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, ...rest }: DistributeSettlementInput) =>
      apiFetch(`/api/v1/ar/${arId}/distribute-settlement`, {
        method: "POST",
        body: JSON.stringify({
          totalAmount: rest.totalAmount,
          financierPrincipal: rest.financierPrincipal,
          financierInterest: rest.financierInterest,
          merchantResidual: rest.merchantResidual,
          fee: rest.fee,
          merchantId: rest.merchantId,
          settlementWallet: rest.settlementWallet,
          merchantPayoutAddress: rest.merchantPayoutAddress,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Merchant: create AR ----------

export interface CreateARInput {
  merchantId: string;
  buyerName: string;
  buyerWallet?: string;
  buyerContact?: string;
  buyerJurisdiction?: string;
  buyerRegNo?: string;
  invoiceAmount: number;
  financingAmount: number;
  apr?: number;
  /** The pool the seller picked. The backend prices the fee from it. */
  poolId?: string;
  /** Where the seller is paid for this invoice. Default: their default payout method. */
  payoutMethod?: "bank" | "wallet";
  payoutBankAccountId?: string;
  dueDate: string;
  riskScore?: number;
  cargoTradeRef?: string;
  cargoBlNumber?: string;
  cargoShipmentId?: string;
  cargoCommodity?: string;
  cargoCarrier?: string;
  cargoOrigin?: string;
  cargoDestination?: string;
  cargoDeliveryDate?: string;
}

export function useCreateAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateARInput) =>
      apiFetch<ARRow>("/api/v1/ar", {
        method: "POST",
        body: JSON.stringify({
          merchantId: input.merchantId,
          buyerName: input.buyerName,
          buyerWallet: input.buyerWallet ?? null,
          buyerContact: input.buyerContact ?? null,
          buyerJurisdiction: input.buyerJurisdiction ?? null,
          buyerRegNo: input.buyerRegNo ?? null,
          invoiceAmount: input.invoiceAmount,
          financingAmount: input.financingAmount,
          // With a pool, the backend sets the rate from the pool.
          apr: input.poolId ? undefined : (input.apr ?? 9.5),
          poolId: input.poolId || undefined,
          payoutMethod: input.payoutMethod,
          payoutBankAccountId: input.payoutBankAccountId || undefined,
          dueDate: input.dueDate,
          riskScore: input.riskScore ?? 72,
          // Send undefined, never "": an empty string fails the date validator.
          cargoTradeRef: input.cargoTradeRef || undefined,
          cargoBlNumber: input.cargoBlNumber || undefined,
          cargoShipmentId: input.cargoShipmentId || undefined,
          cargoCommodity: input.cargoCommodity || undefined,
          cargoCarrier: input.cargoCarrier || undefined,
          cargoOrigin: input.cargoOrigin || undefined,
          cargoDestination: input.cargoDestination || undefined,
          cargoDeliveryDate: input.cargoDeliveryDate || undefined,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Positions ----------

export function usePositionList() {
  return useQuery({
    queryKey: ["positions"],
    queryFn: () =>
      apiFetch<(PositionRow & { accounts_receivable: ARRow | null })[]>("/api/v1/positions"),
  });
}

export function usePosition(positionNumber: string) {
  return useQuery({
    queryKey: ["position", positionNumber],
    queryFn: () =>
      apiFetch<
        | (PositionRow & {
            accounts_receivable: ARRow | null;
            escrow: EscrowRow | null;
            transactions: TxRow[];
            events: {
              id: string;
              ar_id: string;
              from_stage: string | null;
              to_stage: string;
              actor_role: string;
              note: string | null;
              created_at: string;
            }[];
          })
        | null
      >(`/api/v1/positions/${positionNumber}`),
    enabled: !!positionNumber,
  });
}

// ---------- Wallet actions ----------

export interface WalletActionInput {
  userId: string;
  action: "Wallet Withdrawal" | "Token Swap" | "Wallet Transfer" | "Yield Deposit";
  amount: number;
  toAddress?: string;
  network?: string;
}

export function useWalletAction() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...rest }: WalletActionInput) =>
      apiFetch(`/api/v1/wallets/user/${userId}/action`, {
        method: "POST",
        body: JSON.stringify({
          action: rest.action,
          amount: rest.amount,
          toAddress: rest.toAddress,
          network: rest.network,
        }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Legacy escrow helpers ----------

export function useShareEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ arId, escrowId }: { arId: string; escrowId: string }) =>
      apiFetch(`/api/v1/escrows/${escrowId}/share`, {
        method: "POST",
        body: JSON.stringify({ arId }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSimulateBuyerFunding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      arId,
      escrowId,
      escrowWallet,
      amount,
    }: {
      arId: string;
      escrowId: string;
      escrowWallet: string;
      amount: number;
    }) =>
      apiFetch(`/api/v1/escrows/${escrowId}/simulate-buyer-funding`, {
        method: "POST",
        body: JSON.stringify({ arId, escrowWallet, amount }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function useClosePosition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (arId: string) => apiFetch(`/api/v1/ar/${arId}/close-position`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Investor pools ----------

export type PoolRef = {
  id: string;
  pool_number: string;
  name: string;
  contract_address: string;
  target_apy: number;
};

export type PoolRow = {
  id: string;
  pool_number: string;
  name: string;
  description: string | null;
  manager_id: string;
  stablecoin: string;
  network: string;
  contract_address: string;
  target_apy: number;
  lock_days: number;
  max_size: number;
  status: string;
  available_liquidity: number;
  deployed_capital: number;
  total_shares: number;
  total_yield_paid: number;
  nav: number;
  share_price: number;
  utilization_pct: number;
  investor_count: number;
  active_invoice_count: number;
  created_at: string;
};

export type PoolInvestorRow = {
  investor_id: string;
  company_name: string;
  email: string;
  shares: number;
  share_pct: number;
  deposited_amount: number;
  current_value: number;
  earned_yield: number;
};

export type PoolInvoiceRow = {
  position_number: string;
  principal_amount: number;
  apr: number;
  financing_status: string;
  sent_at: string | null;
  closed_at: string | null;
  ar: ARRow | null;
};

export type PoolDetail = {
  pool: PoolRow;
  investors: PoolInvestorRow[];
  invoices: PoolInvoiceRow[];
  transactions: TxRow[];
};

export type InvestorPositionRow = {
  pool: PoolRow;
  shares: number;
  share_pct: number;
  deposited_amount: number;
  withdrawn_amount: number;
  current_value: number;
  earned_yield: number;
  /** Where this position's money came from, and so where withdrawals go. Null on old positions. */
  funding_method: "bank" | "wallet" | null;
  funding_bank_account_id: string | null;
  funding_label: string | null;
};

export type InvestorInvoiceRow = PoolInvoiceRow & {
  pool_number: string;
  pool_name: string;
  my_exposure: number;
};

export type InvestorPortfolio = {
  wallet: WalletRow | null;
  totals: {
    deposited: number;
    current_value: number;
    earned_yield: number;
    wallet_balance: number;
  };
  positions: InvestorPositionRow[];
  invoices: InvestorInvoiceRow[];
  transactions: TxRow[];
};

export function usePoolList() {
  return useQuery({
    queryKey: ["pools"],
    queryFn: () => apiFetch<PoolRow[]>("/api/v1/pools"),
  });
}

export function usePool(poolNumber: string) {
  return useQuery({
    queryKey: ["pool", poolNumber],
    queryFn: () => apiFetch<PoolDetail>(`/api/v1/pools/${poolNumber}`),
    enabled: !!poolNumber,
  });
}

export function useInvestorPortfolio(investorId: string) {
  return useQuery({
    queryKey: ["investor-portfolio", investorId],
    queryFn: () => apiFetch<InvestorPortfolio>(`/api/v1/pools/investor/${investorId}`),
    enabled: !!investorId,
  });
}

export interface PoolAmountInput {
  poolId: string; // database id, not the pool number
  investorId: string;
  amount: number;
  /** Deposits. Leave out when the position already has money: it keeps its source. */
  fundingSource?: "wallet" | "bank";
  /** Deposits from a bank: which account. Default: the default account. */
  bankAccountId?: string;
  /** Withdrawals. Only for a position with no stored source; otherwise it goes back to the source. */
  payoutTo?: "wallet" | "bank";
}

export function usePoolDeposit() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ poolId, investorId, amount, fundingSource, bankAccountId }: PoolAmountInput) =>
      apiFetch(`/api/v1/pools/${poolId}/deposit`, {
        method: "POST",
        body: JSON.stringify({ investorId, amount, fundingSource, bankAccountId }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export function usePoolWithdraw() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ poolId, investorId, amount, payoutTo }: PoolAmountInput) =>
      apiFetch(`/api/v1/pools/${poolId}/withdraw`, {
        method: "POST",
        body: JSON.stringify({ investorId, amount, payoutTo }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

export interface CreatePoolInput {
  managerId: string;
  name: string;
  description?: string;
  targetApy: number;
  lockDays: number;
  maxSize: number;
}

export function useCreatePool() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreatePoolInput) =>
      apiFetch<PoolRow>("/api/v1/pools", {
        method: "POST",
        body: JSON.stringify({ ...input, description: input.description || undefined }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Demo reset ----------

export function useDemoStatus() {
  return useQuery({
    queryKey: ["demo-status"],
    queryFn: () => apiFetch<{ reset_enabled: boolean }>("/api/v1/demo/status"),
  });
}

export type DemoResetResult = {
  ok: boolean;
  removed: {
    invoices: number;
    transactions: number;
    bank_accounts: number;
    pools: number;
    pool_positions: number;
  };
};

/** Deletes all demo activity and restores the starting data. */
export function useResetDemo() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: () => apiFetch<DemoResetResult>("/api/v1/demo/reset", { method: "POST" }),
    // Everything on screen is stale after a reset.
    onSuccess: () => qc.invalidateQueries(),
  });
}

// ---------- Investor bank funding (simulated on-ramp / off-ramp) ----------

export type BankAccountRow = {
  id: string;
  user_id: string;
  bank_name: string;
  account_holder: string;
  account_last4: string;
  country: string | null;
  currency: string;
  status: string;
  virtual_bank_name: string;
  virtual_account_number: string;
  virtual_reference: string;
  /** Offered first for a new invoice or pool deposit. */
  is_default: boolean;
  /** What still depends on this account. Present in the money setup response. */
  in_use?: AccountUsage;
  created_at: string;
};

/** Open invoices and pool positions that still depend on a bank account or wallet. */
export type AccountUsage = { invoices: number; pools: number };

export const isInUse = (u: AccountUsage | undefined | null) =>
  !!u && (u.invoices > 0 || u.pools > 0);

/** "DBS Bank •••• 6789" */
export const bankLabel = (a: Pick<BankAccountRow, "bank_name" | "account_last4">) =>
  `${a.bank_name} •••• ${a.account_last4}`;

/** A user's bank accounts, default first. `account` is the default one. */
export function useBankAccount(userId: string) {
  return useQuery({
    queryKey: ["bank-account", userId],
    queryFn: () =>
      apiFetch<{ account: BankAccountRow | null; accounts: BankAccountRow[] }>(
        `/api/v1/banking/user/${userId}`,
      ),
    enabled: !!userId,
  });
}

export interface LinkBankAccountInput {
  userId: string;
  bankName: string;
  accountHolder: string;
  accountNumber: string;
  country?: string;
}

export function useLinkBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, ...rest }: LinkBankAccountInput) =>
      apiFetch<{ account: BankAccountRow }>(`/api/v1/banking/user/${userId}/link`, {
        method: "POST",
        body: JSON.stringify({ ...rest, country: rest.country || undefined }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

/** Remove a bank account. The backend refuses while an invoice or pool position uses it. */
export function useUnlinkBankAccount() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, accountId }: { userId: string; accountId: string }) =>
      apiFetch<{ ok: boolean }>(`/api/v1/banking/user/${userId}/accounts/${accountId}`, {
        method: "DELETE",
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

/** Offer this account first for new invoices and pool deposits. */
export function useSetDefaultBank() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, accountId }: { userId: string; accountId: string }) =>
      apiFetch(`/api/v1/banking/user/${userId}/accounts/${accountId}/default`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- The user's own crypto wallet (mock connect) ----------
// Investors pay from it, sellers are paid to it. In the demo, connecting is
// simulated: no real wallet opens, and an investor's empty wallet is given
// some test USDC.

export function useConnectOwnWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      apiFetch<WalletRow>(`/api/v1/wallets/user/${userId}/connect`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

/** The wallet keeps its USDC; it just can no longer be used on the platform. */
export function useDisconnectOwnWallet() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId }: { userId: string }) =>
      apiFetch<WalletRow>(`/api/v1/wallets/user/${userId}/disconnect`, { method: "POST" }),
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Money setup: bank accounts, wallet, and the seller's default ----------
// What a user has connected and what still depends on each account. A seller
// is paid to a bank account (USD) or to their own wallet (USDC); `method` is
// their default for a new invoice. Each invoice and pool position keeps the
// account it started with, so an account in use cannot be removed.

export type MoneySetup = {
  company_name: string;
  /** Seller: the default way to be paid for a new invoice, or null when none is set up. */
  method: "bank" | "wallet" | null;
  /** The default bank account, or null when none is connected. */
  bank: BankAccountRow | null;
  /** All bank accounts, default first, each with what still uses it. */
  banks: BankAccountRow[];
  /** The connected wallet, or null when none is connected. */
  wallet: WalletRow | null;
  wallet_in_use: AccountUsage;
};

export function useMoneySetup(userId: string) {
  return useQuery({
    queryKey: ["money-setup", userId],
    queryFn: () => apiFetch<MoneySetup>(`/api/v1/banking/user/${userId}/setup`),
    enabled: !!userId,
  });
}

export function useSetPayoutMethod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, method }: { userId: string; method: "bank" | "wallet" }) =>
      apiFetch<MoneySetup>(`/api/v1/banking/user/${userId}/payout-method`, {
        method: "POST",
        body: JSON.stringify({ method }),
      }),
    onSuccess: () => invalidateAll(qc),
  });
}

/** One line describing where a seller is paid, for headers and summaries. */
export function payoutLabel(setup: MoneySetup | undefined | null): string | null {
  if (!setup?.method) return null;
  if (setup.method === "bank" && setup.bank) {
    return `${setup.bank.bank_name} •••• ${setup.bank.account_last4} (USD)`;
  }
  if (setup.method === "wallet" && setup.wallet) {
    const a = setup.wallet.wallet_address;
    return `Wallet ${a.slice(0, 6)}…${a.slice(-4)} (USDC)`;
  }
  return null;
}
