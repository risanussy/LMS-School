"use client";

import { useEffect, useMemo, useState } from "react";
import { RowActions } from "@/app/admin/_components/RowActions";
import { Button } from "@/components/ui/Button";
import { type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { api, fetchChoices, fetchPaginated } from "@/lib/api";

export type CrudRow = Record<string, unknown> & { id: string | number };

export type CrudField = {
  name: string;
  label: string;
  type?: "text" | "email" | "number" | "date" | "textarea" | "select";
  source?: string;
  options?: { value: string; label: string }[] | string[];
  placeholder?: string;
  required?: boolean;
  fullWidth?: boolean;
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

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<T | null>(null);
  const [viewing, setViewing] = useState<T | null>(null);
  const [deleting, setDeleting] = useState<T | null>(null);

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

  async function handleSubmit(form: HTMLFormElement) {
    setBusy(true);
    setError("");
    try {
      const raw = Object.fromEntries(new FormData(form));
      const payload: Record<string, unknown> = {};
      for (const field of fields) {
        const val = raw[field.name];
        if (val === undefined) continue;
        if (field.type === "number") {
          payload[field.name] = val === "" ? null : Number(val);
        } else {
          payload[field.name] = val === "" ? undefined : val;
        }
      }

      const target = editing ? `${endpoint}/${editing.id}` : endpoint;
      await api(target, {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });

      setFormOpen(false);
      setEditing(null);
      setNotice(
        editing ? "Data berhasil diperbarui." : "Data baru berhasil ditambahkan.",
      );
      setVersion((v) => v + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan data");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!deleting) return;
    setBusy(true);
    setError("");
    try {
      await api(`${endpoint}/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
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

  const tableColumns: Column<T>[] = useMemo(
    () => [
      ...columns,
      {
        key: "__actions",
        header: "Aksi",
        className: "w-[1%] whitespace-nowrap",
        render: (row) => (
          <RowActions
            view={Boolean(detailFields?.length)}
            disabled={busy}
            onView={() => setViewing(row)}
            onEdit={() => {
              setEditing(row);
              setError("");
              setFormOpen(true);
            }}
            onDelete={() => {
              setDeleting(row);
              setError("");
            }}
          />
        ),
      },
    ],
    [columns, detailFields, busy],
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
          <Button
            variant="primary"
            onClick={() => {
              setEditing(null);
              setError("");
              setFormOpen(true);
            }}
          >
            <Icon icon="solar:add-circle-bold-duotone" width={18} height={18} />
            {addLabel}
          </Button>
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

      {/* Create / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => {
          if (!busy) {
            setFormOpen(false);
            setEditing(null);
          }
        }}
        title={editing ? `Ubah ${title}` : addLabel}
        description={
          editing
            ? `Perbarui informasi ${getItemName(editing)}.`
            : `Isi formulir berikut untuk menambahkan data baru.`
        }
      >
        <form
          key={String(editing?.id ?? "new")}
          className="grid gap-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault();
            void handleSubmit(e.currentTarget);
          }}
        >
          {fields.map((field) => {
            const isSelect = Boolean(field.source || field.options);
            const rawVal = editing?.[field.name];
            const defaultVal =
              rawVal === undefined || rawVal === null ? "" : String(rawVal);
            const selectOptions = field.source
              ? (choices[field.source] ?? []).map((item) => ({
                  value: String(item.id),
                  label: choiceLabel(item),
                }))
              : normalizeOptions(field.options);

            return (
              <label
                key={field.name}
                className={`block text-sm font-medium text-ink ${
                  field.fullWidth || field.type === "textarea"
                    ? "sm:col-span-2"
                    : ""
                }`}
              >
                <span>
                  {field.label}
                  {field.required ? (
                    <span className="ml-0.5 text-danger">*</span>
                  ) : null}
                </span>

                {isSelect ? (
                  <select
                    name={field.name}
                    required={field.required}
                    defaultValue={defaultVal}
                    className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                  >
                    <option value="">
                      Pilih {field.label.toLowerCase()}
                    </option>
                    {selectOptions.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                ) : field.type === "textarea" ? (
                  <textarea
                    name={field.name}
                    required={field.required}
                    defaultValue={defaultVal}
                    placeholder={field.placeholder}
                    rows={4}
                    className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                  />
                ) : (
                  <input
                    name={field.name}
                    type={field.type ?? "text"}
                    required={field.required}
                    defaultValue={defaultVal}
                    placeholder={field.placeholder}
                    className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                  />
                )}
              </label>
            );
          })}

          <div className="mt-2 flex items-center justify-end gap-2 border-t border-line/70 pt-4 sm:col-span-2">
            <Button
              variant="secondary"
              onClick={() => {
                setFormOpen(false);
                setEditing(null);
              }}
            >
              Batal
            </Button>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126AC8] text-white shadow-xs px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E56A3] hover:text-white-soft disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon icon="solar:diskette-bold-duotone" width={18} height={18} />
              {busy ? "Menyimpan..." : "Simpan"}
            </button>
          </div>
        </form>
      </Modal>

      {/* View Detail Modal */}
      {detailFields ? (
        <Modal
          open={Boolean(viewing)}
          onClose={() => setViewing(null)}
          title={viewing ? getItemName(viewing) : "Detail"}
          description={`Detail informasi ${title.toLowerCase()}`}
        >
          {viewing ? (
            <dl className="grid gap-3 sm:grid-cols-2">
              {detailFields.map((df) => (
                <div
                  key={df.label}
                  className="rounded-xl border border-line/70 bg-foam/40 p-3"
                >
                  <dt className="text-xs font-medium text-muted">{df.label}</dt>
                  <dd className="mt-1 text-sm font-medium text-ink">
                    {df.render(viewing)}
                  </dd>
                </div>
              ))}
            </dl>
          ) : null}
        </Modal>
      ) : null}

      {/* Delete Confirmation Modal */}
      <Modal
        open={Boolean(deleting)}
        onClose={() => {
          if (!busy) setDeleting(null);
        }}
        title="Konfirmasi Hapus"
        maxWidthClass="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-muted">
            Apakah Anda yakin ingin menghapus{" "}
            <span className="font-semibold text-ink">
              {deleting ? getItemName(deleting) : "data ini"}
            </span>
            ? Tindakan ini tidak dapat dibatalkan.
          </p>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              onClick={() => setDeleting(null)}
            >
              Batal
            </Button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-2 rounded-xl bg-danger px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-danger/90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Icon icon="solar:trash-bin-trash-bold-duotone" width={18} height={18} />
              {busy ? "Menghapus..." : "Ya, Hapus"}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
