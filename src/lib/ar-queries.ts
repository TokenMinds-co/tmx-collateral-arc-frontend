// Operational data layer for the AR financing platform.
// All reads + writes go through the browser Supabase client (anon key + permissive RLS,
// demo-grade). React Query handles caching and cross-portal sync via invalidation.

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Database } from "@/integrations/supabase/types";
import {
  type ARStage,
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
      const [{ data: escrow }, { data: txs }, { data: merchant }, { data: positions }, { data: events }] =
        await Promise.all([
          supabase.from("escrows").select("*").eq("ar_id", ar.id).maybeSingle(),
          supabase.from("transactions").select("*").eq("ar_id", ar.id).order("created_at", { ascending: false }),
          supabase.from("app_users").select("*").eq("id", ar.merchant_id).maybeSingle(),
          supabase.from("financing_positions").select("*").eq("ar_id", ar.id),
          supabase.from("stage_events").select("*").eq("ar_id", ar.id).order("created_at", { ascending: true }),
        ]);
      return { ar, escrow: escrow ?? null, transactions: txs ?? [], merchant: merchant ?? null, positions: positions ?? [], events: events ?? [] };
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
      const { data, error } = await supabase
        .from("transactions")
        .select("*")
        .eq("tx_number", txNumber)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });
}

export function useEscrowList() {
  return useQuery({
    queryKey: ["escrows"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("escrows")
        .select("*, accounts_receivable(ar_number, buyer_name, merchant_id)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data ?? [];
    },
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
      return data;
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
  qc.invalidateQueries({ queryKey: ["escrows"] });
  qc.invalidateQueries({ queryKey: ["escrow"] });
  qc.invalidateQueries({ queryKey: ["wallet"] });
}

async function advanceStage(arId: string, fromStage: ARStage, toStage: ARStage, note?: string) {
  await supabase.from("accounts_receivable").update({ current_stage: toStage }).eq("id", arId);
  await supabase.from("stage_events").insert({
    ar_id: arId,
    from_stage: fromStage,
    to_stage: toStage,
    actor_role: "financier",
    note: note ?? null,
  });
}

export function useApproveAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await advanceStage(arId, "Under Review", "Approved");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useStartReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await advanceStage(arId, "Submitted", "Under Review");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useRejectAR() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, currentStage }: { arId: string; currentStage: ARStage }) => {
      await advanceStage(arId, currentStage, "Closed", "Rejected by financier");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export interface CreateEscrowInput {
  arId: string;
  stablecoin: string;
  network: string;
  apr: number;
  maturityDate: string; // ISO date
  amount: number;
}

export function useCreateEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateEscrowInput) => {
      const escrowNumber = nextNumber("ESC");
      const wallet = fakeWalletAddress();
      const { error: eErr } = await supabase.from("escrows").insert({
        escrow_number: escrowNumber,
        ar_id: input.arId,
        wallet_address: wallet,
        stablecoin: input.stablecoin,
        network: input.network,
        escrow_status: "Created",
        buyer_funded_amount: 0,
        financed_amount: 0,
        maturity_date: input.maturityDate,
      });
      if (eErr) throw eErr;
      await supabase.from("accounts_receivable").update({ apr: input.apr }).eq("id", input.arId);
      await advanceStage(input.arId, "Approved", "Escrow Created", `Escrow ${escrowNumber} deployed at ${wallet}`);
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useShareEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ arId, escrowId }: { arId: string; escrowId: string }) => {
      await supabase
        .from("escrows")
        .update({ escrow_status: "Shared", shared_with_buyer_at: new Date().toISOString() })
        .eq("id", escrowId);
      await advanceStage(arId, "Escrow Created", "Escrow Shared With Buyer", "Payment instructions sent to buyer");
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
      const txHash = fakeTxHash();
      await supabase
        .from("escrows")
        .update({
          escrow_status: "Funded",
          buyer_funded_amount: amount,
          buyer_funded_at: new Date().toISOString(),
        })
        .eq("id", escrowId);
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: txHash,
        ar_id: arId,
        escrow_id: escrowId,
        tx_type: "Escrow Funded by Buyer",
        amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: "0xBuyer",
        to_address: escrowWallet,
      });
      await advanceStage(arId, "Escrow Shared With Buyer", "Buyer Funded Escrow", "Buyer payment confirmed on-chain");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useSendFinancing() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      arId, escrowId, merchantId, amount, apr,
    }: { arId: string; escrowId: string; merchantId: string; amount: number; apr: number }) => {
      // Wallets
      const [{ data: financierWallet }, { data: merchantWallet }] = await Promise.all([
        supabase.from("wallets").select("*").eq("user_id", DEMO_FINANCIER_ID).maybeSingle(),
        supabase.from("wallets").select("*").eq("user_id", merchantId).maybeSingle(),
      ]);
      if (financierWallet) {
        await supabase
          .from("wallets")
          .update({ balance: Number(financierWallet.balance) - amount })
          .eq("id", financierWallet.id);
      }
      if (merchantWallet) {
        await supabase
          .from("wallets")
          .update({ balance: Number(merchantWallet.balance) + amount })
          .eq("id", merchantWallet.id);
      }
      // Financing position
      await supabase.from("financing_positions").insert({
        position_number: nextNumber("POS"),
        ar_id: arId,
        financier_id: DEMO_FINANCIER_ID,
        principal_amount: amount,
        apr,
        financing_status: "Active",
      });
      // Escrow update
      await supabase
        .from("escrows")
        .update({ escrow_status: "Financed", financed_amount: amount })
        .eq("id", escrowId);
      // Transaction
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        ar_id: arId,
        escrow_id: escrowId,
        tx_type: "Financing Sent to Merchant",
        amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: financierWallet?.wallet_address ?? "0xFinancier",
        to_address: merchantWallet?.wallet_address ?? "0xMerchant",
      });
      await advanceStage(arId, "Buyer Funded Escrow", "Financing Sent To Merchant", "Capital transferred to merchant");
      // Auto-progress to awaiting shipment (sent → awaiting are tightly coupled)
      await advanceStage(arId, "Financing Sent To Merchant", "Awaiting Shipment Completion", "Merchant notified; awaiting fulfillment");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useReleaseEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({
      arId, escrowId, escrowWallet, amount,
    }: { arId: string; escrowId: string; escrowWallet: string; amount: number }) => {
      await supabase
        .from("escrows")
        .update({ escrow_status: "Released", released_at: new Date().toISOString() })
        .eq("id", escrowId);
      await supabase.from("transactions").insert({
        tx_number: nextNumber("TX"),
        tx_hash: fakeTxHash(),
        ar_id: arId,
        escrow_id: escrowId,
        tx_type: "Escrow Released",
        amount,
        status: "Confirmed",
        block_number: fakeBlockNumber(),
        network: "Polygon",
        from_address: escrowWallet,
        to_address: "0xFinancier",
      });
      await supabase
        .from("financing_positions")
        .update({ financing_status: "Settled", closed_at: new Date().toISOString() })
        .eq("ar_id", arId);
      await advanceStage(arId, "Awaiting Shipment Completion", "Escrow Released", "Settlement finalized on-chain");
    },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useClosePosition() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => {
      await supabase
        .from("financing_positions")
        .update({ financing_status: "Closed" })
        .eq("ar_id", arId);
      await advanceStage(arId, "Escrow Released", "Closed", "Position archived");
    },
    onSuccess: () => invalidateAll(qc),
  });
}
