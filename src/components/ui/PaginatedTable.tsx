"use client";

import { DataTable, type Column } from "./DataTable";
import { Icon } from "./Icon";

export type TableSearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export type TablePaginationProps = {
  page: number;
  limit: number;
  total: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
  pageSizeOptions?: number[];
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  search?: TableSearchProps;
  toolbarExtra?: React.ReactNode;
  pagination?: TablePaginationProps;
};

function getPageNumbers(current: number, totalPages: number): (number | "...")[] {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }
  const pages: (number | "...")[] = [1];
  if (current > 3) pages.push("...");
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);
  for (let i = start; i <= end; i++) pages.push(i);
  if (current < totalPages - 2) pages.push("...");
  pages.push(totalPages);
  return pages;
}

export function PaginatedTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle,
  emptyDescription,
  search,
  toolbarExtra,
  pagination,
}: Props<T>) {
  const safeLimit = pagination ? Math.max(1, pagination.limit) : 10;
  const totalPages = pagination
    ? Math.max(1, Math.ceil(pagination.total / safeLimit))
    : 1;
  const safePage = pagination
    ? Math.min(Math.max(1, pagination.page), totalPages)
    : 1;

  const startItem =
    pagination && pagination.total > 0 ? (safePage - 1) * safeLimit + 1 : 0;
  const endItem = pagination
    ? Math.min(pagination.total, safePage * safeLimit)
    : rows.length;

  // Potong baris secara defensif jika backend masih mengembalikan array penuh tanpa LIMIT/OFFSET
  const visibleRows =
    pagination && rows.length > safeLimit
      ? rows.slice((safePage - 1) * safeLimit, safePage * safeLimit)
      : rows;

  const pageSizes = pagination?.pageSizeOptions ?? [10, 20, 50];
  const hasToolbar = Boolean(search || toolbarExtra || pagination?.onLimitChange);

  const toolbar = hasToolbar ? (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex flex-1 flex-wrap items-center gap-2.5">
        {search ? (
          <div className="relative w-full sm:max-w-xs">
            <Icon
              icon="solar:magnifer-linear"
              width={17}
              height={17}
              className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted"
            />
            <input
              type="search"
              value={search.value}
              onChange={(e) => search.onChange(e.target.value)}
              placeholder={search.placeholder ?? "Cari data..."}
              className="w-full rounded-xl border border-line bg-white py-2 pr-8 pl-9 text-sm text-[#126AC8] placeholder:text-muted/70 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
            />
            {search.value ? (
              <button
                type="button"
                aria-label="Hapus pencarian"
                onClick={() => search.onChange("")}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-muted hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:close-circle-bold" width={16} height={16} />
              </button>
            ) : null}
          </div>
        ) : null}
        {toolbarExtra}
      </div>

      {pagination?.onLimitChange ? (
        <div className="flex items-center gap-2 text-xs text-muted">
          <span className="whitespace-nowrap">Baris per halaman:</span>
          <select
            aria-label="Baris per halaman"
            value={safeLimit}
            onChange={(e) => pagination.onLimitChange?.(Number(e.target.value))}
            className="rounded-xl border border-line bg-white px-2.5 py-1.5 text-xs font-medium text-[#126AC8] focus:border-sea focus:outline-none"
          >
            {pageSizes.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </div>
      ) : null}
    </div>
  ) : undefined;

  const footer = pagination ? (
    <div className="flex flex-col items-center justify-between gap-3 text-xs text-muted sm:flex-row">
      <p>
        Menampilkan{" "}
        <span className="font-semibold text-ink tabular-nums">
          {startItem}–{endItem}
        </span>{" "}
        dari{" "}
        <span className="font-semibold text-ink tabular-nums">
          {pagination.total}
        </span>{" "}
        data
      </p>

      <div className="flex items-center gap-1">
        <button
          type="button"
          disabled={safePage <= 1 || loading}
          onClick={() => pagination.onPageChange(safePage - 1)}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 font-medium text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Icon icon="solar:alt-arrow-left-linear" width={14} height={14} />
          <span className="hidden sm:inline">Sebelumnya</span>
        </button>

        {getPageNumbers(safePage, totalPages).map((p, idx) =>
          p === "..." ? (
            <span key={`ellipsis-${idx}`} className="px-2 text-muted">
              …
            </span>
          ) : (
            <button
              key={p}
              type="button"
              disabled={loading}
              onClick={() => pagination.onPageChange(p)}
              className={`inline-flex h-8 min-w-8 items-center justify-center rounded-lg px-2 font-semibold tabular-nums transition ${
                p === safePage
                  ? "bg-[#126AC8] text-white shadow-xs"
                  : "border border-line bg-white text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              {p}
            </button>
          ),
        )}

        <button
          type="button"
          disabled={safePage >= totalPages || loading}
          onClick={() => pagination.onPageChange(safePage + 1)}
          className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-white px-2.5 font-medium text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
        >
          <span className="hidden sm:inline">Berikutnya</span>
          <Icon icon="solar:alt-arrow-right-linear" width={14} height={14} />
        </button>
      </div>
    </div>
  ) : undefined;

  return (
    <DataTable<T>
      columns={columns}
      rows={visibleRows}
      rowKey={rowKey}
      loading={loading}
      emptyTitle={emptyTitle}
      emptyDescription={emptyDescription}
      toolbar={toolbar}
      footer={footer}
      paginate={false}
    />
  );
}
