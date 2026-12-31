"use client";

import { useState } from "react";
import { Icon } from "./Icon";

export type Column<T> = {
  key: string;
  header: string;
  render: (row: T) => React.ReactNode;
  className?: string;
};

type Props<T> = {
  columns: Column<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  toolbar?: React.ReactNode;
  footer?: React.ReactNode;
  paginate?: boolean;
  defaultPageSize?: number;
  pageSizeOptions?: number[];
};

const DEFAULT_PAGE_SIZES = [10, 25, 50];

export function DataTable<T>({
  columns,
  rows,
  rowKey,
  loading = false,
  emptyTitle = "Belum ada data",
  emptyDescription = "Data yang sesuai tidak ditemukan atau belum ditambahkan.",
  toolbar,
  footer,
  paginate,
  defaultPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
}: Props<T>) {
  const useInternalPagination = paginate ?? !footer;
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(defaultPageSize);

  const totalRows = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalRows / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startIdx = (safePage - 1) * pageSize;
  const visibleRows = useInternalPagination
    ? rows.slice(startIdx, startIdx + pageSize)
    : rows;

  const sizeOpts = pageSizeOptions.includes(pageSize)
    ? pageSizeOptions
    : [pageSize, ...pageSizeOptions].sort((a, b) => a - b);

  return (
    <div className="soft-panel w-full min-w-0 max-w-full overflow-hidden rounded-2xl">
      {toolbar ? (
        <div className="border-b border-line/80 bg-white/70 px-4 py-3.5">
          {toolbar}
        </div>
      ) : null}

      <div className="relative w-full overflow-x-auto overscroll-x-contain">
        {loading ? (
          <div className="divide-y divide-line/60 bg-white/60">
            {Array.from({ length: 5 }).map((_, idx) => (
              <div key={idx} className="flex items-center gap-4 px-4 py-3.5">
                {columns.map((col) => (
                  <div
                    key={col.key}
                    className="h-4 flex-1 animate-pulse rounded-md bg-sand/70"
                  />
                ))}
              </div>
            ))}
          </div>
        ) : totalRows === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 bg-white/50 px-6 py-12 text-center">
            <div className="rounded-2xl bg-foam p-3 text-sea">
              <Icon icon="solar:inbox-line-bold-duotone" width={28} height={28} />
            </div>
            <p className="font-display text-base font-semibold text-ink">
              {emptyTitle}
            </p>
            <p className="max-w-sm text-xs text-muted">{emptyDescription}</p>
          </div>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-foam/80 text-xs uppercase tracking-wider text-muted">
              <tr>
                {columns.map((col) => (
                  <th
                    key={col.key}
                    className={`whitespace-nowrap px-4 py-2.5 font-semibold ${col.className ?? ""}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line/70 bg-white/60">
              {visibleRows.map((row) => (
                <tr
                  key={rowKey(row)}
                  className="transition-colors hover:bg-[#EAF3FD]/60"
                >
                  {columns.map((col) => (
                    <td
                      key={col.key}
                      className={`px-4 py-2.5 align-middle text-ink ${col.className ?? ""}`}
                    >
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {footer ? (
        <div className="border-t border-line/80 bg-white/70 px-4 py-3">
          {footer}
        </div>
      ) : useInternalPagination && totalRows > 0 ? (
        <div className="flex flex-col gap-2.5 border-t border-line/80 bg-white/70 px-4 py-3 text-xs text-muted sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-start sm:gap-3">
            <span>
              Menampilkan{" "}
              <span className="font-semibold text-ink tabular-nums">
                {startIdx + 1}–{Math.min(startIdx + pageSize, totalRows)}
              </span>{" "}
              dari{" "}
              <span className="font-semibold text-ink tabular-nums">
                {totalRows}
              </span>{" "}
              data
            </span>
            <label className="inline-flex items-center gap-1.5">
              <span>Baris:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setPage(1);
                }}
                className="rounded-lg border border-line bg-white px-2 py-1 text-xs font-medium text-ink outline-none focus:border-[#126AC8]"
              >
                {sizeOpts.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <div className="flex items-center justify-between gap-1.5 sm:justify-end">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink transition hover:bg-foam disabled:cursor-not-allowed disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 font-semibold text-ink tabular-nums">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink transition hover:bg-foam disabled:cursor-not-allowed disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
