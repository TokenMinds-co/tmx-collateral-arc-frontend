// Operational data layer for the verified receivables financing platform.
// Reads + writes go through the browser Supabase client (anon key + permissive RLS,
// demo-grade). React Query handles caching and cross-portal sync via invalidation.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  type ARStage,
  type SettlementMethod,
  fakeBlockNumber,
  fakeTxHash,
  fakeWalletAddress,
  nextNumber,
  DEMO_FINANCIER_ID,
} from "./lifecycle";

export type ARRow = Database["public"]["Tables"]["accounts_receivable"]["Row"];
export type EscrowRow = Database["public"]["Tables"]["escrows"]["Row"];
export type TxRow = Database["public"]["Tables"]["transactions"]["Row"];
export type WalletRow = Database["public"]["Tables"]["wallets"]["Row"];
export type UserRow = Database["public"]["Tables"]["app_users"]["Row"];
export type PositionRow = Database["public"]["Tables"]["financing_positions"]["Row"];
export type SettlementConfigRow = Database["public"]["Tables"]["settlement_config"]["Row"];
export type BuyerConfirmationRow = Database["public"]["Tables"]["buyer_confirmations"]["Row"];
export type ReceivableAssignmentRow = Database["public"]["Tables"]["receivable_assignments"]["Row"];

// ---------- Queries ----------

export function useARList(merchantId?: string) {
  return useQuery({
    queryKey: ["ar-list", merchantId ?? "all"],
    queryFn: async () => {
      let q = supabase.from("accounts_receivable").select("*").order("created_at", { ascending: false });
      if (merchantId) q = q.eq("merchant_id", merchantId);
      const { data, error } = await q;
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useAR(arNumber: string) {
  return useQuery({
    queryKey: ["ar", arNumber],
    queryFn: async () => {
      const { data: ar, error } = await supabase
        .from("accounts_receivable")
        .select("*")
        .eq("ar_number", arNumber)
        .maybeSingle();
      if (error) throw error;
      if (!ar) return null;
      const [
        { data: escrow },
        { data: txs },
        { data: merchant },
        { data: positions },
        { data: events },
        { data: settlement },
        { data: confirmation },
        { data: assignment },
      ] = await Promise.all([
        supabase.from("escrows").select("*").eq("ar_id", ar.id).maybeSingle(),
        supabase.from("transactions").select("*").eq("ar_id", ar.id).order("created_at", { ascending: false }),
        supabase.from("app_users").select("*").eq("id", ar.merchant_id).maybeSingle(),
        supabase.from("financing_positions").select("*").eq("ar_id", ar.id),
        supabase.from("stage_events").select("*").eq("ar_id", ar.id).order("created_at", { ascending: true }),
        supabase.from("settlement_config").select("*").eq("ar_id", ar.id).maybeSingle(),
        supabase.from("buyer_confirmations").select("*").eq("ar_id", ar.id).order("created_at", { ascending: false }).maybeSingle(),
        supabase.from("receivable_assignments").select("*").eq("ar_id", ar.id).order("created_at", { ascending: false }).maybeSingle(),
      ]);
      return {
        ar,
        escrow: escrow ?? null,
        transactions: txs ?? [],
        merchant: merchant ?? null,
        positions: positions ?? [],
        events: events ?? [],
        settlement: settlement ?? null,
        confirmation: confirmation ?? null,
        assignment: assignment ?? null,
      };
    },
  });
}

export function useTransactionList() {
  return useQuery({
    queryKey: ["transactions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useTransaction(txNumber: string) {
  return useQuery({
    queryKey: ["transaction", txNumber],
    queryFn: async () => {
      const { data: tx, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("tx_number", txNumber)
        .maybeSingle();
      if (error) throw error;
      if (!tx) return null;
      const [{ data: ar }, { data: escrow }, { data: position }, { data: merchant }] = await Promise.all([
        tx.ar_id
          ? supabase.from("accounts_receivable").select("*").eq("id", tx.ar_id).maybeSingle()
          : Promise.resolve({ data: null as any }),
        tx.escrow_id
          ? supabase.from("escrows").select("*").eq("id", tx.escrow_id).maybeSingle()
          : Promise.resolve({ data: null as any }),
        tx.ar_id
          ? supabase.from("financing_positions").select("*").eq("ar_id", tx.ar_id).maybeSingle()
          : Promise.resolve({ data: null as any }),
        Promise.resolve({ data: null as any }),
      ]);
      const merchantId = ar?.merchant_id;
      const merchantRow = merchantId
        ? (await supabase.from("app_users").select("*").eq("id", merchantId).maybeSingle()).data
        : null;
      return { ...tx, ar, escrow, position, merchant: merchantRow ?? merchant };
    },
  });
}

export function useTransactionsForMerchant(merchantId?: string) {
  return useQuery({
    queryKey: ["transactions-merchant", merchantId ?? "none"],
    queryFn: async () => {
      if (!merchantId) return [];
      const [{ data: ars }, { data: wallet }] = await Promise.all([
        supabase
          .from("accounts_receivable")
          .select("id, ar_number, buyer_name, merchant_id")
          .eq("merchant_id", merchantId),
        supabase.from("wallets").select("wallet_address").eq("user_id", merchantId).maybeSingle(),
      ]);
      const arIds = (ars ?? []).map(a => a.id);
      const walletAddr = wallet?.wallet_address ?? null;
      const merged = new Map<string, TxRow>();
      if (arIds.length > 0) {
        const { data } = await supabase.from("transactions").select("*").in("ar_id", arIds);
        for (const t of data ?? []) merged.set(t.id, t);
      }
      if (walletAddr) {
        const { data } = await supabase
          .from("transactions")
          .select("*")
          .or(`from_address.eq.${walletAddr},to_address.eq.${walletAddr}`);
        for (const t of data ?? []) merged.set(t.id, t);
      }
      const byId = new Map((ars ?? []).map(a => [a.id, a]));
      return Array.from(merged.values())
        .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        .map(t => ({ ...t, ar: t.ar_id ? byId.get(t.ar_id) ?? null : null }));
    },
    enabled: !!merchantId,
  });
}

export function useEscrowList() {
  return useQuery({
    queryKey: ["escrows"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escrows")
        .select("*, accounts_receivable(ar_number, buyer_name, merchant_id, financing_amount, invoice_amount, apr, due_date)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function useEscrowsForMerchant(merchantId?: string) {
  return useQuery({
    queryKey: ["escrows-merchant", merchantId ?? "none"],
    queryFn: async () => {
      if (!merchantId) return [];
      const { data: ars } = await supabase
        .from("accounts_receivable")
        .select("id, ar_number, buyer_name, financing_amount, invoice_amount, current_stage")
        .eq("merchant_id", merchantId);
      const arIds = (ars ?? []).map(a => a.id);
      if (arIds.length === 0) return [];
      const { data: escrows, error } = await supabase
        .from("escrows")
        .select("*")
        .in("ar_id", arIds)
        .order("created_at", { ascending: false });
      if (error) throw error;
      const byId = new Map((ars ?? []).map(a => [a.id, a]));
      return (escrows ?? []).map(e => ({ ...e, ar: byId.get(e.ar_id) ?? null }));
    },
    enabled: !!merchantId,
  });
}

export function useEscrow(escrowNumber: string) {
  return useQuery({
    queryKey: ["escrow", escrowNumber],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escrows")
        .select("*, accounts_receivable(*)")
        .eq("escrow_number", escrowNumber)
        .maybeSingle();
      if (error) throw error;
      if (!data) return null;
      const { data: txs } = await supabase
        .from("transactions")
        .select("*")
        .eq("escrow_id", data.id)
        .order("created_at", { ascending: false });
      const { data: merchant } = data.accounts_receivable?.merchant_id
        ? await supabase.from("app_users").select("*").eq("id", data.accounts_receivable.merchant_id).maybeSingle()
        : { data: null as any };
      return { ...data, transactions: txs ?? [], merchant };
    },
  });
}

export function useWallet(userId: string) {
  return useQuery({
    queryKey: ["wallet", userId],
    queryFn: async () => {
      const { data, error } = await supabase.from("wallets").select("*").eq("user_id", userId).maybeSingle();
      if (error) throw error;
      return data;
    },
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

async function advanceStage(arId: string, fromStage: string, toStage: ARStage, note?: string) {
  await supabase.from("accounts_receivable").update({ current_stage: toStage }).eq("id", arId);
  await supabase.from("stage_events").insert({
    ar_id: arId,
    from_stage: fromStage as any,
    to_stage: toStage as any,
    actor_role: "financier",
    note: note ?? null,
  });
}

async function chainDelay(min = 4000, max = 7000) {
  await new Promise((r) => setTimeout(r, min + Math.floor(Math.random() * (max - min))));
}

export function useStartReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => { await advanceStage(arId, "Submitted", "Review Pending", "Review opened"); },
    onSuccess: () => invalidateAll(qc),
  });
}

// Submitted → Review Pending (pass) OR Submitted → Buyer Not Verified (fail)
export function useRunBuyerVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, currentStage, passed }: { arId: string; currentStage: string; passed: boolean }) => {
      await chainDelay(2000, 3500);
      const target: ARStage = passed ? "Review Pending" : "Buyer Not Verified";
      const note = passed
        ? "Buyer, invoice, shipment, documents verified via external sources."
        : "External verification incomplete — missing or failed checks.";
      await advanceStage(arId, currentStage, target, note);
    },
    onSuccess: () => invalidateAll(qc),
  });
}

// Buyer Not Verified → Review Pending (manual override / simulation)
export function useSimulateBuyerVerified() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await chainDelay(1200, 2200);
      await advanceStage(arId, "Buyer Not Verified", "Review Pending", "Buyer verification completed (simulated)");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRunVerification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await chainDelay(2500, 4500);
      await advanceStage(arId, "Under Review", "Verified", "Trade data, invoice, shipment and buyer cross-checked");
    },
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
    mutationFn: async (input: RecordBuyerConfirmationInput) => {
      await supabase.from("buyer_confirmations").insert({
        ar_id: input.arId,
        buyer_name: input.buyerName,
        confirmation_status: input.dispute ? "Disputed" : "Confirmed",
        confirmed_amount: input.confirmedAmount,
        confirmed_due_date: input.confirmedDueDate,
        dispute_status: input.dispute ? "Open" : "None",
        repayment_acknowledged: input.acknowledged,
        confirmed_at: new Date().toISOString(),
      });
      if (!input.dispute) {
        await advanceStage(input.arId, "Verified", "Buyer Confirmed", "Buyer confirmed invoice and repayment instruction");
      }
    },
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
    mutationFn: async (input: RecordAssignmentInput) => {
      await supabase.from("receivable_assignments").insert({
        ar_id: input.arId,
        assignment_type: input.assignmentType,
        assignment_status: "Active",
        notice_sent: input.noticeSent,
        buyer_acknowledged: input.buyerAcknowledged,
        repayment_rights_status: input.buyerAcknowledged ? "Acknowledged" : "Pending",
        assigned_at: new Date().toISOString(),
      });
      await advanceStage(input.arId, "Buyer Confirmed", "Receivable Assigned", `${input.assignmentType} recorded`);
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useApproveAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: string | { arId: string; fromStage?: string }) => {
      const arId = typeof input === "string" ? input : input.arId;
      const fromStage = typeof input === "string" ? "Under Review" : (input.fromStage ?? "Under Review");
      await advanceStage(arId, fromStage, "Approved", "Financing approved");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRejectAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, currentStage, reason }: { arId: string; currentStage: string; reason?: string }) => {
      await advanceStage(arId, currentStage, "Rejected", reason ? `Rejected: ${reason}` : "Rejected by financier");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRequestDetails() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, currentStage, note }: { arId: string; currentStage: string; note?: string }) => {
      await advanceStage(arId, currentStage, "Details Requested", note ? `Details requested: ${note}` : "Additional details requested from merchant");
    },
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
    mutationFn: async (input: ApproveAndCreateRouteInput) => {
      await advanceStage(input.arId, input.fromStage, "Approved", "Financing approved");
      await chainDelay(2500, 4500);

      const settlementWallet = fakeWalletAddress();
      const buyerWallet = fakeWalletAddress();
      const instruction = `Send ${input.financingAmount} USDC to ${settlementWallet} on or before ${input.dueDate}. Reference: ${input.arNumber}.`;
      const noa = `NOTICE OF ASSIGNMENT — Receivable ${input.arNumber}. The merchant has assigned all rights to payment under this receivable to TMX Capital. All payments must be remitted to the address above on or before ${input.dueDate}.`;

      let escrowId: string | null = null;
      if (input.settlementMethod === "escrow") {
        const { data: esc } = await supabase.from("escrows").insert({
          escrow_number: nextNumber("ESC"),
          ar_id: input.arId,
          wallet_address: settlementWallet,
          stablecoin: "USDC",
          network: "Polygon",
          escrow_status: "Created",
          buyer_funded_amount: 0,
          financed_amount: 0,
          maturity_date: input.dueDate,
        }).select().single();
        escrowId = esc?.id ?? null;
      }

      await supabase.from("settlement_config").insert({
        ar_id: input.arId,
        settlement_method: input.settlementMethod,
        settlement_wallet: settlementWallet,
        repayment_account: buyerWallet,
        buyer_payment_instruction: instruction,
        notice_of_assignment: noa,
        buyer_email: input.buyerEmail,
        assignment_status: "Linked",
        repayment_status: "Pending",
        settlement_status: input.settlementMethod === "escrow" ? "Escrow Created" : "Routing Active",
        due_date: input.dueDate,
        routing_rules: "Sweep to financier on receipt; residual to merchant.",
      });

      await supabase.from("accounts_receivable")
        .update({ financing_amount: input.financingAmount, apr: input.apr, due_date: input.dueDate })
        .eq("id", input.arId);

      await advanceStage(input.arId, "Approved", "Payment Route Ready", "Payment route created automatically");
      return { settlementWallet, escrowId };
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSendBuyerNotice() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await chainDelay(1800, 3000);
      await supabase.from("settlement_config")
        .update({ notice_sent_at: new Date().toISOString() })
        .eq("ar_id", arId);
      await advanceStage(arId, "Payment Route Ready", "Notice Sent", "Buyer notice and payment instructions sent");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useBuyerAcknowledge() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await supabase.from("settlement_config")
        .update({ buyer_acknowledged_at: new Date().toISOString(), assignment_status: "Acknowledged" })
        .eq("ar_id", arId);
      await advanceStage(arId, "Notice Sent", "Buyer Acknowledged", "Buyer acknowledged receivable and repayment destination");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useBuyerDispute() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, reason, fromStage }: { arId: string; reason?: string; fromStage?: string }) => {
      await supabase.from("settlement_config")
        .update({ buyer_dispute_reason: reason ?? "Buyer disputed" })
        .eq("ar_id", arId);
      await advanceStage(arId, fromStage ?? "Payment Route Ready", "Buyer Dispute", reason ? `Buyer dispute: ${reason}` : "Buyer raised a dispute");
    },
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
    mutationFn: async (input: PaymentRoutingInput) => {
      await chainDelay(3500, 6000);
      await supabase.from("settlement_config").insert({
        ar_id: input.arId,
        settlement_method: "payment_routing",
        settlement_wallet: input.settlementWallet,
        repayment_account: input.repaymentAccount,
        buyer_payment_instruction: input.buyerPaymentInstruction,
        assignment_status: "Linked",
        repayment_status: "Pending",
        settlement_status: "Routing Active",
        due_date: input.dueDate,
        routing_rules: input.routingRules,
      });
      await advanceStage(input.arId, "Approved", "Settlement Setup", "Payment routing instruction created");
    },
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
    mutationFn: async (input: EscrowSettlementInput) => {
      await chainDelay(5000, 8000);
      const escrowNumber = nextNumber("ESC");
      const wallet = fakeWalletAddress();
      const { error: eErr, data: esc } = await supabase.from("escrows").insert({
        escrow_number: escrowNumber,
        ar_id: input.arId,
        wallet_address: wallet,
        stablecoin: input.stablecoin,
        network: input.network,
        escrow_status: "Created",
        buyer_funded_amount: 0,
        financed_amount: 0,
        maturity_date: input.maturityDate,
      }).select().single();
      if (eErr) throw eErr;
      await supabase.from("settlement_config").insert({
        ar_id: input.arId,
        settlement_method: "escrow",
        settlement_wallet: wallet,
        assignment_status: "Linked",
        repayment_status: "Pending",
        settlement_status: "Escrow Created",
        due_date: input.maturityDate,
      });
      await supabase.from("accounts_receivable").update({ apr: input.apr }).eq("id", input.arId);
      await advanceStage(input.arId, "Approved", "Settlement Setup", `Escrow ${escrowNumber} deployed at ${wallet}`);
      return esc;
    },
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
}

export function useSendFinancing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: SendFinancingInput & { fromStage?: string }) => {
      await chainDelay(6000, 9000);
      const [{ data: financierWallet }, { data: merchantWallet }] = await Promise.all([
        supabase.from("wallets").select("*").eq("user_id", DEMO_FINANCIER_ID).maybeSingle(),
        supabase.from("wallets").select("*").eq("user_id", input.merchantId).maybeSingle(),
      ]);
      if (financierWallet) {
        await supabase.from("wallets")
          .update({ balance: Number(financierWallet.balance) - input.amount })
          .eq("id", financierWallet.id);
      }
      if (merchantWallet) {
        await supabase.from("wallets")
          .update({ balance: Number(merchantWallet.balance) + input.amount })
          .eq("id", merchantWallet.id);
      }
      await supabase.from("financing_positions").insert({
        position_number: nextNumber("POS"),
        ar_id: input.arId,
        financier_id: DEMO_FINANCIER_ID,
        principal_amount: input.amount,
        apr: input.apr,
        financing_status: "Active",
      });
      if (input.escrowId) {
        await supabase.from("escrows")
          .update({ escrow_status: "Financed", financed_amount: input.amount })
          .eq("id", input.escrowId);
      }
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        ar_id: input.arId,
        escrow_id: input.escrowId ?? null,
        tx_type: "Financing Sent to Merchant",
        amount: input.amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: financierWallet?.wallet_address ?? "0xFinancier",
        to_address: merchantWallet?.wallet_address ?? "0xMerchant",
      });
      await supabase.from("settlement_config")
        .update({ repayment_status: "Awaiting Repayment" })
        .eq("ar_id", input.arId);
      await advanceStage(input.arId, input.fromStage ?? "Buyer Acknowledged", "Financing Sent", "Capital transferred to merchant · awaiting buyer repayment");
    },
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
    mutationFn: async (input: RecordRepaymentInput) => {
      await chainDelay(4000, 7000);
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        ar_id: input.arId,
        tx_type: "Buyer Repayment Received",
        amount: input.amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: "0xBuyer",
        to_address: input.settlementWallet,
      });
      await supabase.from("settlement_config")
        .update({ repayment_status: "Received", settlement_status: "Awaiting Distribution" })
        .eq("ar_id", input.arId);
      await advanceStage(input.arId, "Awaiting Repayment", "Settlement Completed", "Buyer repayment received");
    },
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
    mutationFn: async (input: ReleaseEscrowInput) => {
      await chainDelay(5000, 8000);
      await supabase.from("escrows")
        .update({ escrow_status: "Released", released_at: new Date().toISOString() })
        .eq("id", input.escrowId);
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        ar_id: input.arId,
        escrow_id: input.escrowId,
        tx_type: "Escrow Released",
        amount: input.amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: input.escrowWallet,
        to_address: "0xFinancier",
      });
      await supabase.from("settlement_config")
        .update({ repayment_status: "Received", settlement_status: "Awaiting Distribution" })
        .eq("ar_id", input.arId);
      await advanceStage(input.arId, "Awaiting Repayment", "Settlement Completed", "Escrow released on-chain");
    },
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
}

export function useDistributeSettlement() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: DistributeSettlementInput) => {
      await chainDelay(3000, 5500);
      const [{ data: financierWallet }, { data: merchantWallet }] = await Promise.all([
        supabase.from("wallets").select("*").eq("user_id", DEMO_FINANCIER_ID).maybeSingle(),
        supabase.from("wallets").select("*").eq("user_id", input.merchantId).maybeSingle(),
      ]);
      const finCredit = input.financierPrincipal + input.financierInterest;
      if (financierWallet) {
        await supabase.from("wallets")
          .update({ balance: Number(financierWallet.balance) + finCredit })
          .eq("id", financierWallet.id);
      }
      if (merchantWallet && input.merchantResidual > 0) {
        await supabase.from("wallets")
          .update({ balance: Number(merchantWallet.balance) + input.merchantResidual })
          .eq("id", merchantWallet.id);
      }
      const inserts = [
        {
          tx_number: nextNumber("TX"), tx_hash: fakeTxHash(), ar_id: input.arId,
          tx_type: "Financier Settlement", amount: finCredit, status: "Confirmed",
          block_number: fakeBlockNumber(), network: "Polygon",
          from_address: input.settlementWallet, to_address: financierWallet?.wallet_address ?? "0xFinancier",
        },
      ];
      if (input.merchantResidual > 0) inserts.push({
        tx_number: nextNumber("TX"), tx_hash: fakeTxHash(), ar_id: input.arId,
        tx_type: "Merchant Residual Payout", amount: input.merchantResidual, status: "Confirmed",
        block_number: fakeBlockNumber(), network: "Polygon",
        from_address: input.settlementWallet, to_address: merchantWallet?.wallet_address ?? "0xMerchant",
      });
      if (input.fee > 0) inserts.push({
        tx_number: nextNumber("TX"), tx_hash: fakeTxHash(), ar_id: input.arId,
        tx_type: "Platform Fee", amount: input.fee, status: "Confirmed",
        block_number: fakeBlockNumber(), network: "Polygon",
        from_address: input.settlementWallet, to_address: "0xTreasury",
      });
      await supabase.from("transactions").insert(inserts);
      await supabase.from("financing_positions")
        .update({ financing_status: "Settled", closed_at: new Date().toISOString() })
        .eq("ar_id", input.arId);
      await supabase.from("settlement_config")
        .update({ settlement_status: "Distributed" })
        .eq("ar_id", input.arId);
      await advanceStage(input.arId, "Settlement Completed", "Closed", "Settlement distributed, lifecycle closed");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Merchant: create AR ----------

export interface CreateARInput {
  merchantId: string;
  buyerName: string;
  buyerWallet?: string;
  invoiceAmount: number;
  financingAmount: number;
  apr?: number;
  dueDate: string;
  riskScore?: number;
}

export function useCreateAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateARInput) => {
      const arNumber = nextNumber("AR");
      const { data: inserted, error } = await supabase
        .from("accounts_receivable")
        .insert({
          ar_number: arNumber,
          merchant_id: input.merchantId,
          buyer_name: input.buyerName,
          buyer_wallet: input.buyerWallet ?? null,
          invoice_amount: input.invoiceAmount,
          financing_amount: input.financingAmount,
          apr: input.apr ?? 9.5,
          due_date: input.dueDate,
          risk_score: input.riskScore ?? 72,
          current_stage: "Submitted",
        })
        .select()
        .single();
      if (error) throw error;
      await supabase.from("stage_events").insert({
        ar_id: inserted!.id,
        from_stage: null,
        to_stage: "Submitted",
        actor_role: "merchant",
        note: "Receivable submitted by merchant",
      });
      return inserted;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Positions ----------

export function usePositionList() {
  return useQuery({
    queryKey: ["positions"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("financing_positions")
        .select("*, accounts_receivable(*)")
        .order("sent_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
  });
}

export function usePosition(positionNumber: string) {
  return useQuery({
    queryKey: ["position", positionNumber],
    queryFn: async () => {
      const { data: pos, error } = await supabase
        .from("financing_positions")
        .select("*, accounts_receivable(*)")
        .eq("position_number", positionNumber)
        .maybeSingle();
      if (error) throw error;
      if (!pos) return null;
      const arId = pos.ar_id;
      const [{ data: escrow }, { data: txs }, { data: events }] = await Promise.all([
        supabase.from("escrows").select("*").eq("ar_id", arId).maybeSingle(),
        supabase.from("transactions").select("*").eq("ar_id", arId).order("created_at", { ascending: false }),
        supabase.from("stage_events").select("*").eq("ar_id", arId).order("created_at", { ascending: true }),
      ]);
      return { ...pos, escrow, transactions: txs ?? [], events: events ?? [] };
    },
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
    mutationFn: async (input: WalletActionInput) => {
      await chainDelay(3000, 6000);
      const { data: wallet } = await supabase
        .from("wallets").select("*").eq("user_id", input.userId).maybeSingle();
      if (wallet) {
        const delta = input.action === "Yield Deposit" ? 0 : -input.amount;
        await supabase.from("wallets")
          .update({ balance: Number(wallet.balance) + delta })
          .eq("id", wallet.id);
      }
      const { data: tx, error } = await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        tx_type: input.action,
        amount: input.amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: input.network ?? wallet?.network ?? "Polygon",
        from_address: wallet?.wallet_address ?? fakeWalletAddress(),
        to_address: input.toAddress ?? fakeWalletAddress(),
      }).select().single();
      if (error) throw error;
      return tx;
    },
    onSuccess: () => invalidateAll(qc),
  });
}

// ---------- Legacy escrow helpers (kept for backwards-compat with old in-flight ARs) ----------
// These let older demo records still progress through the legacy stages.

export function useShareEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, escrowId }: { arId: string; escrowId: string }) => {
      await supabase.from("escrows")
        .update({ escrow_status: "Shared", shared_with_buyer_at: new Date().toISOString() })
        .eq("id", escrowId);
      await advanceStage(arId, "Escrow Created", "Settlement Setup", "Escrow shared with buyer");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSimulateBuyerFunding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      arId, escrowId, escrowWallet, amount,
    }: { arId: string; escrowId: string; escrowWallet: string; amount: number }) => {
      await chainDelay(5000, 9000);
      await supabase.from("escrows").update({
        escrow_status: "Funded", buyer_funded_amount: amount, buyer_funded_at: new Date().toISOString(),
      }).eq("id", escrowId);
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"), tx_hash: fakeTxHash(), ar_id: arId, escrow_id: escrowId,
        tx_type: "Escrow Funded by Buyer", amount, status: "Confirmed",
        block_number: fakeBlockNumber(), network: "Polygon",
        from_address: "0xBuyer", to_address: escrowWallet,
      });
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useClosePosition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await supabase.from("financing_positions")
        .update({ financing_status: "Closed" })
        .eq("ar_id", arId);
      await advanceStage(arId, "Settlement Completed", "Closed", "Position archived");
    },
    onSuccess: () => invalidateAll(qc),
  });
}
