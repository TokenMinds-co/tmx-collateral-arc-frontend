// Shared pieces for the investor portal and the financer's pool pages.

import type { ReactNode } from "react";
import { useNavigate } from "@tanstack/react-router";
import { DataTable, type Column } from "@/components/data-table";
import { StatusBadge } from "@/components/portal-shell";
import { formatUsd } from "@/lib/utils";
import type {
  InvestorInvoiceRow,
  InvestorPositionRow,
  PoolInvoiceRow,
  TxRow,
} from "@/lib/ar-queries";

export function shortHash(h: string | null | undefined) {
  if (!h) return "—";
  return h.length > 18 ? `${h.slice(0, 10)}…${h.slice(-6)}` : h;
}

export function parseAmount(raw: string) {
  return Number(raw.replace(/[^0-9.]/g, "")) || 0;
}

/** Resolves after `ms`, so simulated progress steps stay readable in the demo. */
export function minDelay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// ---------- Positions ----------

type PositionTableRow = {
  pool_number: string;
  name: string;
  target_apy: number;
  deposited: number;
  value: number;
  earned: number;
  share_pct: number;
};

export function PositionsTable({ positions }: { positions: InvestorPositionRow[] }) {
  const navigate = useNavigate();
  const rows: PositionTableRow[] = positions.map((p) => ({
    pool_number: p.pool.pool_number,
    name: p.pool.name,
    target_apy: p.pool.target_apy,
    deposited: p.deposited_amount,
    value: p.current_value,
    earned: p.earned_yield,
    share_pct: p.share_pct,
  }));
  return (
    <DataTable
      data={rows}
      searchKeys={["name"]}
      onRowClick={(r) =>
        navigate({ to: "/investor/pools/$poolId", params: { poolId: r.pool_number } })
      }
      empty="You have no deposits yet. Open Pools to make your first deposit."
      columns={[
        { key: "name", header: "Pool" },
        { key: "target_apy", header: "Target APY", render: (r) => `${r.target_apy}%` },
        {
          key: "deposited",
          header: "Deposited",
          render: (r) => formatUsd(r.deposited, 2),
          sortValue: (r) => r.deposited,
        },
        {
          key: "value",
          header: "Current value",
          render: (r) => formatUsd(r.value, 2),
          sortValue: (r) => r.value,
        },
        {
          key: "earned",
          header: "Yield earned",
          render: (r) => formatUsd(r.earned, 2),
          sortValue: (r) => r.earned,
        },
        { key: "share_pct", header: "My share", render: (r) => `${r.share_pct}%` },
      ]}
    />
  );
}

// ---------- Funded invoices ----------

export type PoolInvoiceTableRow = {
  position: string;
  invoice: string;
  buyer: string;
  commodity: string;
  route: string;
  funded: number;
  due: string;
  status: string;
};

export function poolInvoiceRows(invoices: PoolInvoiceRow[]): PoolInvoiceTableRow[] {
  return invoices.map((i) => ({
    position: i.position_number,
    invoice: i.ar?.ar_number ?? "—",
    buyer: i.ar?.buyer_name ?? "—",
    commodity: i.ar?.cargo_commodity ?? "—",
    route:
      i.ar?.cargo_origin && i.ar?.cargo_destination
        ? `${i.ar.cargo_origin} → ${i.ar.cargo_destination}`
        : "—",
    funded: Number(i.principal_amount),
    due: i.ar?.due_date ? String(i.ar.due_date).slice(0, 10) : "—",
    status: i.financing_status === "Active" ? "Active" : "Repaid",
  }));
}

export const poolInvoiceColumns: Column<PoolInvoiceTableRow>[] = [
  { key: "invoice", header: "Invoice" },
  { key: "buyer", header: "Buyer" },
  { key: "commodity", header: "Commodity" },
  { key: "route", header: "Route" },
  {
    key: "funded",
    header: "Funded",
    render: (r) => formatUsd(r.funded),
    sortValue: (r) => r.funded,
  },
  { key: "due", header: "Due date" },
  { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
];

type InvestorInvoiceTableRow = {
  invoice: string;
  pool: string;
  buyer: string;
  commodity: string;
  funded: number;
  exposure: number;
  due: string;
  status: string;
};

export function InvestorInvoicesTable({
  invoices,
  pageSize,
}: {
  invoices: InvestorInvoiceRow[];
  pageSize?: number;
}) {
  const rows: InvestorInvoiceTableRow[] = invoices.map((i) => ({
    invoice: i.ar?.ar_number ?? "—",
    pool: i.pool_name,
    buyer: i.ar?.buyer_name ?? "—",
    commodity: i.ar?.cargo_commodity ?? "—",
    funded: Number(i.principal_amount),
    exposure: Number(i.my_exposure),
    due: i.ar?.due_date ? String(i.ar.due_date).slice(0, 10) : "—",
    status: i.financing_status === "Active" ? "Active" : "Repaid",
  }));
  return (
    <DataTable
      data={rows}
      pageSize={pageSize}
      searchKeys={["invoice", "buyer", "pool"]}
      filters={[
        {
          key: "status",
          label: "Status",
          options: ["Active", "Repaid"].map((v) => ({ label: v, value: v })),
        },
      ]}
      empty="No invoices yet."
      columns={[
        { key: "invoice", header: "Invoice" },
        { key: "pool", header: "Pool" },
        { key: "buyer", header: "Buyer" },
        { key: "commodity", header: "Commodity" },
        {
          key: "funded",
          header: "Pool funding",
          render: (r) => formatUsd(r.funded),
          sortValue: (r) => r.funded,
        },
        {
          key: "exposure",
          header: "My exposure",
          render: (r) => formatUsd(r.exposure, 2),
          sortValue: (r) => r.exposure,
        },
        { key: "due", header: "Due date" },
        { key: "status", header: "Status", render: (r) => <StatusBadge status={r.status} /> },
      ]}
    />
  );
}

// ---------- Transactions ----------

const INFLOW_TYPES = ["Pool Withdrawal", "Bank Deposit (USD to USDC)"];

/** Everything the investor did: bank transfers, pool deposits and withdrawals. */
export function InvestorTransactionsTable({ transactions }: { transactions: TxRow[] }) {
  return (
    <DataTable
      data={transactions}
      searchKeys={["tx_number", "tx_type", "tx_hash"]}
      empty="No transactions yet."
      columns={[
        { key: "tx_number", header: "Reference" },
        { key: "tx_type", header: "Type" },
        {
          key: "amount",
          header: "Amount",
          render: (t) =>
            `${INFLOW_TYPES.includes(t.tx_type) ? "+" : "−"} ${formatUsd(t.amount, 2)}`,
          sortValue: (t) => Number(t.amount),
        },
        { key: "status", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
        {
          key: "created_at",
          header: "Date",
          render: (t) => new Date(t.created_at).toLocaleString(),
          sortValue: (t) => t.created_at,
        },
        {
          key: "tx_hash",
          header: "Tx hash",
          render: (t) => <span className="font-mono text-xs">{shortHash(t.tx_hash)}</span>,
        },
      ]}
    />
  );
}

export function FactRow({
  k,
  v,
  bold,
  mono,
  action,
}: {
  k: string;
  v: ReactNode;
  bold?: boolean;
  mono?: boolean;
  action?: ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-3 py-1">
      <dt className="text-muted-foreground">{k}</dt>
      <dd
        className={`flex items-center gap-2 ${bold ? "font-semibold" : ""} ${mono ? "font-mono text-xs" : ""}`}
      >
        {v}
        {action}
      </dd>
    </div>
  );
}
