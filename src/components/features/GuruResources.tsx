"use client";

import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import type { Column } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { API_URL, api } from "@/lib/api";
import { confirmDelete } from "@/lib/swal";

export type ResourceKind = "materials" | "assignments";

export type ResourceItem = {
  id: string;
  title: string;
  class_id?: string;
  subject_id?: string;
  subject_name?: string;
  class_name?: string;
  file_url?: string;
  description?: string;
  instructions?: string;
  due_date?: string | null;
  submitted_count?: number;
  total_students?: number;
};

type Options = {
  classes: { id: string; name: string }[];
  subjects: { id: string; name: string }[];
};

type SubmissionItem = {
  id: string;
  student_id: string;
  student_name: string;
  nis?: string;
  file_url?: string;
  notes?: string;
  status: string;
  score?: number | null;
  feedback?: string | null;
  submitted_at?: string | null;
};

function formatDateTime(raw?: string | null) {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function GuruResources({ kind }: { kind: ResourceKind }) {
  const router = useRouter();
  const basePath = kind === "materials" ? "/guru/materi" : "/guru/tugas";

  const [items, setItems] = useState<ResourceItem[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [loading, setLoading] = useState(true);
  const [deletingId, setDeletingId] = useState("");
  const [uploadingId, setUploadingId] = useState("");

  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const data = await api<{ items?: ResourceItem[] } | ResourceItem[]>(
        `/guru/${kind}?limit=100`,
      );
      const list = Array.isArray(data) ? data : (data.items ?? []);
      setItems(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat data");
    } finally {
      setLoading(false);
    }
  }, [kind]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleUploadFile = useCallback(
    async (item: ResourceItem, file: File) => {
      setUploadingId(item.id);
      setError("");
      setNotice("");
      try {
        const formData = new FormData();
        formData.append("file", file);
        const token =
          typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
        const resp = await fetch(`${API_URL}/materials/${item.id}/upload`, {
          method: "POST",
          headers: token ? { Authorization: `Bearer ${token}` } : {},
          body: formData,
        });
        const body = (await resp.json().catch(() => ({}))) as { error?: string };
        if (!resp.ok) {
          throw new Error(body.error || "Gagal mengunggah berkas materi");
        }
        setNotice(`Berkas "${file.name}" berhasil diunggah ke "${item.title}".`);
        await load();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal mengunggah berkas materi",
        );
      } finally {
        setUploadingId("");
      }
    },
    [load],
  );

  const handleDelete = useCallback(
    async (item: ResourceItem) => {
      if (!(await confirmDelete(`Hapus "${item.title}"?`))) return;
      setDeletingId(item.id);
      setError("");
      setNotice("");
      try {
        await api(`/guru/${kind}/${item.id}`, { method: "DELETE" });
        setNotice(`"${item.title}" berhasil dihapus.`);
        await load();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Gagal menghapus");
      } finally {
        setDeletingId("");
      }
    },
    [kind, load],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.class_name || "").toLowerCase().includes(q) ||
        (item.subject_name || "").toLowerCase().includes(q),
    );
  }, [items, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);

  const columns: Column<ResourceItem>[] = useMemo(
    () => [
      {
        key: "title",
        header: "Judul",
        render: (item) => (
          <div>
            <p className="font-semibold text-ink">{item.title}</p>
            {kind === "assignments" && item.due_date ? (
              <p className="text-xs text-muted">
                Tenggat: {formatDateTime(item.due_date)}
              </p>
            ) : item.description ? (
              <p className="line-clamp-1 text-xs text-muted">{item.description}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "class_name",
        header: "Kelas",
        render: (item) => (
          <span className="text-sm text-ink">{item.class_name || "-"}</span>
        ),
      },
      {
        key: "subject_name",
        header: "Mata Pelajaran",
        render: (item) => (
          <span className="text-sm text-ink">{item.subject_name || "-"}</span>
        ),
      },
      {
        key: "status",
        header: kind === "assignments" ? "Pengumpulan" : "Berkas",
        render: (item) =>
          kind === "assignments" ? (
            <Badge tone="sea">
              {item.submitted_count ?? 0} / {item.total_students ?? 0} terkumpul
            </Badge>
          ) : item.file_url ? (
            <a
              href={item.file_url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] underline"
            >
              <Icon icon="solar:link-bold-duotone" width={14} height={14} />
              Buka Berkas
            </a>
          ) : (
            <span className="text-xs text-muted">Belum ada berkas</span>
          ),
      },
      {
        key: "actions",
        header: "Aksi",
        className: "text-right",
        render: (item) => (
          <div className="flex flex-wrap items-center justify-end gap-2">
            {kind === "materials" ? (
              <label
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-line bg-[#EAF3FD] px-3 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8]/15 ${
                  uploadingId === item.id ? "pointer-events-none opacity-60" : ""
                }`}
              >
                <Icon
                  icon="solar:upload-minimalistic-bold-duotone"
                  width={15}
                  height={15}
                />
                <span>
                  {uploadingId === item.id ? "Mengunggah..." : "Upload File"}
                </span>
                <input
                  type="file"
                  className="hidden"
                  disabled={uploadingId === item.id}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleUploadFile(item, f);
                    e.currentTarget.value = "";
                  }}
                />
              </label>
            ) : (
              <Button href={`/guru/tugas/${item.id}`} variant="secondary">
                <Icon icon="solar:clipboard-list-bold-duotone" width={15} height={15} />
                Pengumpulan
              </Button>
            )}

            <Button
              variant="danger"
              disabled={deletingId === item.id}
              onClick={() => void handleDelete(item)}
            >
              <Icon icon="solar:trash-bin-trash-bold-duotone" width={15} height={15} />
              {deletingId === item.id ? "Menghapus..." : "Hapus"}
            </Button>
          </div>
        ),
      },
    ],
    [kind, uploadingId, deletingId, handleUploadFile, handleDelete],
  );

  return (
    <section className="space-y-6">
      <PageHeader
        title={kind === "materials" ? "Materi Pembelajaran" : "Tugas Siswa"}
        description={
          kind === "materials"
            ? "Kelola bahan ajar, unggah berkas materi, dan bagikan tautan referensi ke kelas."
            : "Terbitkan tugas kelas dan buka halaman pengumpulan untuk memeriksa jawaban siswa."
        }
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: kind === "materials" ? "Tambah Materi" : "Tambah Tugas",
            icon: "solar:add-circle-bold-duotone",
            variant: "primary",
            onClick: () => router.push(`${basePath}/tambah`),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
          <span>{notice}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : (
        <PaginatedTable<ResourceItem>
          columns={columns}
          rows={filtered}
          rowKey={(item) => item.id}
          emptyTitle={
            search
              ? kind === "materials"
                ? "Materi tidak ditemukan"
                : "Tugas tidak ditemukan"
              : kind === "materials"
                ? "Belum ada materi"
                : "Belum ada tugas"
          }
          emptyDescription={
            search
              ? "Coba ubah kata kunci pencarian Anda."
              : kind === "materials"
                ? "Klik Tambah Materi untuk mulai mengunggah bahan ajar."
                : "Klik Tambah Tugas untuk menerbitkan tugas baru ke kelas."
          }
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val);
              setPage(1);
            },
            placeholder: "Cari judul, kelas, atau mata pelajaran...",
          }}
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
      )}
    </section>
  );
}

export function GuruResourceCreatePage({ kind }: { kind: ResourceKind }) {
  const router = useRouter();
  const basePath = kind === "materials" ? "/guru/materi" : "/guru/tugas";

  const [options, setOptions] = useState<Options>({ classes: [], subjects: [] });
  const [loadingOpts, setLoadingOpts] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    api<Options>("/guru/options")
      .then((res) => {
        if (active) setOptions(res);
      })
      .catch((e) => {
        if (active) {
          setError(e instanceof Error ? e.message : "Gagal memuat opsi kelas & mapel");
        }
      })
      .finally(() => {
        if (active) setLoadingOpts(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const fields = new FormData(e.currentTarget);
    const body: Record<string, unknown> = Object.fromEntries(fields);
    if (body.due_date) {
      body.due_date = new Date(String(body.due_date)).toISOString();
    }
    try {
      await api(`/guru/${kind}`, {
        method: "POST",
        body: JSON.stringify(body),
      });
      router.push(basePath);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan data");
      setBusy(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={kind === "materials" ? "Tambah Materi Pembelajaran" : "Tambah Tugas Baru"}
        description={
          kind === "materials"
            ? "Buat bahan ajar baru untuk kelas yang Anda ampu. Berkas dapat diunggah dari daftar materi."
            : "Terbitkan tugas baru beserta tenggat dan instruksi pengerjaan untuk siswa."
        }
        actions={[
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push(basePath),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {loadingOpts ? (
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="soft-panel grid gap-5 rounded-2xl p-6 md:grid-cols-2"
        >
          <label className="block text-xs font-semibold text-ink">
            Judul *
            <input
              name="title"
              required
              placeholder={
                kind === "materials" ? "Modul Persamaan Linear" : "Latihan Soal Bab 1"
              }
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-ink">
            Kelas *
            <select
              name="class_id"
              required
              defaultValue=""
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            >
              <option value="">Pilih kelas</option>
              {options.classes.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-ink">
            Mata Pelajaran *
            <select
              name="subject_id"
              required
              defaultValue=""
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            >
              <option value="">Pilih mata pelajaran</option>
              {options.subjects.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.name}
                </option>
              ))}
            </select>
          </label>

          {kind === "materials" ? (
            <label className="block text-xs font-semibold text-ink">
              Tautan Berkas (Opsional)
              <input
                name="file_url"
                type="url"
                placeholder="https://..."
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
              />
            </label>
          ) : (
            <label className="block text-xs font-semibold text-ink">
              Tenggat Pengumpulan *
              <input
                required
                type="datetime-local"
                name="due_date"
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
              />
            </label>
          )}

          <label className="block text-xs font-semibold text-ink md:col-span-2">
            {kind === "materials" ? "Deskripsi Materi" : "Instruksi Tugas"}
            <textarea
              name={kind === "materials" ? "description" : "instructions"}
              rows={4}
              placeholder={
                kind === "materials"
                  ? "Ringkasan materi atau petunjuk belajar..."
                  : "Tuliskan langkah pengerjaan dan format pengumpulan..."
              }
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-4 md:col-span-2">
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => router.push(basePath)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={busy}>
              <Icon icon="solar:diskette-bold-duotone" width={18} height={18} />
              {busy
                ? "Menyimpan..."
                : kind === "materials"
                  ? "Simpan Materi"
                  : "Terbitkan Tugas"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

export function GuruAssignmentSubmissionsPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const assignmentId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [assignment, setAssignment] = useState<ResourceItem | null>(null);
  const [rows, setRows] = useState<SubmissionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [notice, setNotice] = useState("");
  const [gradingId, setGradingId] = useState("");
  const [gradeDrafts, setGradeDrafts] = useState<
    Record<string, { score: string; feedback: string }>
  >({});

  const load = useCallback(async () => {
    if (!assignmentId) return;
    setLoading(true);
    setError("");
    try {
      const [detailRes, subsRes] = await Promise.allSettled([
        api<ResourceItem>(`/assignments/${assignmentId}`),
        api<SubmissionItem[] | { submissions?: SubmissionItem[] }>(
          `/assignments/${assignmentId}/submissions`,
        ),
      ]);

      if (subsRes.status === "fulfilled") {
        const loadedSubs = Array.isArray(subsRes.value)
          ? subsRes.value
          : (subsRes.value.submissions ?? []);
        setRows(loadedSubs);
        setGradeDrafts((prev) => {
          const next = { ...prev };
          for (const s of loadedSubs) {
            if (!next[s.id]) {
              next[s.id] = {
                score:
                  s.score !== null && s.score !== undefined ? String(s.score) : "",
                feedback: s.feedback || "",
              };
            }
          }
          return next;
        });
      } else {
        throw subsRes.reason;
      }

      if (detailRes.status === "fulfilled") {
        setAssignment(detailRes.value);
      } else {
        const listRes = await api<{ items?: ResourceItem[] } | ResourceItem[]>(
          "/guru/assignments?limit=100",
        ).catch(() => null);
        const list = Array.isArray(listRes) ? listRes : (listRes?.items ?? []);
        setAssignment(list.find((a) => a.id === assignmentId) ?? null);
      }
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal memuat daftar pengumpulan tugas",
      );
    } finally {
      setLoading(false);
    }
  }, [assignmentId]);

  useEffect(() => {
    void load();
  }, [load]);

  const handleSaveGrade = useCallback(
    async (sub: SubmissionItem) => {
      const draft = gradeDrafts[sub.id];
      if (!draft || draft.score.trim() === "") return;
      const numericScore = Number(draft.score);
      if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
        setError("Nilai harus berupa angka antara 0 sampai 100.");
        return;
      }
      setGradingId(sub.id);
      setError("");
      setNotice("");
      try {
        await api(
          `/guru/assignments/${assignmentId}/submissions/${sub.id}/grade`,
          {
            method: "PATCH",
            body: JSON.stringify({
              score: numericScore,
              feedback: draft.feedback.trim(),
            }),
          },
        );
        setRows((prev) =>
          prev.map((r) =>
            r.id === sub.id
              ? {
                  ...r,
                  score: numericScore,
                  feedback: draft.feedback.trim(),
                  status: "graded",
                }
              : r,
          ),
        );
        setNotice(`Nilai untuk ${sub.student_name} berhasil disimpan (${numericScore}).`);
      } catch (e) {
        setError(
          e instanceof Error ? e.message : "Gagal menyimpan nilai tugas",
        );
      } finally {
        setGradingId("");
      }
    },
    [assignmentId, gradeDrafts],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (s) =>
        s.student_name.toLowerCase().includes(q) ||
        (s.nis || "").toLowerCase().includes(q) ||
        (s.notes || "").toLowerCase().includes(q) ||
        (s.status || "").toLowerCase().includes(q),
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const gradedCount = rows.filter(
    (s) => s.score !== null && s.score !== undefined,
  ).length;

  const columns: Column<SubmissionItem>[] = useMemo(
    () => [
      {
        key: "student_name",
        header: "Siswa",
        render: (sub) => (
          <div>
            <p className="font-semibold text-ink">{sub.student_name}</p>
            <p className="text-xs text-muted">
              NIS: {sub.nis || "-"}
              {sub.submitted_at ? ` · ${formatDateTime(sub.submitted_at)}` : ""}
            </p>
          </div>
        ),
      },
      {
        key: "file_url",
        header: "Jawaban & Catatan",
        render: (sub) => (
          <div className="space-y-1">
            {sub.file_url ? (
              <a
                href={sub.file_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] underline"
              >
                <Icon icon="solar:link-bold-duotone" width={14} height={14} />
                Buka Tautan Jawaban
              </a>
            ) : (
              <span className="text-xs text-muted">Tidak ada tautan</span>
            )}
            {sub.notes ? (
              <p className="line-clamp-2 text-xs text-muted">{sub.notes}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (sub) => (
          <Badge
            tone={
              sub.score !== null && sub.score !== undefined ? "success" : "sea"
            }
          >
            {sub.status || "submitted"}
          </Badge>
        ),
      },
      {
        key: "score",
        header: "Penilaian",
        render: (sub) => {
          const draft = gradeDrafts[sub.id] ?? {
            score:
              sub.score !== null && sub.score !== undefined ? String(sub.score) : "",
            feedback: sub.feedback || "",
          };
          return (
            <div className="flex min-w-[230px] flex-col gap-1.5">
              <div className="flex items-center gap-1.5">
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.5"
                  placeholder="0-100"
                  value={draft.score}
                  onChange={(e) =>
                    setGradeDrafts((prev) => ({
                      ...prev,
                      [sub.id]: { ...draft, score: e.target.value },
                    }))
                  }
                  className="w-20 rounded-lg border border-line bg-white px-2.5 py-1 text-xs text-ink focus:border-[#126AC8] focus:outline-none"
                />
                <input
                  type="text"
                  placeholder="Catatan/feedback..."
                  value={draft.feedback}
                  onChange={(e) =>
                    setGradeDrafts((prev) => ({
                      ...prev,
                      [sub.id]: { ...draft, feedback: e.target.value },
                    }))
                  }
                  className="min-w-0 flex-1 rounded-lg border border-line bg-white px-2.5 py-1 text-xs text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
                />
                <Button
                  size="sm"
                  disabled={gradingId === sub.id || draft.score.trim() === ""}
                  onClick={() => void handleSaveGrade(sub)}
                >
                  {gradingId === sub.id ? "..." : "Simpan"}
                </Button>
              </div>
            </div>
          );
        },
      },
    ],
    [gradeDrafts, gradingId, handleSaveGrade],
  );

  return (
    <section className="space-y-6">
      <PageHeader
        title={assignment ? `Pengumpulan: ${assignment.title}` : "Pengumpulan Tugas"}
        description={
          assignment
            ? `${assignment.class_name ? `Kelas ${assignment.class_name}` : "Tugas Kelas"}${assignment.due_date ? ` · Tenggat ${formatDateTime(assignment.due_date)}` : ""}`
            : "Daftar jawaban dan tautan tugas yang dikumpulkan siswa."
        }
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/guru/tugas"),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
          <span>{notice}</span>
        </div>
      ) : null}

      {assignment?.instructions ? (
        <div className="soft-panel rounded-2xl p-5">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">
            Instruksi Tugas
          </p>
          <p className="mt-1.5 whitespace-pre-line text-sm text-ink">
            {assignment.instructions}
          </p>
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="soft-panel rounded-2xl p-4">
          <p className="text-xs text-muted">Total Pengumpulan</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink">{rows.length}</p>
        </div>
        <div className="soft-panel rounded-2xl p-4">
          <p className="text-xs text-muted">Sudah Dinilai</p>
          <p className="mt-1 font-display text-2xl font-bold text-emerald-700">
            {gradedCount}
          </p>
        </div>
        <div className="soft-panel rounded-2xl p-4">
          <p className="text-xs text-muted">Menunggu Penilaian</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#126AC8]">
            {Math.max(0, rows.length - gradedCount)}
          </p>
        </div>
      </div>

      {loading ? (
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : rows.length === 0 && !error ? (
        <EmptyHint
          title="Belum ada siswa yang mengumpulkan"
          description="Pengumpulan tugas siswa akan tampil di halaman ini setelah dikirim."
        />
      ) : (
        <PaginatedTable<SubmissionItem>
          columns={columns}
          rows={filtered}
          rowKey={(sub) => sub.id}
          emptyTitle="Data pengumpulan tidak ditemukan"
          emptyDescription="Coba ubah kata kunci pencarian siswa."
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val);
              setPage(1);
            },
            placeholder: "Cari nama siswa, NIS, atau catatan...",
          }}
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
      )}
    </section>
  );
}
