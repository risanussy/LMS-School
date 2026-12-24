"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type MaterialItem = {
  id: string;
  class_id?: string;
  class_name?: string;
  subject_id?: string;
  subject_name?: string;
  teacher_id?: string;
  teacher_name?: string;
  title?: string;
  description?: string;
  content?: string;
  file_url?: string;
  created_at?: string;
  updated_at?: string;
};

type MaterialsResponse = {
  count?: number;
  materials?: MaterialItem[];
};

function resolveFileUrl(raw?: string): string {
  const val = (raw || "").trim();
  if (!val) return "";
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  return val.startsWith("/") ? val : `/${val}`;
}

function fmtDate(raw?: string): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function SiswaMaterialsView() {
  const [items, setItems] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [classFilter, setClassFilter] = useState("all");
  const [selected, setSelected] = useState<MaterialItem | null>(null);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<MaterialsResponse | MaterialItem[]>("/materials");
      const list = Array.isArray(res) ? res : (res?.materials ?? []);
      setItems(list);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memuat materi pembelajaran.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const classOptions = useMemo(() => {
    const names = items
      .map((i) => (i.class_name || "").trim())
      .filter(Boolean);
    return Array.from(new Set(names)).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (classFilter !== "all" && (item.class_name || "") !== classFilter) {
        return false;
      }
      if (!q) return true;
      return (
        (item.title || "").toLowerCase().includes(q) ||
        (item.description || "").toLowerCase().includes(q) ||
        (item.class_name || "").toLowerCase().includes(q) ||
        (item.subject_name || "").toLowerCase().includes(q) ||
        (item.teacher_name || "").toLowerCase().includes(q)
      );
    });
  }, [items, search, classFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * limit, safePage * limit),
    [filtered, safePage, limit],
  );

  const withFileCount = useMemo(
    () => items.filter((i) => Boolean((i.file_url || "").trim())).length,
    [items],
  );

  const columns: Column<MaterialItem>[] = useMemo(
    () => [
      {
        key: "title",
        header: "Judul Materi",
        render: (r) => (
          <div className="max-w-md">
            <p className="font-semibold text-ink">{r.title || "-"}</p>
            {r.description ? (
              <p className="mt-0.5 line-clamp-2 text-xs text-muted">
                {r.description}
              </p>
            ) : null}
          </div>
        ),
      },
      {
        key: "class_name",
        header: "Kelas",
        render: (r) => (
          <div className="space-y-1">
            <Badge tone="sea">{r.class_name || "-"}</Badge>
            {r.subject_name ? (
              <p className="text-xs text-muted">{r.subject_name}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "updated_at",
        header: "Diperbarui",
        render: (r) => (
          <span className="text-sm text-muted">
            {fmtDate(r.updated_at || r.created_at)}
          </span>
        ),
      },
      {
        key: "file_url",
        header: "Lampiran",
        render: (r) => {
          const url = resolveFileUrl(r.file_url);
          if (!url) return <span className="text-xs text-muted">-</span>;
          return (
            <div className="flex flex-wrap items-center gap-1.5">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-semibold text-sea transition hover:bg-foam"
              >
                <Icon icon="solar:eye-bold-duotone" width={14} height={14} />
                Lihat
              </a>
              <a
                href={url}
                download
                className="inline-flex items-center gap-1 rounded-lg bg-sea/10 px-2.5 py-1 text-xs font-semibold text-sea transition hover:bg-sea/20"
              >
                <Icon
                  icon="solar:download-minimalistic-bold-duotone"
                  width={14}
                  height={14}
                />
                Unduh
              </a>
            </div>
          );
        },
      },
      {
        key: "action",
        header: "Isi",
        render: (r) => {
          const active = selected?.id === r.id;
          const hasText = Boolean(
            (r.content || "").trim() || (r.description || "").trim(),
          );
          if (!hasText) return <span className="text-xs text-muted">-</span>;
          return (
            <button
              type="button"
              onClick={() => setSelected(active ? null : r)}
              className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                active
                  ? "bg-sea text-white"
                  : "border border-line bg-white text-ink hover:bg-foam"
              }`}
            >
              {active ? "Tutup" : "Baca"}
            </button>
          );
        },
      },
    ],
    [selected],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Materi Pembelajaran"
        description="Daftar bahan ajar, catatan pelajaran, dan berkas lampiran dari guru."
        actions={[
          {
            label: loading ? "Memuat..." : "Muat Ulang",
            icon: "solar:refresh-bold",
            variant: "primary",
            onClick: () => void load(),
            disabled: loading,
          },
        ]}
      />

      {error ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Materi"
          value={String(items.length)}
          hint="Bahan ajar tersedia"
          icon="solar:book-2-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Dengan Lampiran"
          value={String(withFileCount)}
          hint="Siap dilihat & diunduh"
          icon="solar:document-text-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Kelas Terkait"
          value={String(classOptions.length)}
          hint="Rombongan belajar"
          icon="solar:buildings-2-bold-duotone"
          tone="ink"
        />
      </div>

      {selected ? (
        <div className="soft-panel rounded-2xl border border-sea/25 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="sea">{selected.class_name || "Materi"}</Badge>
                <span className="text-xs text-muted">
                  Diperbarui {fmtDate(selected.updated_at || selected.created_at)}
                </span>
              </div>
              <h2 className="mt-2 font-display text-xl font-semibold text-ink">
                {selected.title || "-"}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="rounded-xl border border-line bg-white px-3 py-1.5 text-xs font-semibold text-muted hover:bg-foam hover:text-ink"
            >
              Tutup Detail
            </button>
          </div>
          {selected.description ? (
            <p className="mt-3 text-sm text-muted">{selected.description}</p>
          ) : null}
          {selected.content ? (
            <div className="mt-3 whitespace-pre-line rounded-xl border border-line/70 bg-foam/40 p-4 text-sm leading-relaxed text-ink">
              {selected.content}
            </div>
          ) : null}
          {resolveFileUrl(selected.file_url) ? (
            <div className="mt-4 flex flex-wrap gap-2">
              <a
                href={resolveFileUrl(selected.file_url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-sea hover:bg-foam"
              >
                <Icon icon="solar:eye-bold-duotone" width={16} height={16} />
                Buka Lampiran
              </a>
              <a
                href={resolveFileUrl(selected.file_url)}
                download
                className="inline-flex items-center gap-1.5 rounded-xl bg-sea px-3.5 py-2 text-xs font-semibold text-white hover:opacity-90"
              >
                <Icon
                  icon="solar:download-minimalistic-bold-duotone"
                  width={16}
                  height={16}
                />
                Unduh Lampiran
              </a>
            </div>
          ) : null}
        </div>
      ) : null}

      <PaginatedTable
        columns={columns}
        rows={pagedRows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada materi pembelajaran"
        emptyDescription="Materi baru akan tampil di sini setelah guru mengunggahnya."
        search={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
          placeholder: "Cari judul, deskripsi, atau kelas...",
        }}
        toolbarExtra={
          classOptions.length > 0 ? (
            <select
              value={classFilter}
              onChange={(e) => {
                setClassFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sea"
            >
              <option value="all">Semua Kelas</option>
              {classOptions.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          ) : undefined
        }
        pagination={{
          page: safePage,
          limit,
          total: filtered.length,
          onPageChange: setPage,
          onLimitChange: (next) => {
            setLimit(next);
            setPage(1);
          },
        }}
      />
    </div>
  );
}
