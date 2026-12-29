"use client";

import Link from "next/link";
import { confirmDelete } from "@/lib/swal";
import { useEffect, useMemo, useState, useRef } from "react";
import { RowActions } from "@/app/admin/_components/RowActions";
import { Button } from "@/components/ui/Button";
import { type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { api, fetchChoices, fetchPaginated } from "@/lib/api";

export type CrudRow = Record<string, unknown> & { id: string | number };

export type CrudField = {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "date" | "textarea" | "select" | "tel";
  source?: string;
  options?: { value: string; label: string }[] | string[];
  placeholder?: string;
  required?: boolean;
  fullWidth?: boolean;
  inputMode?: "text" | "numeric" | "tel" | "email" | "url" | "search" | "decimal";
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  digitsOnly?: boolean;
  helperText?: string;
};

export type CrudFilter = {
  name: string;
  label: string;
  source?: string;
  options?: { value: string; label: string }[] | string[];
};

export type DetailField<T> = {
  label: string;
  render: (row: T) => React.ReactNode;
};

type Props<T extends CrudRow> = {
  title: string;
  description: string;
  endpoint: string;
  basePath?: string;
  addLabel?: string;
  searchPlaceholder?: string;
  columns: Column<T>[];
  fields: CrudField[];
  filters?: CrudFilter[];
  detailFields?: DetailField<T>[];
  getItemName?: (row: T) => string;
};

function choiceLabel(row: CrudRow): string {
  return String(
    row.full_name ?? row.name ?? row.title ?? row.label ?? row.id ?? "-",
  );
}

function normalizeOptions(
  options?: { value: string; label: string }[] | string[],
): { value: string; label: string }[] {
  if (!options) return [];
  return options.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
}

export function CrudPage<T extends CrudRow>({
  title,
  description,
  endpoint,
  basePath,
  addLabel = "Tambah Data",
  searchPlaceholder = "Cari data...",
  columns,
  fields,
  filters = [],
  detailFields,
  getItemName = (row) => choiceLabel(row),
}: Props<T>) {
  const [rows, setRows] = useState<T[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [choices, setChoices] = useState<Record<string, CrudRow[]>>({});

  const [settledKey, setSettledKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [version, setVersion] = useState(0);

  const requestKey = useMemo(
    () =>
      JSON.stringify({
        endpoint,
        page,
        limit,
        debouncedSearch,
        filterValues,
        version,
      }),
    [endpoint, page, limit, debouncedSearch, filterValues, version],
  );
  const loading = settledKey !== requestKey;

  const deleteRowRef = useRef<(row: T) => Promise<void>>(async () => {});

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch((prev) => {
        if (prev === searchInput) return prev;
        setPage(1);
        return searchInput;
      });
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Auto-dismiss success notice
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  // Load dropdown choices once per unique source endpoint
  const sources = useMemo(() => {
    const set = new Set<string>();
    for (const f of fields) if (f.source) set.add(f.source);
    for (const fl of filters) if (fl.source) set.add(fl.source);
    return Array.from(set);
  }, [fields, filters]);

  useEffect(() => {
    let active = true;
    for (const src of sources) {
      fetchChoices<CrudRow>(src)
        .then((items) => {
          if (active) setChoices((prev) => ({ ...prev, [src]: items }));
        })
        .catch(() => {
          // Choice loading failure shouldn't block table rendering
        });
    }
    return () => {
      active = false;
    };
  }, [sources]);

  // Fetch paginated rows from API
  useEffect(() => {
    let active = true;
    fetchPaginated<T>(endpoint, {
      page,
      limit,
      search: debouncedSearch,
      params: filterValues,
    })
      .then((res) => {
        if (!active) return;
        setRows(res.items);
        setTotal(res.total);
        setError("");
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data");
        setRows([]);
      })
      .finally(() => {
        if (active) setSettledKey(requestKey);
      });
    return () => {
      active = false;
    };
  }, [endpoint, page, limit, debouncedSearch, filterValues, version, requestKey]);

  async function handleDelete(target: T) {
    const label = getItemName(target) || "data ini";
    const ok = await confirmDelete(
      `Hapus "${label}"?`,
      "Tindakan ini tidak dapat dibatalkan.",
    );
    if (!ok) return;
    setBusy(true);
    setError("");
    try {
      await api(`${endpoint}/${target.id}`, { method: "DELETE" });
      setNotice("Data berhasil dihapus.");
      if (rows.length === 1 && page > 1) {
        setPage((p) => p - 1);
      } else {
        setVersion((v) => v + 1);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus data");
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    deleteRowRef.current = handleDelete;
  });

  const tableColumns: Column<T>[] = useMemo(
    () => [
      ...columns,
      {
        key: "__actions",
        header: "Aksi",
        className: "w-[1%] whitespace-nowrap",
        render: (row) => (
          <RowActions
            view={Boolean(detailFields?.length || basePath)}
            disabled={busy}
            viewHref={basePath ? `${basePath}/${row.id}` : undefined}
            editHref={basePath ? `${basePath}/${row.id}/edit` : undefined}
            onDelete={() => {
              void deleteRowRef.current(row);
              setError("");
            }}
          />
        ),
      },
    ],
    [columns, detailFields, busy, basePath],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mt-1 max-w-2xl text-sm text-muted">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => setVersion((v) => v + 1)}
          >
            <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
            Muat ulang
          </Button>
          {basePath ? (
            <Link
              href={`${basePath}/tambah`}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0E56A3]"
            >
              <Icon icon="solar:add-circle-bold-duotone" width={18} height={18} />
              {addLabel}
            </Link>
          ) : null}
        </div>
      </div>

      {notice ? (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/10 px-4 py-3 text-sm font-medium text-success"
        >
          <div className="flex items-center gap-2">
            <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
            <span>{notice}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotice("")}
            className="rounded-lg p-1 hover:bg-success/15"
          >
            <Icon icon="solar:close-circle-linear" width={16} height={16} />
          </button>
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-3 rounded-xl border border-danger/25 bg-danger/10 px-4 py-3 text-sm font-medium text-danger"
        >
          <div className="flex items-center gap-2">
            <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={() => setError("")}
            className="rounded-lg p-1 hover:bg-danger/15"
          >
            <Icon icon="solar:close-circle-linear" width={16} height={16} />
          </button>
        </div>
      ) : null}

      <PaginatedTable<T>
        columns={tableColumns}
        rows={rows}
        rowKey={(row) => String(row.id)}
        loading={loading}
        search={{
          value: searchInput,
          onChange: setSearchInput,
          placeholder: searchPlaceholder,
        }}
        toolbarExtra={
          filters.length > 0 ? (
            <div className="flex flex-wrap items-center gap-2">
              {filters.map((fl) => {
                const opts = fl.source
                  ? (choices[fl.source] ?? []).map((item) => ({
                      value: String(item.id),
                      label: choiceLabel(item),
                    }))
                  : normalizeOptions(fl.options);
                return (
                  <select
                    key={fl.name}
                    aria-label={fl.label}
                    value={filterValues[fl.name] ?? ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFilterValues((prev) => ({ ...prev, [fl.name]: val }));
                      setPage(1);
                    }}
                    className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-[#126AC8] focus:border-sea focus:outline-none"
                  >
                    <option value="">Semua {fl.label}</option>
                    {opts.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                );
              })}
            </div>
          ) : null
        }
        pagination={{
          page,
          limit,
          total,
          onPageChange: (nextPage) => setPage(nextPage),
          onLimitChange: (nextLimit) => {
            setLimit(nextLimit);
            setPage(1);
          },
        }}
      />

    </div>
  );
}
