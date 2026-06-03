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
  invoice_amount: number;
  financing_amount: number;
  apr: number;
  due_date: string;
  risk_score: number;
  current_stage: string;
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
  dueDate: string;
  riskScore?: number;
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
          apr: input.apr ?? 9.5,
          dueDate: input.dueDate,
          riskScore: input.riskScore ?? 72,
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
