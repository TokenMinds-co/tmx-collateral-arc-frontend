import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { defineChain } from "viem";

// Arc Testnet by Circle — chain ID 5042002
// RPC: https://rpc.testnet.arc.network
// Explorer: https://testnet.arcscan.app
// USDC is the native currency on Arc (6 decimals, like micro-USDC)
export const arcTestnet = defineChain({
  id: 5042002,
  name: "Arc Testnet",
  nativeCurrency: { name: "USDC", symbol: "USDC", decimals: 6 },
  rpcUrls: {
    default: {
      http: [
        (import.meta.env.VITE_ARC_RPC_URL as string | undefined) ??
          "https://rpc.testnet.arc.network",
      ],
    },
  },
  blockExplorers: {
    default: { name: "ArcScan", url: "https://testnet.arcscan.app" },
  },
  testnet: true,
});

export const wagmiConfig = getDefaultConfig({
  appName: "TMX Collateral",
  // Get a project ID at https://cloud.walletconnect.com
  projectId:
    (import.meta.env.VITE_WALLETCONNECT_PROJECT_ID as string | undefined) ?? "dummy_project_id",
  chains: [arcTestnet],
  ssr: false,
});
