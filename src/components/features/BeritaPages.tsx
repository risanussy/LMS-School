"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RowActions } from "@/app/admin/_components/RowActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { API_URL, api } from "@/lib/api";
import { confirmDelete } from "@/lib/swal";

export type NewsRow = {
  id: string;
  title?: string;
  slug?: string;
  category?: string;
  summary?: string;
  content?: string;
  image_url?: string;
  is_published?: boolean;
  is_pinned?: boolean;
  created_at?: string;
};

const BASE_PATH = "/admin/berita";
const CATEGORIES = ["Berita", "Prestasi", "Kegiatan", "Akademik", "Budaya"] as const;

const categoryTone: Record<string, "sea" | "accent" | "success" | "muted"> = {
  Berita: "sea",
  Prestasi: "success",
  Kegiatan: "accent",
  Akademik: "sea",
  Budaya: "muted",
};

function resolveMediaUrl(raw?: string): string {
  const val = (raw || "").trim();
  if (!val) return "";
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  if (typeof window !== "undefined") {
    try {
      const origin = new URL(API_URL, window.location.origin).origin;
      return `${origin}${val.startsWith("/") ? val : `/${val}`}`;
    } catch {
      return val;
    }
  }
  return val;
}

function formatDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

async function fetchNewsList(): Promise<NewsRow[]> {
  const raw = await api<unknown>("/admin/news");
  if (Array.isArray(raw)) return raw as NewsRow[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of ["news", "data", "items"]) {
      if (Array.isArray(obj[key])) return obj[key] as NewsRow[];
    }
  }
  return [];
}

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  for (const key of ["aksara_token", "ion_token", "token", "access_token"]) {
    const val = localStorage.getItem(key);
    if (val) return val;
  }
  return "";
}

function unwrapCreatedId(raw: unknown): string {
  if (!raw || typeof raw !== "object") return "";
  const obj = raw as Record<string, unknown>;
  if (obj.id !== undefined && obj.id !== null) return String(obj.id);
  for (const key of ["news", "data"]) {
    const nested = obj[key];
    if (nested && typeof nested === "object" && "id" in nested) {
      const nid = (nested as Record<string, unknown>).id;
      if (nid !== undefined && nid !== null) return String(nid);
    }
  }
  return "";
}

/* ==================== 1. LIST BERITA ==================== */
export function NewsListPage() {
  const [rows, setRows] = useState<NewsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("Semua");
  const [search, setSearch] = useState("");
  const [pinningId, setPinningId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchNewsList();
      setRows(list);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memuat kabar / berita",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleTogglePin = useCallback(
    async (row: NewsRow) => {
      setPinningId(row.id);
      setFeedback(null);
      try {
        await api(`/admin/news/${encodeURIComponent(row.id)}/pin`, { method: "POST" });
        setFeedback({
          type: "ok",
          text: row.is_pinned
            ? "Sematan berita dilepas."
            : "Berita penting disematkan di posisi paling atas.",
        });
        await load();
      } catch (err) {
        setFeedback({
          type: "err",
          text: err instanceof Error ? err.message : "Gagal mengubah status pin berita",
        });
      } finally {
        setPinningId("");
      }
    },
    [load],
  );

  const handleDelete = useCallback(
    async (row: NewsRow) => {
      if (!(await confirmDelete(`Hapus berita "${row.title || "ini"}"?`))) return;
      setDeletingId(row.id);
      setFeedback(null);
      try {
        await api(`/admin/news/${encodeURIComponent(row.id)}`, { method: "DELETE" });
        setFeedback({ type: "ok", text: "Berita berhasil dihapus." });
        await load();
      } catch (err) {
        setFeedback({
          type: "err",
          text: err instanceof Error ? err.message : "Gagal menghapus berita",
        });
      } finally {
        setDeletingId("");
      }
    },
    [load],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const cat = r.category || "Berita";
      if (categoryFilter !== "Semua" && cat !== categoryFilter) return false;
      if (!q) return true;
      const hay = `${r.title || ""} ${r.summary || ""} ${r.content || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, categoryFilter, search]);

  const columns = useMemo<Column<NewsRow>[]>(
    () => [
      {
        key: "title",
        header: "Judul Kabar / Berita",
        render: (r) => {
          const thumb = resolveMediaUrl(r.image_url);
          return (
            <div className="flex items-start gap-3">
              {thumb ? (
                <img
                  src={thumb}
                  alt={r.title || "Sampul berita"}
                  className="h-12 w-16 shrink-0 rounded-lg border border-line object-cover"
                />
              ) : (
                <div className="flex h-12 w-16 shrink-0 items-center justify-center rounded-lg border border-line bg-foam text-muted">
                  <Icon icon="solar:gallery-bold-duotone" width={18} height={18} />
                </div>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Link
                    href={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
                    className="font-semibold text-ink hover:text-[#126AC8]"
                  >
                    {r.title || "Tanpa judul"}
                  </Link>
                  {r.is_pinned ? (
                    <Badge tone="accent">Dipin</Badge>
                  ) : null}
                </div>
                <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted">
                  {r.summary || r.content || "Tidak ada ringkasan"}
                </p>
              </div>
            </div>
          );
        },
      },
      {
        key: "category",
        header: "Kategori",
        render: (r) => {
          const cat = r.category || "Berita";
          return <Badge tone={categoryTone[cat] || "sea"}>{cat}</Badge>;
        },
      },
      {
        key: "status",
        header: "Status Publik",
        render: (r) =>
          r.is_published !== false ? (
            <Badge tone="success">Terbit</Badge>
          ) : (
            <Badge tone="muted">Draf</Badge>
          ),
      },
      {
        key: "created_at",
        header: "Tanggal",
        className: "whitespace-nowrap text-xs text-muted",
        render: (r) => formatDate(r.created_at),
      },
      {
        key: "actions",
        header: "Aksi",
        className: "w-[1%] whitespace-nowrap",
        render: (r) => (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={pinningId === r.id || deletingId === r.id}
              onClick={() => void handleTogglePin(r)}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
                r.is_pinned
                  ? "bg-amber-100 text-amber-800 hover:bg-amber-200"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              <Icon icon="solar:bookmark-bold-duotone" width={14} height={14} />
              {pinningId === r.id ? "..." : r.is_pinned ? "Dipin" : "Pin"}
            </button>
            <RowActions
              view
              disabled={deletingId === r.id}
              viewHref={`${BASE_PATH}/${encodeURIComponent(r.id)}`}
              editHref={`${BASE_PATH}/${encodeURIComponent(r.id)}/edit`}
              onDelete={() => void handleDelete(r)}
            />
          </div>
        ),
      },
    ],
    [pinningId, deletingId, handleTogglePin, handleDelete],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Kabar &amp; Berita
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Kelola artikel, prestasi, dan kegiatan yang tampil di halaman publik sekolah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="secondary" disabled={loading} onClick={() => void load()}>
            <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
            Muat ulang
          </Button>
          <Link
            href={`${BASE_PATH}/tambah`}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-[#0E56A3]"
          >
            <Icon icon="solar:add-circle-bold-duotone" width={18} height={18} />
            Tulis Berita
          </Link>
        </div>
      </div>

      {feedback ? (
        <div
          className={`rounded-xl border px-4 py-3 text-xs font-medium ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-red-200 bg-red-50 text-red-700"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <DataTable<NewsRow>
        key={`${categoryFilter}-${search}`}
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada kabar / berita"
        emptyDescription="Tulis berita baru atau ubah filter kategori dan kata kunci pencarian."
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {["Semua", ...CATEGORIES].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoryFilter(cat)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    categoryFilter === cat
                      ? "bg-[#126AC8] text-white shadow-xs"
                      : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul atau isi berita..."
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
            />
          </div>
        }
      />
    </div>
  );
}

/* ==================== 2. FORM CREATE / EDIT BERITA ==================== */
export function NewsFormPage({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const blobUrlRef = useRef<string>("");

  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Berita");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [localPreview, setLocalPreview] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [isPinned, setIsPinned] = useState(false);

  const [loadingInit, setLoadingInit] = useState(mode === "edit");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    };
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !rawId) return;
    let active = true;
    setLoadingInit(true);
    setError("");
    fetchNewsList()
      .then((list) => {
        if (!active) return;
        const found = list.find((r) => String(r.id) === rawId);
        if (!found) {
          setError("Berita tidak ditemukan.");
          return;
        }
        setTitle(found.title || "");
        setCategory(found.category || "Berita");
        setSummary(found.summary || "");
        setContent(found.content || "");
        setImageUrl(found.image_url || "");
        setLocalPreview(resolveMediaUrl(found.image_url));
        setIsPublished(found.is_published !== false);
        setIsPinned(Boolean(found.is_pinned));
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat data berita");
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [mode, rawId]);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    if (blobUrlRef.current) URL.revokeObjectURL(blobUrlRef.current);
    const nextBlob = URL.createObjectURL(file);
    blobUrlRef.current = nextBlob;
    setLocalPreview(nextBlob);
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const token = getAuthToken();
      const res = await fetch(`${API_URL}/admin/news/upload-image`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || "Gagal mengunggah foto sampul");
      }
      const savedPath = data.url || data.image_url || "";
      setImageUrl(savedPath);
      setLocalPreview(resolveMediaUrl(savedPath));
    } catch (err) {
      setLocalPreview(resolveMediaUrl(imageUrl));
      setUploadError(
        err instanceof Error ? err.message : "Gagal mengunggah foto sampul",
      );
    } finally {
      setUploadingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: title.trim(),
        category,
        summary: summary.trim(),
        content: content.trim(),
        image_url: imageUrl.trim(),
        is_published: isPublished,
        is_pinned: isPinned,
      };
      if (mode === "edit") {
        await api(`/admin/news/${encodeURIComponent(rawId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        router.push(`${BASE_PATH}/${encodeURIComponent(rawId)}`);
      } else {
        const res = await api<unknown>("/admin/news", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const newId = unwrapCreatedId(res);
        router.push(newId ? `${BASE_PATH}/${encodeURIComponent(newId)}` : BASE_PATH);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan berita");
    } finally {
      setSaving(false);
    }
  }

  const backHref =
    mode === "edit" && rawId ? `${BASE_PATH}/${encodeURIComponent(rawId)}` : BASE_PATH;
  const previewSrc = localPreview || resolveMediaUrl(imageUrl);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <Link
          href={backHref}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
        >
          <Icon icon="solar:arrow-left-bold" width={14} height={14} />
          {mode === "edit" ? "Kembali ke Detail Berita" : "Kembali ke Daftar Berita"}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "edit" ? "Edit Kabar / Berita" : "Tulis Kabar / Berita Baru"}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {mode === "edit"
            ? "Perbarui judul, foto sampul, status tayang, dan isi berita."
            : "Isi formulir berikut untuk menerbitkan atau menyimpan draf berita sekolah."}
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
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Judul Kabar / Berita <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Siswa ION EDU Raih Juara 1 Olimpiade Sains"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Kategori
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Status Tayang
                </label>
                <select
                  value={isPublished ? "true" : "false"}
                  onChange={(e) => setIsPublished(e.target.value === "true")}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
                >
                  <option value="true">Terbitkan ke Halaman Publik (/berita)</option>
                  <option value="false">Simpan sebagai Draf</option>
                </select>
              </div>
            </div>

            <label className="flex items-center gap-2.5 rounded-xl border border-line/80 bg-foam/40 px-3.5 py-2.5 text-sm font-medium text-ink">
              <input
                type="checkbox"
                checked={isPinned}
                onChange={(e) => setIsPinned(e.target.checked)}
                className="h-4 w-4 rounded border-line accent-[#126AC8]"
              />
              Sematkan berita ini di posisi paling atas
            </label>

            <div className="space-y-2 rounded-xl border border-line/80 bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-ink">
                  Foto Sampul
                </label>
                {previewSrc ? (
                  <button
                    type="button"
                    onClick={() => {
                      setImageUrl("");
                      setLocalPreview("");
                    }}
                    className="text-xs font-semibold text-red-600 hover:underline"
                  >
                    Hapus Gambar
                  </button>
                ) : null}
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleFileChange(e)}
                className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF3FD] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#126AC8] hover:file:bg-[#126AC8] hover:file:text-white"
              />
              {uploadingImg ? (
                <p className="text-xs text-[#126AC8]">Mengunggah foto sampul...</p>
              ) : null}
              {uploadError ? (
                <p className="text-xs font-medium text-red-600">{uploadError}</p>
              ) : null}
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="Pratinjau sampul"
                  className="mt-2 max-h-56 w-full rounded-xl border border-line object-cover"
                />
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Ringkasan Singkat
              </label>
              <input
                type="text"
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                placeholder="Ringkasan satu kalimat yang muncul di kartu berita..."
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Isi Lengkap Berita
              </label>
              <textarea
                rows={8}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis isi lengkap kabar atau berita sekolah..."
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-line/70 pt-4">
              <Link
                href={backHref}
                className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted transition hover:text-ink"
              >
                Batal
              </Link>
              <Button type="submit" disabled={saving || uploadingImg}>
                {saving
                  ? "Menyimpan..."
                  : mode === "edit"
                    ? "Simpan Perubahan"
                    : "Terbitkan Berita"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ==================== 3. DETAIL BERITA ==================== */
export function NewsDetailPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [item, setItem] = useState<NewsRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    if (!rawId) return;
    setLoading(true);
    setError("");
    try {
      const list = await fetchNewsList();
      const found = list.find((r) => String(r.id) === rawId) ?? null;
      if (!found) setError("Berita tidak ditemukan.");
      setItem(found);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail berita");
    } finally {
      setLoading(false);
    }
  }, [rawId]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleTogglePin() {
    if (!item) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api(`/admin/news/${encodeURIComponent(item.id)}/pin`, { method: "POST" });
      setNotice(
        item.is_pinned
          ? "Sematan berita dilepas."
          : "Berita disematkan di posisi paling atas.",
      );
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengubah status pin berita");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete() {
    if (!item) return;
    if (!(await confirmDelete(`Hapus berita "${item.title || "ini"}"?`))) return;
    setBusy(true);
    setError("");
    try {
      await api(`/admin/news/${encodeURIComponent(item.id)}`, { method: "DELETE" });
      router.push(BASE_PATH);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus berita");
      setBusy(false);
    }
  }

  const coverUrl = resolveMediaUrl(item?.image_url);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={BASE_PATH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
          >
            <Icon icon="solar:arrow-left-bold" width={14} height={14} />
            Kembali ke Daftar Berita
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            {item ? item.title || "Tanpa judul" : loading ? "Memuat..." : "Detail Berita"}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Pratinjau lengkap kabar / berita beserta status publikasi dan kode referensi.
          </p>
        </div>

        {item ? (
          <div className="flex flex-wrap items-center gap-2">
            {item.is_published !== false && item.slug ? (
              <Link
                href={`/berita/${encodeURIComponent(item.slug)}`}
                target="_blank"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#EAF3FD] px-3.5 py-2 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:eye-bold-duotone" width={15} height={15} />
                Halaman Publik
              </Link>
            ) : null}
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleTogglePin()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8] disabled:opacity-50"
            >
              <Icon icon="solar:bookmark-bold-duotone" width={15} height={15} />
              {item.is_pinned ? "Lepas Pin" : "Sematkan"}
            </button>
            <Link
              href={`${BASE_PATH}/${encodeURIComponent(item.id)}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8]"
            >
              <Icon icon="solar:pen-bold-duotone" width={15} height={15} />
              Ubah
            </Link>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDelete()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
            >
              <Icon icon="solar:trash-bin-trash-bold-duotone" width={15} height={15} />
              Hapus
            </button>
          </div>
        ) : null}
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {notice}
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
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={categoryTone[item.category || "Berita"] || "sea"}>
                {item.category || "Berita"}
              </Badge>
              <Badge tone={item.is_published !== false ? "success" : "muted"}>
                {item.is_published !== false ? "Terbit" : "Draf"}
              </Badge>
              {item.is_pinned ? <Badge tone="accent">Dipin di Atas</Badge> : null}
              <span className="text-xs text-muted">
                Dibuat: {formatDate(item.created_at)}
              </span>
            </div>

            {coverUrl ? (
              <img
                src={coverUrl}
                alt={item.title || "Sampul berita"}
                className="max-h-96 w-full rounded-2xl border border-line object-cover"
              />
            ) : null}

            {item.summary ? (
              <p className="rounded-xl border border-line/70 bg-foam/50 px-4 py-3 text-sm font-medium text-ink">
                {item.summary}
              </p>
            ) : null}

            <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {item.content || "Belum ada isi lengkap."}
            </div>

            <dl className="grid gap-4 border-t border-line/70 pt-4 sm:grid-cols-2">
              <div className="rounded-xl border border-line/70 bg-foam/50 px-4 py-3">
                <dt className="text-xs font-medium text-muted">Slug</dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">
                  {item.slug || "—"}
                </dd>
              </div>
              <div className="rounded-xl border border-line/70 bg-foam/50 px-4 py-3">
                <dt className="text-xs font-medium text-muted">ID / Kode Referensi</dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">
                  {item.id}
                </dd>
              </div>
            </dl>
          </div>
        )}
      </div>
    </div>
  );
}
