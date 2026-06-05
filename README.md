# TMX Collateral — Frontend

TanStack Start (React SSR) application deployed on Cloudflare Workers. Provides two role-based portals (Financer and Merchant) and public buyer-facing pages — including the USDC payment page.

## Introduction

The frontend communicates exclusively with the NestJS backend API. There is no direct database access from the frontend. Auth is demo-mode localStorage sessions; wallet interactions use `window.ethereum` directly with no additional Web3 library.

## Features

- **Financer portal** — AR pipeline, buyer verification, approve financing, send payment instructions, settlement management
- **Merchant portal** — submit invoices, track financing status, manage wallet
- **Buyer payment page** (`/pay/:token`) — public, wallet-connect, USDC repayment on Polygon with payment history
- **Buyer confirmation page** (`/ar-verification/:arId`) — buyer confirms or disputes an invoice via email link
- SSR-safe auth guards (no redirect loops on page refresh)
- Real-time AR status polling for stages awaiting external action

## Tech Stack

| Layer           | Technology                                              |
| --------------- | ------------------------------------------------------- |
| Framework       | TanStack Start (React 19, SSR)                          |
| Routing         | TanStack Router — file-based, auto-generated route tree |
| Server state    | TanStack Query (useQuery / useMutation)                 |
| Styling         | TailwindCSS 4 + shadcn/ui (Radix UI primitives)         |
| Forms           | React Hook Form + Zod                                   |
| Deployment      | Cloudflare Workers via `wrangler.jsonc`                 |
| Package manager | Bun                                                     |

## Installation

### Prerequisites

- **Bun** (latest)
- TMX Collateral **backend** running on `http://localhost:8000`

### Setup

```bash
cd frontend
bun install
```

### Configuration

Create a `.env` file (or set variables in `wrangler.jsonc` for Workers):

| Variable       | Description                                             |
| -------------- | ------------------------------------------------------- |
| `VITE_API_URL` | Backend API base URL (default: `http://localhost:8000`) |

## Usage

```bash
bun dev          # dev server → http://localhost:8080
bun build        # production build
bun lint         # ESLint
```

## Key Routes

| Route                         | Access   | Description                     |
| ----------------------------- | -------- | ------------------------------- |
| `/auth`                       | Public   | Login page (demo accounts)      |
| `/financer/pipeline`          | Financer | AR receivables pipeline         |
| `/financer/pipeline/:arId`    | Financer | AR detail + lifecycle actions   |
| `/financer/wallet`            | Financer | Wallet balance and transactions |
| `/merchant/receivables`       | Merchant | Submitted invoices              |
| `/merchant/receivables/:arId` | Merchant | Invoice detail and status       |
| `/ar-verification/:arId`      | Public   | Buyer invoice confirmation      |
| `/pay/:token`                 | Public   | Buyer USDC payment page         |

## Buyer Payment Page (`/pay/:token`)

Public page with no authentication. Features:

- Fetches AR details, financing amount, and payment history from `GET /api/public/pay/:token`
- **Connect Wallet** — `window.ethereum.request('eth_requestAccounts')`
- Auto-switches MetaMask to **Polygon Mainnet** (chain ID `0x89`); adds it if not present
- **Pay** button — encodes `USDC.transfer(merchantWallet, amount)` and calls `eth_sendTransaction`
  - USDC contract: `0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359` (Polygon)
  - 6 decimal precision
- Partial payments supported; remaining balance updates after each payment
- Payment history with Polygonscan links

## Demo Accounts

| Role     | Email                    | Password   |
| -------- | ------------------------ | ---------- |
| Financer | `financer@tokenminds.co` | `password` |
| Merchant | `merchant@tokenminds.co` | `password` |

## License

MIT
