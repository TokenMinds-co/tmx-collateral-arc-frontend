import { createFileRoute } from "@tanstack/react-router";
import { useCallback, useEffect, useState } from "react";
import {
  ExternalLink,
  Loader2,
  Wallet,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// ─── Constants ────────────────────────────────────────────────────────────────

const API_BASE =
  (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_API_URL) ||
  "http://localhost:8000";

/** Polygon Mainnet */
const POLYGON_CHAIN_ID = "0x89";
const POLYGON_CHAIN_PARAMS = {
  chainId: POLYGON_CHAIN_ID,
  chainName: "Polygon Mainnet",
  nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
  rpcUrls: ["https://polygon-rpc.com"],
  blockExplorerUrls: ["https://polygonscan.com"],
};

/** USDC on Polygon — 6 decimals */
const USDC_ADDRESS = "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359";
const USDC_DECIMALS = 6;
const POLYGONSCAN_TX = "https://polygonscan.com/tx/";

// ─── Types ────────────────────────────────────────────────────────────────────

type PaymentTx = {
  tx_hash: string;
  amount: number;
  from_address: string | null;
  created_at: string;
  status: string;
};

type PaymentDetails = {
  ar_number: string;
  buyer_name: string;
  invoice_amount: number;
  financing_amount: number;
  due_date: string;
  merchant_wallet: string | null;
  total_paid: number;
  remaining: number;
  transactions: PaymentTx[];
};

// ─── Route ────────────────────────────────────────────────────────────────────

export const Route = createFileRoute("/pay/$token")({
  component: BuyerPaymentPage,
});

// ─── Helpers ─────────────────────────────────────────────────────────────────

function pad32(hex: string): string {
  return hex.replace("0x", "").padStart(64, "0");
}

/** Encode ERC-20 transfer(address,uint256) calldata */
function encodeTransfer(to: string, amountInUnits: bigint): string {
  const selector = "a9059cbb";
  const toHex = pad32(to);
  const amountHex = pad32(amountInUnits.toString(16));
  return "0x" + selector + toHex + amountHex;
}

function fmt(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n);
}

function shortHash(h: string) {
  return `${h.slice(0, 10)}…${h.slice(-6)}`;
}

// ─── Component ────────────────────────────────────────────────────────────────

function BuyerPaymentPage() {
  const { token } = Route.useParams();

  const [details, setDetails] = useState<PaymentDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [walletAddress, setWalletAddress] = useState<string | null>(null);
  const [payAmount, setPayAmount] = useState("");
  const [paying, setPaying] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);
  const [lastTxHash, setLastTxHash] = useState<string | null>(null);

  // ── Fetch payment details ─────────────────────────────────────────────────

  const fetchDetails = useCallback(async () => {
    try {
      const res = await fetch(`${API_BASE}/api/public/pay/${token}`);
      if (res.status === 404) {
        setNotFound(true);
        return;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data: PaymentDetails = await res.json();
      setDetails(data);
      if (!payAmount)
        setPayAmount(String(data.remaining > 0 ? data.remaining : data.financing_amount));
    } catch {
      setNotFound(true);
    } finally {
      setLoading(false);
    }
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    fetchDetails();
  }, [fetchDetails]);

  // ── Wallet connection ─────────────────────────────────────────────────────

  async function connectWallet() {
    if (typeof window === "undefined" || !(window as any).ethereum) {
      alert("MetaMask or a Web3 wallet is required. Please install MetaMask and refresh.");
      return;
    }
    const eth = (window as any).ethereum;
    try {
      const accounts: string[] = await eth.request({ method: "eth_requestAccounts" });
      setWalletAddress(accounts[0] ?? null);
    } catch (e: any) {
      setPayError(e?.message ?? "Wallet connection cancelled");
    }
  }

  // ── Switch to Polygon ─────────────────────────────────────────────────────

  async function ensurePolygon(): Promise<boolean> {
    const eth = (window as any).ethereum;
    const chainId: string = await eth.request({ method: "eth_chainId" });
    if (chainId === POLYGON_CHAIN_ID) return true;
    try {
      await eth.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: POLYGON_CHAIN_ID }],
      });
      return true;
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        try {
          await eth.request({ method: "wallet_addEthereumChain", params: [POLYGON_CHAIN_PARAMS] });
          return true;
        } catch {
          setPayError("Failed to add Polygon network. Please add it manually in MetaMask.");
          return false;
        }
      }
      setPayError("Please switch your wallet to the Polygon network.");
      return false;
    }
  }

  // ── Send USDC payment ─────────────────────────────────────────────────────

  async function handlePay() {
    if (!details || !walletAddress) return;
    const merchantWallet = details.merchant_wallet;
    if (!merchantWallet) {
      setPayError("Merchant wallet address not configured. Contact support.");
      return;
    }

    const amountNum = Number(payAmount);
    if (!amountNum || amountNum <= 0) {
      setPayError("Enter a valid payment amount.");
      return;
    }
    if (amountNum > details.remaining + 0.01) {
      setPayError(`Amount exceeds remaining balance (${fmt(details.remaining)}).`);
      return;
    }

    setPayError(null);
    setPaying(true);

    try {
      const eth = (window as any).ethereum;
      if (!eth) throw new Error("No Web3 wallet found");

      const onPolygon = await ensurePolygon();
      if (!onPolygon) {
        setPaying(false);
        return;
      }

      // Convert to USDC units (6 decimals)
      const amountUnits = BigInt(Math.round(amountNum * 10 ** USDC_DECIMALS));
      const data = encodeTransfer(merchantWallet, amountUnits);

      const txHash: string = await eth.request({
        method: "eth_sendTransaction",
        params: [
          {
            from: walletAddress,
            to: USDC_ADDRESS,
            data,
            // Let wallet estimate gas
          },
        ],
      });

      setLastTxHash(txHash);

      // Record on backend
      await fetch(`${API_BASE}/api/public/pay/${token}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tx_hash: txHash, amount: amountNum, from_address: walletAddress }),
      });

      await fetchDetails();
    } catch (e: any) {
      // User rejected = code 4001
      if (e?.code === 4001) {
        setPayError("Transaction cancelled.");
      } else {
        setPayError(e?.message ?? "Transaction failed. Please try again.");
      }
    } finally {
      setPaying(false);
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center">
        <Loader2 className="size-7 animate-spin text-zinc-400" />
      </div>
    );
  }

  if (notFound || !details) {
    return (
      <div className="min-h-screen bg-[#f4f4f5] flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow p-10 max-w-sm w-full text-center">
          <AlertTriangle className="size-10 text-amber-500 mx-auto mb-4" />
          <h1 className="text-xl font-semibold mb-2">Link Not Found</h1>
          <p className="text-sm text-zinc-500">
            This payment link is invalid or has expired. Please contact your account manager.
          </p>
        </div>
      </div>
    );
  }

  const progress =
    details.financing_amount > 0
      ? Math.min(100, (details.total_paid / details.financing_amount) * 100)
      : 0;
  const isPaid = details.remaining <= 0.005;

  return (
    <div className="min-h-screen bg-[#f4f4f5] py-10 px-4">
      <div className="max-w-lg mx-auto space-y-5">
        {/* Header */}
        <div className="text-center mb-2">
          <div className="text-lg font-bold tracking-tight text-zinc-900">TMX Collateral</div>
          <div className="text-xs text-zinc-400 mt-0.5">Secure Buyer Payment Portal</div>
        </div>

        {/* AR details card */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
          <div className="text-[11px] uppercase tracking-wider text-zinc-400 font-semibold mb-1">
            Receivable
          </div>
          <div className="font-mono text-sm font-semibold text-zinc-800 mb-3">
            {details.ar_number}
          </div>
          <div className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
            <div>
              <div className="text-[11px] text-zinc-400">Buyer</div>
              <div className="font-medium text-zinc-800">{details.buyer_name}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Due date</div>
              <div className="font-medium text-zinc-800">{details.due_date}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Total financing</div>
              <div className="font-medium text-zinc-800">{fmt(details.financing_amount)}</div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400">Token / Network</div>
              <div className="font-medium text-zinc-800">USDC · Polygon</div>
            </div>
          </div>
        </div>

        {/* Progress */}
        <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
          <div className="flex items-center justify-between mb-3">
            <div className="text-sm font-semibold text-zinc-700">Repayment progress</div>
            <div className="text-xs text-zinc-400">{Math.round(progress)}% paid</div>
          </div>
          <div className="h-2.5 rounded-full bg-zinc-100 overflow-hidden mb-4">
            <div
              className={cn(
                "h-full rounded-full transition-all duration-500",
                isPaid ? "bg-emerald-500" : "bg-zinc-900",
              )}
              style={{ width: `${progress}%` }}
            />
          </div>
          <div className="grid grid-cols-3 gap-3 text-center">
            <div>
              <div className="text-[11px] text-zinc-400 mb-0.5">Total due</div>
              <div className="font-semibold text-zinc-800 text-sm">
                {fmt(details.financing_amount)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400 mb-0.5">Paid</div>
              <div className="font-semibold text-emerald-600 text-sm">
                {fmt(details.total_paid)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-zinc-400 mb-0.5">Remaining</div>
              <div
                className={cn(
                  "font-semibold text-sm",
                  isPaid ? "text-emerald-600" : "text-zinc-800",
                )}
              >
                {isPaid ? "Paid in full" : fmt(details.remaining)}
              </div>
            </div>
          </div>
        </div>

        {/* Payment history */}
        {details.transactions.length > 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6">
            <div className="text-sm font-semibold text-zinc-700 mb-3">Payment history</div>
            <div className="space-y-2">
              {details.transactions.map((tx) => (
                <div key={tx.tx_hash} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <CheckCircle2 className="size-3.5 text-emerald-500 shrink-0" />
                    <a
                      href={`${POLYGONSCAN_TX}${tx.tx_hash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-mono text-xs text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1 truncate"
                    >
                      {shortHash(tx.tx_hash)} <ExternalLink className="size-3 shrink-0" />
                    </a>
                  </div>
                  <div className="text-right shrink-0 ml-3">
                    <div className="font-semibold text-zinc-800">{fmt(tx.amount)}</div>
                    <div className="text-[10px] text-zinc-400">
                      {new Date(tx.created_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Last sent tx toast */}
        {lastTxHash && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-start gap-3">
            <CheckCircle2 className="size-5 text-emerald-600 shrink-0 mt-0.5" />
            <div className="text-sm">
              <div className="font-semibold text-emerald-800 mb-0.5">Payment sent</div>
              <a
                href={`${POLYGONSCAN_TX}${lastTxHash}`}
                target="_blank"
                rel="noopener noreferrer"
                className="font-mono text-xs text-emerald-700 hover:underline inline-flex items-center gap-1"
              >
                {shortHash(lastTxHash)} <ExternalLink className="size-3" />
              </a>
            </div>
          </div>
        )}

        {/* Payment action */}
        {!isPaid && (
          <div className="bg-white rounded-2xl shadow-sm border border-zinc-200 p-6 space-y-4">
            <div className="text-sm font-semibold text-zinc-700">Make a payment</div>

            {!walletAddress ? (
              <Button
                className="w-full bg-zinc-900 text-white hover:bg-zinc-800"
                onClick={connectWallet}
              >
                <Wallet className="size-4 mr-2" /> Connect Wallet
              </Button>
            ) : (
              <>
                <div className="flex items-center gap-2 text-xs text-zinc-500 bg-zinc-50 rounded-lg px-3 py-2">
                  <Wallet className="size-3.5 text-zinc-400 shrink-0" />
                  <span className="font-mono truncate">{walletAddress}</span>
                </div>

                <div>
                  <label className="text-xs text-zinc-500 block mb-1.5" htmlFor="pay-amount">
                    Amount (USD)
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400 text-sm">
                      $
                    </span>
                    <input
                      id="pay-amount"
                      type="number"
                      min="0.01"
                      step="0.01"
                      max={details.remaining}
                      value={payAmount}
                      onChange={(e) => setPayAmount(e.target.value)}
                      className="w-full border border-zinc-200 rounded-lg pl-7 pr-16 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-zinc-900/20"
                    />
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-zinc-400 hover:text-zinc-700"
                      onClick={() => setPayAmount(String(details.remaining))}
                    >
                      MAX
                    </button>
                  </div>
                  <p className="text-[11px] text-zinc-400 mt-1">
                    Pays in USDC on Polygon to merchant wallet ending{" "}
                    {details.merchant_wallet ? `…${details.merchant_wallet.slice(-6)}` : "—"}
                  </p>
                </div>

                {payError && (
                  <div className="flex items-start gap-2 text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                    <AlertTriangle className="size-3.5 shrink-0 mt-0.5" />
                    {payError}
                  </div>
                )}

                <Button
                  className="w-full bg-zinc-900 text-white hover:bg-zinc-800"
                  onClick={handlePay}
                  disabled={paying || !payAmount}
                >
                  {paying ? (
                    <>
                      <Loader2 className="size-4 mr-2 animate-spin" /> Sending…
                    </>
                  ) : (
                    <>Pay {payAmount ? fmt(Number(payAmount)) : ""} USDC</>
                  )}
                </Button>
              </>
            )}
          </div>
        )}

        {isPaid && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center">
            <CheckCircle2 className="size-10 text-emerald-500 mx-auto mb-3" />
            <div className="text-base font-semibold text-emerald-800 mb-1">Paid in full</div>
            <div className="text-sm text-emerald-700">
              All repayments have been received. Thank you!
            </div>
          </div>
        )}

        {/* Refresh link */}
        <button
          type="button"
          onClick={fetchDetails}
          className="w-full flex items-center justify-center gap-1.5 text-xs text-zinc-400 hover:text-zinc-600 py-1"
        >
          <RefreshCw className="size-3" /> Refresh
        </button>

        <p className="text-center text-[11px] text-zinc-400 pb-4">
          Powered by TMX Collateral · Payments are processed on Polygon blockchain
        </p>
      </div>
    </div>
  );
}
