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

// Transactions filtered to the ARs owned by a merchant.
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

// Escrows scoped to one merchant (via AR join).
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
    mutationFn: async (arId: string) => { await advanceStage(arId, "Under Review", "Approved"); },
    onSuccess: () => invalidateAll(qc),
  });
}

export function useStartReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arId: string) => { await advanceStage(arId, "Submitted", "Under Review"); },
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
  maturityDate: string;
  amount: number;
}

// Simulate on-chain propagation delay for demo realism.
async function chainDelay(min = 4000, max = 7000) {
  await new Promise((r) => setTimeout(r, min + Math.floor(Math.random() * (max - min))));
}

export function useCreateEscrow() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (input: CreateEscrowInput) => {
      await chainDelay(5000, 8000);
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
      // Simulate on-chain propagation delay (5–9s) for realism
      const delay = 5000 + Math.floor(Math.random() * 4000);
      await new Promise((r) => setTimeout(r, delay));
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
      await chainDelay(5000, 9000);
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

// Trigger the public webhook (same effect as simulate, but via HTTP — proves the integration path).
export function useWebhookBuyerFunding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ escrowNumber, amount }: { escrowNumber: string; amount: number }) => {
      const res = await fetch("/api/public/escrow-funded", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ escrow_number: escrowNumber, amount }),
      });
      if (!res.ok) throw new Error(`Webhook failed: ${res.status} ${await res.text()}`);
      return res.json();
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
      await chainDelay(6000, 9000);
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
      await supabase.from("financing_positions").insert({
        position_number: nextNumber("POS"),
        ar_id: arId,
        financier_id: DEMO_FINANCIER_ID,
        principal_amount: amount,
        apr,
        financing_status: "Active",
      });
      await supabase
        .from("escrows")
        .update({ escrow_status: "Financed", financed_amount: amount })
        .eq("id", escrowId);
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
      await chainDelay(5000, 8000);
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
