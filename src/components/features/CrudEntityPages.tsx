"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, fetchChoices } from "@/lib/api";
import { confirmDelete } from "@/lib/swal";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

function choiceLabel(row: CrudRow): string {
  return String(
    row.full_name ?? row.name ?? row.title ?? row.label ?? row.id ?? "-",
  );
}

function defaultItemName(row: CrudRow): string {
  return String(
    row.full_name ?? row.name ?? row.title ?? row.label ?? row.id ?? "-",
  );
}

function normalizeOptions(
  opts?: { value: string; label: string }[] | string[],
): { value: string; label: string }[] {
  if (!opts) return [];
  return opts.map((o) =>
    typeof o === "string" ? { value: o, label: o } : o,
  );
}

function unwrapRecord<T extends CrudRow>(raw: unknown): T | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if ("id" in obj && obj.id !== undefined && obj.id !== null) {
    return obj as T;
  }
  if (obj.data && typeof obj.data === "object" && !Array.isArray(obj.data)) {
    const inner = obj.data as Record<string, unknown>;
    if ("id" in inner && inner.id !== undefined && inner.id !== null) {
      return inner as T;
    }
  }
  for (const val of Object.values(obj)) {
    if (val && typeof val === "object" && !Array.isArray(val)) {
      const nested = val as Record<string, unknown>;
      if ("id" in nested && nested.id !== undefined && nested.id !== null) {
        return nested as T;
      }
    }
  }
  return null;
}

function formatInputValue(field: CrudField, raw: unknown): string {
  if (raw === undefined || raw === null) return "";
  const str = String(raw);
  if (field.type === "date" && str.length >= 10) {
    return str.slice(0, 10);
  }
  return str;
}

export function CrudFormPage({
  mode,
  title,
  description,
  endpoint,
  basePath,
  fields,
  addLabel,
  getItemName = defaultItemName,
}: {
  mode: "create" | "edit";
  title: string;
  description?: string;
  endpoint: string;
  basePath: string;
  fields: CrudField[];
  addLabel?: string;
  getItemName?: (row: CrudRow) => string;
}) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? params.id : "";

  const [choices, setChoices] = useState<Record<string, CrudRow[]>>({});
  const [values, setValues] = useState<Record<string, string>>(() => {
    const init: Record<string, string> = {};
    for (const f of fields) init[f.name] = "";
    return init;
  });
  const [recordLabel, setRecordLabel] = useState("");
  const [loadingInit, setLoadingInit] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sources = useMemo(() => {
    const set = new Set<string>();
    for (const f of fields) if (f.source) set.add(f.source);
    return Array.from(set);
  }, [fields]);

  useEffect(() => {
    let active = true;
    for (const src of sources) {
      fetchChoices<CrudRow>(src)
        .then((items) => {
          if (active) setChoices((prev) => ({ ...prev, [src]: items }));
        })
        .catch(() => {
          // Biarkan form tetap tampil walau salah satu sumber pilihan gagal
        });
    }
    return () => {
      active = false;
    };
  }, [sources]);

  useEffect(() => {
    if (mode !== "edit" || !rawId) return;
    let active = true;
    setLoadingInit(true);
    setError("");
    api<unknown>(`${endpoint}/${encodeURIComponent(rawId)}`)
      .then((res) => {
        if (!active) return;
        const rec = unwrapRecord<CrudRow>(res);
        if (!rec) {
          throw new Error("Data tidak ditemukan.");
        }
        const next: Record<string, string> = {};
        for (const f of fields) {
          next[f.name] = formatInputValue(f, rec[f.name]);
        }
        setValues(next);
        setRecordLabel(getItemName(rec));
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat data");
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [mode, rawId, endpoint, fields, getItemName]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {};
      for (const field of fields) {
        const val = values[field.name] ?? "";
        if (field.type === "number") {
          payload[field.name] = val === "" ? null : Number(val);
        } else {
          payload[field.name] = val === "" ? undefined : val;
        }
      }

      if (mode === "edit") {
        await api(`${endpoint}/${encodeURIComponent(rawId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        router.push(`${basePath}/${encodeURIComponent(rawId)}`);
      } else {
        const res = await api<unknown>(endpoint, {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const created = unwrapRecord<CrudRow>(res);
        router.push(
          created?.id
            ? `${basePath}/${encodeURIComponent(String(created.id))}`
            : basePath,
        );
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan data");
    } finally {
      setSaving(false);
    }
  }

  const backHref =
    mode === "edit" && rawId ? `${basePath}/${encodeURIComponent(rawId)}` : basePath;

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
        >
          <Icon icon="solar:arrow-left-bold" width={14} height={14} />
          {mode === "edit" ? "Kembali ke Detail" : `Kembali ke ${title}`}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "edit" ? `Ubah ${title}` : addLabel || `Tambah ${title}`}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {description ??
            (mode === "edit"
              ? `Perbarui informasi ${recordLabel || "data ini"}.`
              : "Isi formulir berikut untuk menambahkan data baru.")}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="soft-panel rounded-2xl p-6">
        {loadingInit ? (
          <p className="py-8 text-center text-sm text-muted">Memuat formulir...</p>
        ) : (
          <form
            onSubmit={(e) => void handleSubmit(e)}
            className="grid gap-4 sm:grid-cols-2"
          >
            {fields.map((field) => {
              const isSelect = Boolean(field.source || field.options);
              const selectOptions = field.source
                ? (choices[field.source] ?? []).map((item) => ({
                    value: String(item.id),
                    label: choiceLabel(item),
                  }))
                : normalizeOptions(field.options);
              const val = values[field.name] ?? "";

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
                      value={val}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                    >
                      <option value="">Pilih {field.label.toLowerCase()}</option>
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
                      value={val}
                      onChange={(e) =>
                        setValues((prev) => ({ ...prev, [field.name]: e.target.value }))
                      }
                      placeholder={field.placeholder}
                      rows={4}
                      className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                    />
                  ) : (
                    <>
                      <input
                        type={field.type ?? "text"}
                        inputMode={field.inputMode}
                        minLength={field.minLength}
                        maxLength={field.maxLength}
                        pattern={field.pattern}
                        title={field.helperText}
                        required={field.required}
                        value={val}
                        onChange={(e) => {
                          let next = e.target.value;
                          if (field.digitsOnly) next = next.replace(/\D/g, "");
                          if (field.maxLength !== undefined) next = next.slice(0, field.maxLength);
                          setValues((prev) => ({ ...prev, [field.name]: next }));
                        }}
                        placeholder={field.placeholder}
                        className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] placeholder:text-muted/60 focus:border-sea focus:outline-none focus:ring-2 focus:ring-sea/15"
                      />
                      {field.helperText ? (
                        <span className="mt-1 block text-[11px] font-normal text-muted">
                          {field.helperText}
                        </span>
                      ) : null}
                    </>
                  )}
                </label>
              );
            })}

            <div className="mt-2 flex items-center justify-end gap-2 border-t border-line/70 pt-4 sm:col-span-2">
              <Link
                href={backHref}
                className="rounded-xl border border-line bg-white px-4 py-2 text-sm font-semibold text-muted transition hover:text-ink"
              >
                Batal
              </Link>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Menyimpan..."
                  : mode === "edit"
                    ? "Simpan Perubahan"
                    : "Simpan Data"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export function CrudDetailPage<T extends CrudRow>({
  title,
  endpoint,
  basePath,
  detailFields,
  getItemName = defaultItemName,
  extraSection,
}: {
  title: string;
  endpoint: string;
  basePath: string;
  detailFields: DetailField<T>[];
  getItemName?: (row: T) => string;
  extraSection?: (row: T) => React.ReactNode;
}) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? params.id : "";

  const [item, setItem] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!rawId) return;
    setLoading(true);
    setError("");
    try {
      const res = await api<unknown>(`${endpoint}/${encodeURIComponent(rawId)}`);
      const rec = unwrapRecord<T>(res);
      if (!rec) throw new Error("Data tidak ditemukan.");
      setItem(rec);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail data");
    } finally {
      setLoading(false);
    }
  }, [endpoint, rawId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete() {
    if (!item) return;
    const label = getItemName(item) || "data ini";
    const ok = await confirmDelete(
      `Hapus "${label}"?`,
      "Tindakan ini tidak dapat dibatalkan.",
    );
    if (!ok) return;
    setDeleting(true);
    setError("");
    try {
      await api(`${endpoint}/${encodeURIComponent(String(item.id))}`, {
        method: "DELETE",
      });
      router.push(basePath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus data");
      setDeleting(false);
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
          >
            <Icon icon="solar:arrow-left-bold" width={14} height={14} />
            Kembali ke {title}
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            {item ? getItemName(item) : loading ? "Memuat..." : `Detail ${title}`}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Informasi lengkap {title.toLowerCase()}.
          </p>
        </div>

        {item ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${basePath}/${encodeURIComponent(String(item.id))}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8]"
            >
              <Icon icon="solar:pen-bold-duotone" width={15} height={15} />
              Ubah
            </Link>
            <button
              type="button"
              disabled={deleting}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
            >
              <Icon
                icon="solar:trash-bin-trash-bold-duotone"
                width={15}
                height={15}
              />
              {deleting ? "Menghapus..." : "Hapus"}
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="soft-panel rounded-2xl p-6">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted">Memuat detail...</p>
        ) : !item ? (
          <p className="py-8 text-center text-sm text-muted">
            Data tidak ditemukan atau sudah dihapus.
          </p>
        ) : (
          <div className="space-y-5">
            <dl className="grid gap-4 sm:grid-cols-2">
              {detailFields.map((df) => (
                <div
                  key={df.label}
                  className="rounded-xl border border-line/70 bg-white/70 px-4 py-3"
                >
                  <dt className="text-xs font-medium text-muted">{df.label}</dt>
                  <dd className="mt-1 break-words text-sm font-semibold text-ink">
                    {df.render(item)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>

      {item && extraSection ? extraSection(item) : null}
    </div>
  );
}
