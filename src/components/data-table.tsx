import { useMemo, useState, type ReactNode } from "react";
import { Input } from "@/components/ui/input";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => ReactNode;
  className?: string;
  sortValue?: (row: T) => string | number;
}

interface FilterChip {
  label: string;
  value: string;
}

interface DataTableProps<T> {
  data: T[];
  columns: Column<T>[];
  searchKeys?: (keyof T)[];
  filters?: { key: keyof T; label: string; options: FilterChip[] }[];
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string | undefined;
  pageSize?: number;
  empty?: string;
}

export function DataTable<T extends Record<string, any>>({
  data,
  columns,
  searchKeys,
  filters,
  onRowClick,
  rowClassName,
  pageSize = 10,
  empty = "No records found.",
}: DataTableProps<T>) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState<Record<string, string>>({});
  const [sort, setSort] = useState<{ key: string; dir: "asc" | "desc" } | null>(null);
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let rows = data.slice();
    if (query && searchKeys?.length) {
      const q = query.toLowerCase();
      rows = rows.filter((r) =>
        searchKeys.some((k) =>
          String(r[k] ?? "")
            .toLowerCase()
            .includes(q),
        ),
      );
    }
    for (const [k, v] of Object.entries(active)) {
      if (!v || v === "all") continue;
      rows = rows.filter((r) => String(r[k]) === v);
    }
    if (sort) {
      const col = columns.find((c) => c.key === sort.key);
      const get = col?.sortValue ?? ((r: T) => r[sort.key]);
      rows.sort((a, b) => {
        const av = get(a);
        const bv = get(b);
        if (av === bv) return 0;
        return (av > bv ? 1 : -1) * (sort.dir === "asc" ? 1 : -1);
      });
    }
    return rows;
  }, [data, query, active, sort, columns, searchKeys]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const paged = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);

  const hasFilters = !!filters?.length || !!searchKeys?.length;
  const anyActive = query || Object.values(active).some((v) => v && v !== "all");

  return (
    <div className="tmx-table rounded-xl border bg-card overflow-hidden">
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-2 px-4 py-3 border-b">
          {searchKeys?.length ? (
            <div className="relative flex-1 min-w-56">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
              <Input
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search…"
                className="pl-9 bg-card h-9"
              />
            </div>
          ) : null}
          {filters?.map((f) => (
            <select
              key={String(f.key)}
              value={active[String(f.key)] ?? "all"}
              onChange={(e) => {
                setActive({ ...active, [String(f.key)]: e.target.value });
                setPage(1);
              }}
              className="h-9 rounded-md border bg-card px-3 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            >
              <option value="all">{f.label}: All</option>
              {f.options.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          ))}
          {anyActive && (
            <button
              onClick={() => {
                setQuery("");
                setActive({});
                setPage(1);
              }}
              className="ml-auto text-xs text-muted-foreground hover:text-foreground underline-offset-4 hover:underline"
            >
              Clear all
            </button>
          )}
        </div>
      )}

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-card-muted/50 text-xs text-muted-foreground">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  onClick={() => {
                    setSort((s) =>
                      s?.key === c.key
                        ? { key: c.key, dir: s.dir === "asc" ? "desc" : "asc" }
                        : { key: c.key, dir: "asc" },
                    );
                  }}
                  className={cn(
                    "px-4 py-2.5 text-left font-medium whitespace-nowrap select-none cursor-pointer hover:text-foreground",
                    c.className,
                  )}
                >
                  {c.header}
                  {sort?.key === c.key && (
                    <span className="ml-1">{sort.dir === "asc" ? "↑" : "↓"}</span>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paged.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-12 text-center text-sm text-muted-foreground"
                >
                  {empty}
                </td>
              </tr>
            ) : (
              paged.map((row, i) => (
                <tr
                  key={i}
                  onClick={() => onRowClick?.(row)}
                  className={cn(
                    "border-t border-border/70 transition-colors",
                    onRowClick ? "cursor-pointer hover:bg-accent/50" : "hover:bg-muted/50",
                    rowClassName?.(row),
                  )}
                >
                  {columns.map((c) => (
                    <td key={c.key} className={cn("px-4 py-3.5 text-foreground/90", c.className)}>
                      {c.render ? c.render(row) : (row as any)[c.key]}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {filtered.length > pageSize && (
        <div className="flex items-center justify-between px-4 py-3 border-t text-xs text-muted-foreground">
          <span>
            Showing {(safePage - 1) * pageSize + 1}–{Math.min(safePage * pageSize, filtered.length)}{" "}
            of {filtered.length}
          </span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="rounded-md border bg-card px-2.5 py-1 font-medium text-foreground/80 disabled:opacity-40 hover:bg-muted"
            >
              Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="rounded-md border bg-card px-2.5 py-1 font-medium text-foreground/80 disabled:opacity-40 hover:bg-muted"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
