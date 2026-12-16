"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api, fetchChoices } from "@/lib/api";

type NewsRow = {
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

export default function AdminBeritaPage() {
  const [rows, setRows] = useState<NewsRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryFilter, setCategoryFilter] = useState("");
  const [search, setSearch] = useState("");

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<NewsRow | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Berita");
  const [summary, setSummary] = useState("");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [localPreview, setLocalPreview] = useState("");
  const [isPublished, setIsPublished] = useState(true);
  const [isPinned, setIsPinned] = useState(false);
  const [pinningId, setPinningId] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");
  const [previewRow, setPreviewRow] = useState<NewsRow | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchChoices<NewsRow>("/admin/news");
      setRows(list);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memuat kabar & berita",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreateModal() {
    setEditing(null);
    setTitle("");
    setCategory("Berita");
    setSummary("");
    setContent("");
    setImageUrl("");
    setLocalPreview("");
    setIsPublished(true);
    setIsPinned(false);
    setIsPinned(false);
    setUploadError("");
    setFormOpen(true);
  }

  function openEditModal(row: NewsRow) {
    setEditing(row);
    setTitle(row.title || "");
    setCategory(row.category || "Berita");
    setSummary(row.summary || "");
    setContent(row.content || "");
    setImageUrl(row.image_url || "");
    setLocalPreview(resolveMediaUrl(row.image_url));
    setIsPublished(row.is_published !== false);
    setIsPinned(Boolean(row.is_pinned));
    setIsPinned(Boolean(row.is_pinned));
    setUploadError("");
    setFormOpen(true);
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    setLocalPreview(URL.createObjectURL(file));
    setUploadingImg(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const token = typeof window !== "undefined" ? (localStorage.getItem("aksara_token") || localStorage.getItem("ion_token") || localStorage.getItem("token") || localStorage.getItem("access_token") || "") : "";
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
        err instanceof Error ? err.message : "Gagal mengunggah foto sampul"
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
    setFeedback(null);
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
      if (editing) {
        await api(`/admin/news/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "ok", text: "Kabar / berita berhasil diperbarui." });
      } else {
        await api("/admin/news", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "ok", text: "Kabar / berita baru berhasil diterbitkan." });
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan berita",
      });
    } finally {
      setSaving(false);
    }
  }

  async function handleTogglePin(row: NewsRow) {
    setPinningId(row.id);
    setFeedback(null);
    try {
      await api(`/admin/news/${row.id}/pin`, { method: "POST" });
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
  }

  async function handleDelete(row: NewsRow) {
    if (!window.confirm(`Hapus berita "${row.title || "ini"}"?`)) return;
    setDeletingId(row.id);
    setFeedback(null);
    try {
      await api(`/admin/news/${row.id}`, { method: "DELETE" });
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
  }

  const filtered = useMemo(() => {
    return rows.filter((r) => {
      if (categoryFilter && (r.category || "Berita") !== categoryFilter) {
        return false;
      }
      if (search.trim()) {
        const q = search.toLowerCase();
        const hay = `${r.title || ""} ${r.summary || ""} ${r.content || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, categoryFilter, search]);

  const columns: Column<NewsRow>[] = [
    { key: "title", header: "Judul Kabar / Berita",
      render: (r) => {
        const thumb = resolveMediaUrl(r.image_url);
        return (
          <div className="flex items-center gap-3">
            {thumb ? (
              <img
                src={thumb}
                alt={r.title || "Berita"}
                className="h-11 w-16 shrink-0 rounded-lg border border-line object-cover"
              />
            ) : (
              <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-lg bg-foam text-sea">
                <Icon icon="solar:bell-bing-bold-duotone" width={20} height={20} />
              </div>
            )}
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {r.is_pinned ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#126AC8] px-2 py-0.5 text-[11px] font-semibold text-white">
                    <Icon icon="solar:pin-bold" width={12} height={12} />
                    Pinned
                  </span>
                ) : null}
                <div className="flex items-center gap-2">
                {r.is_pinned ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#126AC8] px-2 py-0.5 text-[11px] font-semibold text-white">
                    <Icon icon="solar:pin-bold" width={12} height={12} />
                    Pinned
                  </span>
                ) : null}
                <p className="truncate font-semibold text-ink">{r.title || "—"}</p>
              </div>
              </div>
              <p className="line-clamp-1 text-xs text-muted">
                {r.summary || r.content || "Tidak ada ringkasan"}
              </p>
            </div>
          </div>
        );
      },
    },
    { key: "category", header: "Kategori",
      render: (r) => {
        const cat = r.category || "Berita";
        return <Badge tone={categoryTone[cat] || "sea"}>{cat}</Badge>;
      },
    },
    { key: "status", header: "Status Publik",
      render: (r) =>
        r.is_published !== false ? (
          <Badge tone="success">Terbit di /berita</Badge>
        ) : (
          <Badge tone="muted">Draf</Badge>
        ),
    },
    { key: "created_at", header: "Tanggal",
      render: (r) => (
        <span className="text-xs text-muted">
          {r.created_at ? String(r.created_at).slice(0, 10) : "—"}
        </span>
      ),
    },
    { key: "actions", header: "Aksi",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={pinningId === r.id}
            onClick={() => void handleTogglePin(r)}
            className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition disabled:opacity-50 ${
              r.is_pinned
                ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            <Icon icon="solar:pin-bold" width={13} height={13} />
            {pinningId === r.id ? "..." : r.is_pinned ? "Dipin" : "Pin"}
          </button>
          <button
            type="button"
            onClick={() => setPreviewRow(r)}
            className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium !text-[#126AC8] hover:bg-[#126AC8] hover:!text-[#126AC8] hover:!bg-[#126AC8] hover:!text-white"
          >
            Lihat
          </button>
          <button
            type="button"
            onClick={() => openEditModal(r)}
            className="rounded-lg border border-line bg-surface px-2.5 py-1 text-xs font-medium text-sea hover:bg-[#126AC8] hover:text-white"
          >
            Edit
          </button>
          <button
            type="button"
            disabled={deletingId === r.id}
            onClick={() => void handleDelete(r)}
            className="rounded-lg bg-danger/10 px-2.5 py-1 text-xs font-medium text-danger hover:bg-danger/20 disabled:opacity-50"
          >
            {deletingId === r.id ? "..." : "Hapus"}
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Kabar & Berita Sekolah"
        description="Kelola liputan kegiatan, prestasi, dan artikel sekolah yang tampil pada halaman publik /berita."
        actions={[
          {
            label: "Tulis Berita Baru",
            icon: "solar:add-circle-bold-duotone",
            variant: "primary",
            onClick: openCreateModal,
          },
        ]}
      />

      {feedback ? (
        <div
          className={`soft-panel rounded-2xl border p-4 text-sm ${
            feedback.type === "ok"
              ? "border-success/30 bg-success/5 text-success"
              : "border-danger/30 bg-danger/5 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          {["", "Berita", "Prestasi", "Kegiatan", "Akademik", "Budaya"].map((cat) => (
            <button
              key={cat || "all"}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                categoryFilter === cat
                  ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              {cat || "Semua Kategori"}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul atau isi berita..."
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none focus:border-sea sm:w-64"
        />
      </div>

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Memuat daftar kabar & berita...
        </div>
      ) : (
        <DataTable
          rowKey={(r) => r.id}
          columns={columns}
          rows={filtered}
        />
      )}

      {formOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/50 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-ink">
                {editing ? "Edit Kabar / Berita" : "Tulis Kabar / Berita Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-xl bg-foam p-1.5 text-muted hover:text-ink"
              >
                <Icon icon="solar:close-circle-bold" width={20} height={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-ink">
                  Judul Berita *
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Contoh: Siswa ION EDU Raih Juara 1 Olimpiade Sains"
                  className="mt-1.5 w-full rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sea"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Kategori
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="mt-1.5 w-full rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sea"
                  >
                    <option value="Berita">Berita</option>
                    <option value="Prestasi">Prestasi</option>
                    <option value="Kegiatan">Kegiatan</option>
                    <option value="Akademik">Akademik</option>
                    <option value="Budaya">Budaya</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-ink">
                    Status Publikasi
                  </label>
                  <select
                    value={isPublished ? "true" : "false"}
                    onChange={(e) => setIsPublished(e.target.value === "true")}
                    className="mt-1.5 w-full rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sea"
                  >
                    <option value="true">Terbitkan ke Halaman Publik (/berita)</option>
                    <option value="false">Simpan sebagai Draf</option>
                  </select>
                </div>
              </div>

              <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-line bg-foam/70 px-4 py-3">
                <div>
                  <p className="text-xs font-semibold text-ink">
                    Sematkan berita penting ini di posisi paling atas (Pin)
                  </p>
                  <p className="text-[11px] text-muted">
                    Hanya Admin yang dapat membuat atau menyematkan berita utama di bagian teratas.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={isPinned}
                  onChange={(e) => setIsPinned(e.target.checked)}
                  className="h-4 w-4 accent-[#126AC8]"
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Foto Sampul Berita (Opsional)
                </label>
                <div className="mt-1.5 flex flex-wrap items-center gap-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={(e) => void handleFileChange(e)}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={uploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon icon="solar:gallery-add-bold-duotone" width={18} height={18} />
                    {uploadingImg ? "Mengunggah..." : "Pilih Foto Sampul"}
                  </Button>
                  {localPreview ? (
                    <button
                      type="button"
                      onClick={() => {
                        setImageUrl("");
                        setLocalPreview("");
                      }}
                      className="text-xs font-semibold text-danger hover:underline"
                    >
                      Hapus Foto
                    </button>
                  ) : null}
                </div>
                {uploadError ? (
                  <p className="mt-1 text-xs text-danger">{uploadError}</p>
                ) : null}
                {localPreview ? (
                  <img
                    src={localPreview}
                    alt="Preview sampul"
                    className="mt-2.5 max-h-44 w-full rounded-2xl border border-line object-cover"
                  />
                ) : null}
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Ringkasan Singkat
                </label>
                <input
                  type="text"
                  value={summary}
                  onChange={(e) => setSummary(e.target.value)}
                  placeholder="Ringkasan satu kalimat yang muncul di kartu berita..."
                  className="mt-1.5 w-full rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sea"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-ink">
                  Isi Artikel / Liputan
                </label>
                <textarea
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Tulis isi lengkap kabar atau berita sekolah..."
                  className="mt-1.5 w-full rounded-xl border border-line bg-mist px-3.5 py-2.5 text-sm text-ink outline-none focus:border-sea"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setFormOpen(false)}
                >
                  Batal
                </Button>
                <Button type="submit" variant="primary" disabled={saving || uploadingImg}>
                  {saving ? "Menyimpan..." : editing ? "Simpan Perubahan" : "Terbitkan Berita"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}

      {previewRow ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/50 p-4 backdrop-blur-xs">
          <div className="max-h-[85vh] w-full max-w-lg overflow-y-auto rounded-3xl border border-line bg-surface p-6 shadow-2xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <Badge tone={categoryTone[previewRow.category || "Berita"] || "sea"}>
                  {previewRow.category || "Berita"}
                </Badge>
                <h3 className="mt-2 font-display text-xl font-bold text-ink">
                  {previewRow.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRow(null)}
                className="rounded-xl bg-foam p-1.5 text-muted hover:text-ink"
              >
                <Icon icon="solar:close-circle-bold" width={20} height={20} />
              </button>
            </div>
            {resolveMediaUrl(previewRow.image_url) ? (
              <img
                src={resolveMediaUrl(previewRow.image_url)}
                alt={previewRow.title || "Berita"}
                className="mt-4 max-h-64 w-full rounded-2xl border border-line object-cover"
              />
            ) : null}
            {previewRow.summary ? (
              <p className="mt-4 text-sm font-medium text-ink">{previewRow.summary}</p>
            ) : null}
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
              {previewRow.content || "—"}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
