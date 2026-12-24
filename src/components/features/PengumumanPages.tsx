"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { RowActions } from "@/app/admin/_components/RowActions";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { API_URL, api } from "@/lib/api";
import { confirmDelete } from "@/lib/swal";

export type AnnouncementRow = {
  id: string;
  title?: string;
  content?: string;
  target_role?: string;
  image_url?: string;
  display_mode?: "popup" | "inbox" | string;
  created_at?: string;
};

const BASE_PATH = "/admin/pengumuman";
const TARGET_ROLES = ["Semua", "Guru", "Siswa", "Orang Tua"] as const;

const roleTone: Record<string, "sea" | "accent" | "success" | "muted"> = {
  Semua: "sea",
  Guru: "accent",
  Siswa: "success",
  "Orang Tua": "muted",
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

async function fetchAnnouncementList(): Promise<AnnouncementRow[]> {
  const raw = await api<unknown>("/admin/announcements");
  if (Array.isArray(raw)) return raw as AnnouncementRow[];
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    for (const key of ["announcements", "items", "data"]) {
      if (Array.isArray(obj[key])) return obj[key] as AnnouncementRow[];
    }
  }
  return [];
}

function unwrapAnnouncement(raw: unknown): AnnouncementRow | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const obj = raw as Record<string, unknown>;
  if (obj.id !== undefined && obj.id !== null) return obj as AnnouncementRow;
  for (const key of ["announcement", "data"]) {
    const nested = obj[key];
    if (nested && typeof nested === "object" && !Array.isArray(nested) && "id" in nested) {
      return nested as AnnouncementRow;
    }
  }
  return null;
}

async function fetchAnnouncementById(id: string): Promise<AnnouncementRow | null> {
  const raw = await api<unknown>(`/admin/announcements/${encodeURIComponent(id)}`);
  const direct = unwrapAnnouncement(raw);
  if (direct) return direct;
  const list = await fetchAnnouncementList();
  return list.find((r) => String(r.id) === id) ?? null;
}

function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  for (const k of ["aksara_token", "ion_token", "token", "access_token", "auth_token", "jwt"]) {
    const v = localStorage.getItem(k);
    if (v) return v;
  }
  return null;
}

/* ==================== 1. LIST PENGUMUMAN ==================== */
export function AnnouncementListPage() {
  const [rows, setRows] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchAnnouncementList();
      setRows(list);
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memuat pengumuman",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDelete = useCallback(
    async (row: AnnouncementRow) => {
      if (!(await confirmDelete(`Hapus pengumuman "${row.title || "ini"}"?`))) return;
      setDeletingId(row.id);
      setFeedback(null);
      try {
        await api(`/admin/announcements/${encodeURIComponent(row.id)}`, {
          method: "DELETE",
        });
        setFeedback({ type: "ok", text: "Pengumuman berhasil dihapus." });
        await load();
      } catch (err) {
        setFeedback({
          type: "err",
          text: err instanceof Error ? err.message : "Gagal menghapus pengumuman",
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
      if (roleFilter && (r.target_role || "Semua") !== roleFilter) return false;
      if (!q) return true;
      const hay = `${r.title || ""} ${r.content || ""}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rows, roleFilter, search]);

  const columns = useMemo<Column<AnnouncementRow>[]>(
    () => [
      {
        key: "image",
        header: "Gambar",
        className: "w-[72px]",
        render: (row) => {
          const src = resolveMediaUrl(row.image_url);
          return src ? (
            <img
              src={src}
              alt={row.title || "Lampiran pengumuman"}
              className="h-12 w-14 rounded-lg border border-line object-cover"
            />
          ) : (
            <div className="flex h-12 w-14 items-center justify-center rounded-lg border border-line bg-foam text-muted">
              <Icon icon="solar:gallery-bold-duotone" width={18} height={18} />
            </div>
          );
        },
      },
      {
        key: "title",
        header: "Judul & Isi",
        render: (row) => (
          <div className="min-w-0">
            <Link
              href={`${BASE_PATH}/${encodeURIComponent(row.id)}`}
              className="font-semibold text-ink hover:text-[#126AC8]"
            >
              {row.title || "Tanpa judul"}
            </Link>
            <p className="mt-0.5 line-clamp-1 max-w-md text-xs text-muted">
              {row.content || "Pengumuman berbasis gambar"}
            </p>
          </div>
        ),
      },
      {
        key: "target_role",
        header: "Penerima",
        render: (row) => {
          const target = row.target_role || "Semua";
          return <Badge tone={roleTone[target] || "sea"}>{target}</Badge>;
        },
      },
      {
        key: "display_mode",
        header: "Tampilan",
        render: (row) =>
          (row.display_mode || "").toLowerCase() === "popup" ? (
            <Badge tone="accent">Pop-up &amp; Inbox</Badge>
          ) : (
            <Badge tone="muted">Inbox Lonceng</Badge>
          ),
      },
      {
        key: "created_at",
        header: "Tanggal",
        className: "whitespace-nowrap text-xs text-muted",
        render: (row) => formatDate(row.created_at),
      },
      {
        key: "actions",
        header: "Aksi",
        className: "w-[1%] whitespace-nowrap",
        render: (row) => (
          <RowActions
            view
            disabled={deletingId === row.id}
            viewHref={`${BASE_PATH}/${encodeURIComponent(row.id)}`}
            editHref={`${BASE_PATH}/${encodeURIComponent(row.id)}/edit`}
            onDelete={() => void handleDelete(row)}
          />
        ),
      },
    ],
    [deletingId, handleDelete],
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Pengumuman
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Kelola pengumuman untuk inbox notifikasi maupun pop-up otomatis seluruh peran.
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
            Buat Pengumuman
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

      <DataTable<AnnouncementRow>
        key={`${roleFilter}-${search}`}
        columns={columns}
        rows={filtered}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada pengumuman"
        emptyDescription="Buat pengumuman baru atau ubah filter penerima dan kata kunci pencarian."
        toolbar={
          <div className="flex flex-wrap items-center justify-between gap-3">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-medium text-ink outline-none focus:border-[#126AC8]"
            >
              <option value="">Semua Penerima</option>
              {TARGET_ROLES.map((role) => (
                <option key={role} value={role}>
                  {role}
                </option>
              ))}
            </select>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari judul pengumuman..."
              className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
            />
          </div>
        }
      />
    </div>
  );
}

/* ==================== 2. FORM CREATE / EDIT PENGUMUMAN ==================== */
export function AnnouncementFormPage({ mode }: { mode: "create" | "edit" }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [title, setTitle] = useState("");
  const [targetRole, setTargetRole] = useState("Semua");
  const [displayMode, setDisplayMode] = useState<"inbox" | "popup">("inbox");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [localPreview, setLocalPreview] = useState("");

  const [loadingInit, setLoadingInit] = useState(mode === "edit");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (mode !== "edit" || !rawId) return;
    let active = true;
    setLoadingInit(true);
    setError("");
    fetchAnnouncementById(rawId)
      .then((found) => {
        if (!active) return;
        if (!found) {
          setError("Pengumuman tidak ditemukan.");
          return;
        }
        setTitle(found.title || "");
        setTargetRole(found.target_role || "Semua");
        setDisplayMode(
          (found.display_mode || "").toLowerCase() === "popup" ? "popup" : "inbox",
        );
        setContent(found.content || "");
        setImageUrl(found.image_url || "");
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat pengumuman");
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [mode, rawId]);

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const previewBlob = URL.createObjectURL(file);
    setLocalPreview(previewBlob);
    setUploadingImg(true);
    setUploadError("");
    setError("");

    try {
      const formData = new FormData();
      formData.append("file", file);
      const token = getAuthToken();

      const resp = await fetch(`${API_URL}/admin/announcements/upload`, {
        method: "POST",
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        credentials: "include",
        body: formData,
      });

      const rawText = await resp.text();
      let data: { image_url?: string; error?: string } = {};
      try {
        data = JSON.parse(rawText);
      } catch {
        /* non-JSON response */
      }

      if (!resp.ok || !data.image_url) {
        const msg =
          data.error ||
          (resp.status === 404
            ? "Endpoint upload belum aktif (404). Restart backend Go terlebih dahulu."
            : `Upload gagal (${resp.status}): ${rawText.slice(0, 120) || "Periksa koneksi backend"}`);
        throw new Error(msg);
      }

      setImageUrl(data.image_url);
      setLocalPreview("");
    } catch (err) {
      setLocalPreview("");
      setUploadError(
        err instanceof Error ? err.message : "Gagal mengunggah gambar pengumuman",
      );
    } finally {
      URL.revokeObjectURL(previewBlob);
      setUploadingImg(false);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (!content.trim() && !imageUrl.trim()) {
      setError("Isi teks pengumuman atau unggah minimal satu gambar.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const payload = {
        title: title.trim(),
        target_role: targetRole,
        display_mode: displayMode,
        content: content.trim(),
        image_url: imageUrl.trim(),
      };
      if (mode === "edit") {
        await api(`/admin/announcements/${encodeURIComponent(rawId)}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        router.push(`${BASE_PATH}/${encodeURIComponent(rawId)}`);
      } else {
        const res = await api<unknown>("/admin/announcements", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        const created = unwrapAnnouncement(res);
        router.push(
          created?.id
            ? `${BASE_PATH}/${encodeURIComponent(String(created.id))}`
            : BASE_PATH,
        );
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan pengumuman");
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
          {mode === "edit"
            ? "Kembali ke Detail Pengumuman"
            : "Kembali ke Daftar Pengumuman"}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "edit" ? "Edit Pengumuman" : "Buat Pengumuman Baru"}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {mode === "edit"
            ? "Perbarui isi, penerima, gambar, dan mode tampilan pengumuman."
            : "Kirim pengumuman ke inbox lonceng atau tampilkan sebagai pop-up otomatis."}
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
                Judul Pengumuman <span className="text-danger">*</span>
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jadwal Ujian Akhir Semester"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Target Penerima
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
                >
                  {TARGET_ROLES.map((role) => (
                    <option key={role} value={role}>
                      {role}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Mode Tampilan
                </label>
                <select
                  value={displayMode}
                  onChange={(e) =>
                    setDisplayMode(e.target.value === "popup" ? "popup" : "inbox")
                  }
                  className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
                >
                  <option value="inbox">Inbox Lonceng Notifikasi</option>
                  <option value="popup">Pop-up Otomatis &amp; Inbox Lonceng</option>
                </select>
              </div>
            </div>

            <div className="space-y-2.5 rounded-xl border border-line/80 bg-white/70 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold text-ink">
                  Gambar / Poster Pengumuman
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
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                onChange={(e) => void handleImageUpload(e)}
                className="block w-full text-xs text-muted file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF3FD] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#126AC8] hover:file:bg-[#126AC8] hover:file:text-white"
              />
              <input
                type="text"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Atau tempel URL gambar (https://... atau /uploads/...)"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8]"
              />
              {uploadingImg ? (
                <p className="text-xs text-[#126AC8]">Mengunggah gambar...</p>
              ) : null}
              {uploadError ? (
                <p className="text-xs font-medium text-red-600">{uploadError}</p>
              ) : null}
              {previewSrc ? (
                <img
                  src={previewSrc}
                  alt="Pratinjau gambar pengumuman"
                  className="mt-2 max-h-64 w-full rounded-xl border border-line object-contain bg-foam/30"
                />
              ) : null}
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Isi Pengumuman
              </label>
              <textarea
                rows={6}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis keterangan atau isi pengumuman di sini..."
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
                    : "Terbitkan Pengumuman"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ==================== 3. DETAIL PENGUMUMAN ==================== */
export function AnnouncementDetailPage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const rawId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [item, setItem] = useState<AnnouncementRow | null>(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!rawId) return;
    let active = true;
    setLoading(true);
    setError("");
    fetchAnnouncementById(rawId)
      .then((found) => {
        if (!active) return;
        if (!found) setError("Pengumuman tidak ditemukan.");
        setItem(found);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat detail pengumuman");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [rawId]);

  async function handleDelete() {
    if (!item) return;
    if (!(await confirmDelete(`Hapus pengumuman "${item.title || "ini"}"?`))) return;
    setDeleting(true);
    setError("");
    try {
      await api(`/admin/announcements/${encodeURIComponent(item.id)}`, {
        method: "DELETE",
      });
      router.push(BASE_PATH);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus pengumuman");
      setDeleting(false);
    }
  }

  const imgSrc = resolveMediaUrl(item?.image_url);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={BASE_PATH}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
          >
            <Icon icon="solar:arrow-left-bold" width={14} height={14} />
            Kembali ke Daftar Pengumuman
          </Link>
          <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
            {item
              ? item.title || "Tanpa judul"
              : loading
                ? "Memuat..."
                : "Detail Pengumuman"}
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Pratinjau lengkap pengumuman beserta penerima, mode tampilan, dan kode referensi.
          </p>
        </div>

        {item ? (
          <div className="flex flex-wrap items-center gap-2">
            <Link
              href={`${BASE_PATH}/${encodeURIComponent(item.id)}/edit`}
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
              <Icon icon="solar:trash-bin-trash-bold-duotone" width={15} height={15} />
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
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={roleTone[item.target_role || "Semua"] || "sea"}>
                Penerima: {item.target_role || "Semua"}
              </Badge>
              <Badge
                tone={
                  (item.display_mode || "").toLowerCase() === "popup"
                    ? "accent"
                    : "muted"
                }
              >
                {(item.display_mode || "").toLowerCase() === "popup"
                  ? "Pop-up Otomatis & Inbox"
                  : "Inbox Lonceng"}
              </Badge>
              <span className="text-xs text-muted">
                Dibuat: {formatDate(item.created_at)}
              </span>
            </div>

            {imgSrc ? (
              <img
                src={imgSrc}
                alt={item.title || "Lampiran pengumuman"}
                className="max-h-[480px] w-full rounded-2xl border border-line bg-foam/30 object-contain"
              />
            ) : null}

            <div className="whitespace-pre-wrap text-sm leading-relaxed text-ink">
              {item.content || "Pengumuman ini hanya berisi lampiran gambar."}
            </div>

            <dl className="grid gap-4 border-t border-line/70 pt-4 sm:grid-cols-2">
              <div className="rounded-xl border border-line/70 bg-foam/50 px-4 py-3">
                <dt className="text-xs font-medium text-muted">URL Gambar</dt>
                <dd className="mt-1 break-all font-mono text-xs font-semibold text-ink">
                  {item.image_url || "—"}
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
