"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api, fetchChoices } from "@/lib/api";

type AnnouncementRow = {
  id: string;
  title?: string;
  content?: string;
  target_role?: string;
  image_url?: string;
  display_mode?: "popup" | "inbox" | string;
  created_at?: string;
};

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

export default function AdminPengumumanPage() {
  const [rows, setRows] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState("");
  const [search, setSearch] = useState("");

  // Create / Edit modal state
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<AnnouncementRow | null>(null);
  const [title, setTitle] = useState("");
  const [targetRole, setTargetRole] = useState("Semua");
  const [displayMode, setDisplayMode] = useState<"inbox" | "popup">("inbox");
  const [content, setContent] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [localPreview, setLocalPreview] = useState("");
  const [uploadError, setUploadError] = useState("");
  const [uploadingImg, setUploadingImg] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Detail preview modal
  const [previewRow, setPreviewRow] = useState<AnnouncementRow | null>(null);

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const list = await fetchChoices<AnnouncementRow>("/admin/announcements");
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

  function openCreateModal() {
    setEditing(null);
    setTitle("");
    setTargetRole("Semua");
    setDisplayMode("inbox");
    setContent("");
    setImageUrl("");
    setLocalPreview("");
    setUploadError("");
    setFormOpen(true);
  }

  function openEditModal(row: AnnouncementRow) {
    setEditing(row);
    setTitle(row.title || "");
    setTargetRole(row.target_role || "Semua");
    setDisplayMode(
      (row.display_mode || "").toLowerCase() === "popup" ? "popup" : "inbox",
    );
    setContent(row.content || "");
    setImageUrl(row.image_url || "");
    setLocalPreview("");
    setUploadError("");
    setFormOpen(true);
  }

  async function handleImageUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const previewBlob = URL.createObjectURL(file);
    setLocalPreview(previewBlob);
    setUploadingImg(true);
    setUploadError("");
    setFeedback(null);

    try {
      const formData = new FormData();
      formData.append("file", file);

      let token: string | null = null;
      if (typeof window !== "undefined") {
        for (const k of ["aksara_token", "ion_token", "token", "access_token", "auth_token", "jwt"]) {
          const v = localStorage.getItem(k);
          if (v) {
            token = v;
            break;
          }
        }
      }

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
      setUploadingImg(false);
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    if (!content.trim() && !imageUrl.trim()) {
      setFeedback({
        type: "err",
        text: "Isi teks pengumuman atau unggah minimal satu gambar.",
      });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const payload = {
        title: title.trim(),
        target_role: targetRole,
        display_mode: displayMode,
        content: content.trim(),
        image_url: imageUrl.trim(),
      };
      if (editing) {
        await api(`/admin/announcements/${editing.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setFeedback({ type: "ok", text: "Pengumuman berhasil diperbarui." });
      } else {
        await api("/admin/announcements", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setFeedback({
          type: "ok",
          text:
            displayMode === "popup"
              ? "Pengumuman diterbitkan sebagai Pop-up Otomatis & masuk ke Inbox Lonceng."
              : "Pengumuman diterbitkan ke Inbox Lonceng notifikasi.",
        });
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal menyimpan pengumuman",
      });
    } finally {
      setSaving(false);
    }
  }

  const handleDelete = useCallback(
    async (row: AnnouncementRow) => {
      if (!window.confirm(`Hapus pengumuman "${row.title || "ini"}"?`)) return;
      setDeletingId(row.id);
      setFeedback(null);
      try {
        await api(`/admin/announcements/${row.id}`, { method: "DELETE" });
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

  const filteredRows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (roleFilter && (r.target_role || "Semua") !== roleFilter) return false;
      if (q) {
        const hay = `${r.title || ""} ${r.content || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [rows, roleFilter, search]);

  const columns: Column<AnnouncementRow>[] = useMemo(
    () => [
      {
        key: "media",
        header: "Gambar",
        render: (row) => {
          const src = resolveMediaUrl(row.image_url);
          if (!src) {
            return (
              <span className="inline-flex h-12 w-16 items-center justify-center rounded-xl border border-dashed border-line bg-foam text-[11px] text-muted">
                Teks
              </span>
            );
          }
          return (
            <button
              type="button"
              onClick={() => setPreviewRow(row)}
              className="group relative block h-12 w-16 overflow-hidden rounded-xl border border-line bg-foam"
              title="Klik untuk memperbesar gambar"
            >
              <img
                src={src}
                alt={row.title || "Gambar pengumuman"}
                className="h-full w-full object-cover transition group-hover:scale-105"
              />
            </button>
          );
        },
      },
      {
        key: "title",
        header: "Judul & Isi",
        render: (row) => (
          <div className="max-w-md">
            <p className="font-semibold text-ink">{row.title || "—"}</p>
            {row.content ? (
              <p className="mt-0.5 line-clamp-1 text-xs text-muted">{row.content}</p>
            ) : (
              <p className="mt-0.5 text-xs italic text-muted">Pengumuman gambar</p>
            )}
          </div>
        ),
      },
      {
        key: "target_role",
        header: "Penerima",
        render: (row) => {
          const target = row.target_role || "Semua";
          return <Badge tone={roleTone[target] ?? "sea"}>{target}</Badge>;
        },
      },
      {
        key: "display_mode",
        header: "Tampilan",
        render: (row) => {
          const isPopup = (row.display_mode || "").toLowerCase() === "popup";
          return (
            <Badge tone={isPopup ? "accent" : "muted"}>
              {isPopup ? "Pop-up + Inbox" : "Inbox Saja"}
            </Badge>
          );
        },
      },
      {
        key: "created_at",
        header: "Tanggal",
        render: (row) =>
          row.created_at ? (
            <span className="whitespace-nowrap text-xs text-muted">
              {String(row.created_at).slice(0, 10)}
            </span>
          ) : (
            "—"
          ),
      },
      {
        key: "actions",
        header: "Aksi",
        render: (row) => (
          <div className="flex flex-wrap items-center gap-2">
            <Button variant="secondary" onClick={() => setPreviewRow(row)}>
              <Icon icon="solar:eye-bold-duotone" width={16} height={16} />
              Lihat
            </Button>
            <Button variant="secondary" onClick={() => openEditModal(row)}>
              <Icon icon="solar:pen-bold-duotone" width={16} height={16} />
              Edit
            </Button>
            <Button
              variant="danger"
              disabled={deletingId === row.id}
              onClick={() => void handleDelete(row)}
            >
              <Icon icon="solar:trash-bin-trash-bold-duotone" width={16} height={16} />
              {deletingId === row.id ? "..." : "Hapus"}
            </Button>
          </div>
        ),
      },
    ],
    [deletingId, handleDelete],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengumuman"
        description="Buat dan kelola pengumuman teks maupun poster gambar, serta atur tampilan Pop-up atau Inbox."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Buat Pengumuman",
            icon: "solar:add-circle-bold-duotone",
            variant: "accent",
            onClick: openCreateModal,
          },
        ]}
      />

      {feedback ? (
        <div
          role="alert"
          className={`soft-panel rounded-2xl p-4 text-sm font-medium ${
            feedback.type === "ok"
              ? "bg-success/10 text-success"
              : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul pengumuman..."
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none ring-sea focus:ring-2 sm:w-72"
        />
        <label className="flex items-center gap-2 text-xs font-medium text-muted">
          <span>Penerima</span>
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink outline-none ring-sea focus:ring-2"
          >
            <option value="">Semua Penerima</option>
            <option value="Semua">Semua</option>
            <option value="Guru">Guru</option>
            <option value="Siswa">Siswa</option>
            <option value="Orang Tua">Orang Tua</option>
          </select>
        </label>
      </div>

      <DataTable<AnnouncementRow>
        columns={columns}
        rows={filteredRows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada pengumuman"
        emptyDescription="Klik Buat Pengumuman untuk mengirim informasi atau poster gambar."
      />

      {/* Modal Buat / Edit Pengumuman */}
      {formOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/40 p-4 backdrop-blur-xs"
          onClick={() => !saving && setFormOpen(false)}
        >
          <form
            onSubmit={(e) => void handleSave(e)}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl text-[#126AC8]"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-ink">
                {editing ? "Edit Pengumuman" : "Buat Pengumuman Baru"}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="rounded-lg p-1 text-muted hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:close-circle-bold-duotone" width={22} height={22} />
              </button>
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-muted">
              <span>Judul Pengumuman *</span>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Jadwal Ujian Akhir Semester"
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none ring-sea focus:ring-2"
              />
            </label>

            <label className="block space-y-1.5 text-xs font-medium text-muted">
              <span>Penerima</span>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink outline-none ring-sea focus:ring-2"
              >
                <option value="Semua">Semua</option>
                <option value="Guru">Guru</option>
                <option value="Siswa">Siswa</option>
                <option value="Orang Tua">Orang Tua</option>
              </select>
            </label>

            {/* Pilihan Mode Tampilan: Inbox Saja vs Pop-up Otomatis */}
            <div className="space-y-1.5">
              <span className="block text-xs font-medium text-muted">
                Mode Tampilan Pengumuman
              </span>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setDisplayMode("inbox")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    displayMode === "inbox"
                      ? "border-sea bg-sea/10 text-ink ring-1 ring-sea"
                      : "border-line bg-surface text-muted hover:bg-[#126AC8] hover:text-white"
                  }`}
                >
                  <Icon
                    icon="solar:bell-bing-bold-duotone"
                    width={20}
                    height={20}
                    className={displayMode === "inbox" ? "mt-0.5 text-sea" : "mt-0.5"}
                  />
                  <div>
                    <p className="text-xs font-bold text-ink">Inbox Lonceng Saja</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Masuk ke ikon lonceng notifikasi dengan titik merah.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setDisplayMode("popup")}
                  className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition ${
                    displayMode === "popup"
                      ? "border-accent bg-accent/15 text-ink ring-1 ring-accent"
                      : "border-line bg-surface text-muted hover:bg-[#126AC8] hover:text-white"
                  }`}
                >
                  <Icon
                    icon="solar:window-frame-bold-duotone"
                    width={20}
                    height={20}
                    className={
                      displayMode === "popup" ? "mt-0.5 text-accent-deep" : "mt-0.5"
                    }
                  />
                  <div>
                    <p className="text-xs font-bold text-ink">Pop-up Otomatis + Inbox</p>
                    <p className="mt-0.5 text-[11px] text-muted">
                      Muncul otomatis di layar saat user masuk + ada di lonceng.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* Upload / URL Gambar Pengumuman */}
            <div className="space-y-2 rounded-2xl border border-line bg-foam/50 p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-semibold text-ink">
                  Gambar / Poster Pengumuman (Opsional)
                </span>
                <div className="flex items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={(e) => void handleImageUpload(e)}
                    className="hidden"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={uploadingImg}
                    onClick={() => fileInputRef.current?.click()}
                  >
                    <Icon icon="solar:gallery-add-bold-duotone" width={16} height={16} />
                    {uploadingImg ? "Mengunggah..." : "Pilih Gambar"}
                  </Button>
                  {imageUrl || localPreview ? (
                    <Button
                      type="button"
                      variant="danger"
                      onClick={() => {
                        setImageUrl("");
                        setLocalPreview("");
                        setUploadError("");
                      }}
                    >
                      Hapus Gambar
                    </Button>
                  ) : null}
                </div>
              </div>

              <input
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                placeholder="Atau tempel URL gambar (https://... atau /uploads/...)"
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-[#126AC8] outline-none ring-sea focus:ring-2"
              />

              {uploadError ? (
                <p className="rounded-xl bg-danger/10 px-3 py-2 text-xs font-medium text-danger">
                  {uploadError}
                </p>
              ) : null}

              {localPreview || imageUrl ? (
                <div className="overflow-hidden rounded-xl border border-line bg-white text-[#126AC8]">
                  <img
                    src={localPreview || resolveMediaUrl(imageUrl)}
                    alt="Pratinjau pengumuman"
                    className="max-h-56 w-full object-contain"
                  />
                </div>
              ) : null}
            </div>

            <label className="block space-y-1.5 text-xs font-medium text-muted">
              <span>Isi Teks Pengumuman (opsional jika sudah melampirkan gambar)</span>
              <textarea
                rows={4}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Tulis keterangan atau isi pengumuman di sini..."
                className="w-full rounded-xl border border-line bg-surface p-3 text-sm text-ink outline-none ring-sea focus:ring-2"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="secondary"
                disabled={saving}
                onClick={() => setFormOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving || uploadingImg}>
                {saving ? "Menyimpan..." : "Simpan Pengumuman"}
              </Button>
            </div>
          </form>
        </div>
      ) : null}

      {/* Modal Pratinjau Detail Pengumuman */}
      {previewRow ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/50 p-4 backdrop-blur-xs"
          onClick={() => setPreviewRow(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-xl text-[#126AC8]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{previewRow.title}</h3>
                <p className="text-xs text-muted">
                  Penerima: {previewRow.target_role || "Semua"} · Mode:{" "}
                  {(previewRow.display_mode || "").toLowerCase() === "popup"
                    ? "Pop-up + Inbox"
                    : "Inbox Saja"}
                  {previewRow.created_at
                    ? ` · ${String(previewRow.created_at).slice(0, 10)}`
                    : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewRow(null)}
                className="rounded-lg p-1 text-muted hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:close-circle-bold-duotone" width={22} height={22} />
              </button>
            </div>

            {previewRow.image_url ? (
              <div className="overflow-hidden rounded-2xl border border-line bg-foam">
                <img
                  src={resolveMediaUrl(previewRow.image_url)}
                  alt={previewRow.title || "Gambar pengumuman"}
                  className="max-h-[60vh] w-full object-contain"
                />
              </div>
            ) : null}

            {previewRow.content ? (
              <p className="whitespace-pre-line text-sm text-ink">{previewRow.content}</p>
            ) : null}

            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setPreviewRow(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
