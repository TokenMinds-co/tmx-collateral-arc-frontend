# TMX Collateral Finance — Agent Guidelines

## Project Overview

AR (Accounts Receivable) financing platform with two sealed role-based portals:

- **Merchant portal** (`/merchant/**`) — submit invoices, track financing, manage wallet
- **Financer portal** (`/financer/**`) — review/approve ARs, manage portfolio, disburse funds
- **Public route** (`/ar-verification/:arId`) — buyer confirmation link shared via email

### Tech Stack

| Layer           | Technology                                                                               |
| --------------- | ---------------------------------------------------------------------------------------- |
| Framework       | TanStack Start (React SSR, file-based routing)                                           |
| React           | v19 + TypeScript                                                                         |
| Routing         | TanStack Router — routes in `src/routes/`, tree auto-generated to `src/routeTree.gen.ts` |
| Styling         | TailwindCSS 4 + shadcn/ui (Radix UI primitives in `src/components/ui/`)                  |
| Forms           | React Hook Form + Zod                                                                    |
| Server state    | TanStack Query (`useQuery` / `useMutation`)                                              |
| Database        | Supabase (PostgreSQL + RLS) — types at `src/integrations/supabase/types.ts`              |
| Deployment      | Cloudflare Workers via `wrangler.jsonc`                                                  |
| Package manager | Bun                                                                                      |

## Build & Dev Commands

```bash
bun dev          # start local dev server
bun build        # production build
bun lint         # ESLint
bun format       # Prettier
```

## Architecture

### Portal Isolation

Each portal has a layout route (`financer.tsx`, `merchant.tsx`) with a `beforeLoad` role guard that redirects unauthenticated users to `/auth` and wrong-role users to their own portal. Never mix financer and merchant logic in shared files.

### Auth

`src/lib/auth.ts` — demo localStorage session with `getSession()`, `setSession()`, `clearSession()`. Two hardcoded demo accounts: `merchant@tokenminds.co` and `financer@tokenminds.co`. Not production-grade; do not add real secrets.

### Data Fetching

All React Query hooks live in `src/lib/ar-queries.ts`. Follow the existing patterns:

- Fetch hooks: `use<Entity>List()` and `use<Entity>(id)`
- Mutations: `useMutation` with `queryClient.invalidateQueries` on success
- Complex fetches: parallel `Promise.all()` as in `useAR()`

### AR Lifecycle State Machine

`src/lib/lifecycle.ts` owns all stage logic — 21 internal stages → 6 display stages. Use the exported helpers (`stageLabel`, `displayStageFor`, `nextActionFor`) rather than comparing raw stage strings in components.

### Routing Conventions

- File name = route path: `financer.pipeline.$arId.tsx` → `/financer/pipeline/:arId`
- Index routes: `financer.pipeline.index.tsx` → `/financer/pipeline` (list view)
- Parent layout files: `financer.tsx`, `financer.pipeline.tsx` wrap nested routes
- Never hand-edit `src/routeTree.gen.ts` — it is auto-generated

### Component Patterns

- `<PortalShell>` — sidebar layout wrapper; pass `NavItem[]` array + children
- `<DataTable<T>>` — generic table with `Column<T>` render functions; do not reinvent
- `<DetailSheet>` — modal drawer via `useDetailSheet()` context hook
- `src/components/ui/` — Radix-wrapped primitives; import from here, never raw Radix

## Domain Vocabulary

| Term               | Meaning                                                    |
| ------------------ | ---------------------------------------------------------- |
| `ar` / AR          | Accounts Receivable — a submitted invoice record           |
| `escrow`           | Payment route / smart contract for a financed AR           |
| `position`         | A financer's financing holding on an AR                    |
| `stage`            | AR lifecycle state (internal enum, not shown raw to users) |
| `tx` / transaction | Blockchain TX or wire transfer                             |
| `buyer`            | The entity obligated to repay the AR                       |
| `merchant`         | The business that submitted the AR                         |
| `financer`         | The entity that funds approved ARs                         |

## Database Tables (Key)

`accounts_receivable`, `escrows`, `financing_positions`, `transactions`, `buyer_confirmations`, `receivable_assignments`, `settlement_config`, `app_users`, `wallets`, `stage_events`

Supabase TypeScript types: `src/integrations/supabase/types.ts` (`Database["public"]["Tables"][...]`)

## Conventions

- **Discriminated unions for modal state**: `{ kind: "info" | "approve" | "reject", ... }` — continue this pattern for any new modal/sheet state.
- **Computed display values**: Format dates, currency, and stage labels in render functions, not in query hooks.
- **Role-scoped queries**: Pass `merchantId` or `financerId` filters at the query level; do not filter in components.
- **Stablecoin**: USDC/USDT/USD are valid disbursement currencies; use the `stablecoin` field from the `escrows` table.
- **Mock data**: `src/lib/mock-data.ts` — seeded demo data. Do not rely on it in new logic.
