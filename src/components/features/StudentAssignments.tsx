"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

export type AssignmentSubmission = {
  id?: string;
  file_url?: string;
  notes?: string;
  status?: string;
  score?: number | null;
  feedback?: string | null;
  submitted_at?: string | null;
};

export type TaskItem = {
  id: string;
  title: string;
  class_name?: string;
  subject_name?: string;
  instructions?: string;
  due_date?: string | null;
  submission_count?: number;
  status?: string;
  my_submission?: AssignmentSubmission | null;
  submitted_at?: string | null;
};

type AssignmentListResponse =
  | TaskItem[]
  | {
      assignments?: TaskItem[];
      count?: number;
    };

type AssignmentDetailResponse =
  | TaskItem
  | {
      assignment?: TaskItem;
      my_submission?: AssignmentSubmission | null;
    };

const LOCAL_SUBMITTED_KEY = "lms_submitted_assignments_v1";

function readLocalSubmitted(): Record<string, { file_url: string; notes: string; submitted_at: string }> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOCAL_SUBMITTED_KEY);
    return raw ? (JSON.parse(raw) as Record<string, { file_url: string; notes: string; submitted_at: string }>) : {};
  } catch {
    return {};
  }
}

function saveLocalSubmitted(taskId: string, fileUrl: string, notes: string) {
  if (typeof window === "undefined") return;
  try {
    const current = readLocalSubmitted();
    current[taskId] = {
      file_url: fileUrl,
      notes,
      submitted_at: new Date().toISOString(),
    };
    localStorage.setItem(LOCAL_SUBMITTED_KEY, JSON.stringify(current));
  } catch {
    // abaikan jika storage penuh
  }
}

function formatDueDate(raw?: string | null) {
  if (!raw) return "Tanpa tenggat";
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

function isOverdue(raw?: string | null) {
  if (!raw) return false;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return false;
  return d.getTime() < Date.now();
}

function isTaskSubmitted(
  task: TaskItem,
  localMap: Record<string, { file_url: string; notes: string; submitted_at: string }>,
) {
  if (task.my_submission?.submitted_at || task.my_submission?.file_url || task.submitted_at) {
    return true;
  }
  const st = (task.status || "").toLowerCase();
  if (st.includes("submit") || st.includes("kumpul") || st.includes("nilai") || st.includes("graded")) {
    return true;
  }
  return Boolean(localMap[task.id]);
}

export function StudentAssignments() {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"aktif" | "riwayat">("aktif");
  const [search, setSearch] = useState("");
  const [localMap, setLocalMap] = useState<
    Record<string, { file_url: string; notes: string; submitted_at: string }>
  >({});

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    setLocalMap(readLocalSubmitted());
    try {
      const res = await api<AssignmentListResponse>("/assignments");
      const list = Array.isArray(res) ? res : (res.assignments ?? []);
      setTasks(list);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat tugas");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const { activeTasks, historyTasks } = useMemo(() => {
    const active: TaskItem[] = [];
    const history: TaskItem[] = [];
    for (const t of tasks) {
      if (isTaskSubmitted(t, localMap)) history.push(t);
      else active.push(t);
    }
    return { activeTasks: active, historyTasks: history };
  }, [tasks, localMap]);

  const displayed = useMemo(() => {
    const source = tab === "aktif" ? activeTasks : historyTasks;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        (t.subject_name || "").toLowerCase().includes(q) ||
        (t.class_name || "").toLowerCase().includes(q),
    );
  }, [tab, activeTasks, historyTasks, search]);

  return (
    <section className="space-y-6">
      <PageHeader
        title="Tugas Saya"
        description="Pantau daftar tugas aktif, buka halaman detail untuk mengumpulkan jawaban, dan lihat riwayat tugas yang sudah selesai."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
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

      <div className="soft-panel flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("aktif")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "aktif"
                ? "bg-[#126AC8] text-white shadow-xs"
                : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
            }`}
          >
            <Icon icon="solar:clipboard-list-bold-duotone" width={16} height={16} />
            Tugas Aktif ({activeTasks.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("riwayat")}
            className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
              tab === "riwayat"
                ? "bg-[#126AC8] text-white shadow-xs"
                : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
            }`}
          >
            <Icon icon="solar:history-bold-duotone" width={16} height={16} />
            Riwayat ({historyTasks.length})
          </button>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul atau mata pelajaran..."
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none sm:w-72"
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-40 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : displayed.length === 0 && !error ? (
        <EmptyHint
          title={
            search
              ? "Tugas tidak ditemukan"
              : tab === "aktif"
                ? "Tidak ada tugas aktif"
                : "Belum ada riwayat pengumpulan tugas"
          }
          description={
            search
              ? "Coba ubah kata kunci pencarian Anda."
              : tab === "aktif"
                ? "Semua tugas baru dari guru untuk kelas Anda akan tampil di tab ini."
                : "Tugas yang sudah Anda kumpulkan akan tersimpan di tab Riwayat."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayed.map((task) => {
            const submitted = isTaskSubmitted(task, localMap);
            const late = !submitted && isOverdue(task.due_date);
            const localEntry = localMap[task.id];
            const score = task.my_submission?.score;
            const submittedAt =
              task.my_submission?.submitted_at || task.submitted_at || localEntry?.submitted_at;

            return (
              <article
                key={task.id}
                className="soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={submitted ? "success" : late ? "accent" : "sea"}>
                        {submitted
                          ? score !== null && score !== undefined
                            ? `Dinilai: ${score}`
                            : "Terkumpul"
                          : late
                            ? "Lewat Tenggat"
                            : "Ditugaskan"}
                      </Badge>
                      {task.subject_name ? (
                        <Badge tone="muted">{task.subject_name}</Badge>
                      ) : null}
                    </div>
                    <span className="text-xs text-muted">
                      {submitted && submittedAt
                        ? `Dikumpul ${formatDueDate(submittedAt)}`
                        : `Tenggat ${formatDueDate(task.due_date)}`}
                    </span>
                  </div>

                  <h2 className="font-display text-lg font-semibold text-ink">{task.title}</h2>
                  {task.instructions ? (
                    <p className="line-clamp-2 text-sm text-muted">{task.instructions}</p>
                  ) : null}
                  {task.class_name ? (
                    <p className="text-xs text-muted">Kelas {task.class_name}</p>
                  ) : null}
                </div>

                <div className="flex items-center justify-end border-t border-line/70 pt-3">
                  <Link
                    href={`/siswa/tugas/${task.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0E56A3]"
                  >
                    <Icon
                      icon={submitted ? "solar:eye-bold-duotone" : "solar:pen-new-square-bold-duotone"}
                      width={16}
                      height={16}
                    />
                    {submitted ? "Lihat Riwayat / Edit" : "Buka & Kumpulkan"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function StudentAssignmentDetailPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const taskId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [task, setTask] = useState<TaskItem | null>(null);
  const [submission, setSubmission] = useState<AssignmentSubmission | null>(null);
  const [fileUrl, setFileUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadDetail = useCallback(async () => {
    if (!taskId) return;
    setLoading(true);
    setError("");
    const localEntry = readLocalSubmitted()[taskId];
    try {
      let resolved: TaskItem | null = null;
      let resolvedSub: AssignmentSubmission | null = null;

      try {
        const res = await api<AssignmentDetailResponse>(`/assignments/${taskId}`);
        if (res && typeof res === "object" && "assignment" in res && res.assignment) {
          resolved = res.assignment;
          resolvedSub = res.my_submission ?? res.assignment.my_submission ?? null;
        } else {
          resolved = res as TaskItem;
          resolvedSub = (res as TaskItem).my_submission ?? null;
        }
      } catch {
        // fallback cari dari list /assignments jika detail 404/format beda
        const listRes = await api<AssignmentListResponse>("/assignments");
        const list = Array.isArray(listRes) ? listRes : (listRes.assignments ?? []);
        resolved = list.find((t) => t.id === taskId) ?? null;
        resolvedSub = resolved?.my_submission ?? null;
      }

      if (!resolved) {
        setError("Tugas tidak ditemukan atau Anda tidak memiliki akses ke tugas ini.");
        setTask(null);
        return;
      }

      setTask(resolved);
      const effectiveSub =
        resolvedSub ??
        (localEntry
          ? {
              file_url: localEntry.file_url,
              notes: localEntry.notes,
              submitted_at: localEntry.submitted_at,
              status: "submitted",
            }
          : null);
      setSubmission(effectiveSub);
      setFileUrl(effectiveSub?.file_url || "");
      setNotes(effectiveSub?.notes || "");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat detail tugas");
    } finally {
      setLoading(false);
    }
  }, [taskId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!task) return;
    setSubmitting(true);
    setError("");
    setNotice("");
    try {
      await api(`/assignments/${task.id}/submit`, {
        method: "POST",
        body: JSON.stringify({ file_url: fileUrl.trim(), notes: notes.trim() }),
      });
      saveLocalSubmitted(task.id, fileUrl.trim(), notes.trim());
      setSubmission((prev) => ({
        ...prev,
        file_url: fileUrl.trim(),
        notes: notes.trim(),
        status: "submitted",
        submitted_at: new Date().toISOString(),
      }));
      setNotice(`Jawaban untuk "${task.title}" berhasil dikumpulkan.`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengumpulkan tugas");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={task ? task.title : "Detail Tugas"}
        description={
          task
            ? `${task.subject_name || "Tugas Kelas"}${task.class_name ? ` · Kelas ${task.class_name}` : ""} · Tenggat ${formatDueDate(task.due_date)}`
            : "Baca instruksi dan kumpulkan tautan hasil pekerjaan Anda."
        }
        actions={[
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/siswa/tugas"),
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
      ) : !task ? null : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="soft-panel min-w-0 space-y-4 rounded-2xl p-6 lg:col-span-2">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                tone={
                  submission
                    ? "success"
                    : isOverdue(task.due_date)
                      ? "accent"
                      : "sea"
                }
              >
                {submission
                  ? submission.score !== null && submission.score !== undefined
                    ? `Dinilai: ${submission.score}`
                    : "Sudah Dikumpulkan"
                  : isOverdue(task.due_date)
                    ? "Lewat Tenggat"
                    : "Belum Dikumpulkan"}
              </Badge>
              {task.subject_name ? <Badge tone="muted">{task.subject_name}</Badge> : null}
            </div>

            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Instruksi Tugas</h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink/85">
                {task.instructions || "Tidak ada instruksi tambahan dari guru."}
              </p>
            </div>

            {submission ? (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-emerald-800">
                  Riwayat Pengumpulan Terakhir
                </p>
                <p className="text-xs text-emerald-900">
                  Dikumpulkan: {formatDueDate(submission.submitted_at)}
                </p>
                {submission.file_url ? (
                  <a
                    href={submission.file_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] underline"
                  >
                    <Icon icon="solar:link-bold-duotone" width={14} height={14} />
                    Buka Tautan Jawaban
                  </a>
                ) : null}
                {submission.notes ? (
                  <p className="text-xs text-ink/80">Catatan Anda: {submission.notes}</p>
                ) : null}
                {submission.feedback ? (
                  <div className="mt-2 rounded-lg border border-emerald-200 bg-white p-3 text-xs text-ink">
                    <p className="font-semibold text-emerald-800">Umpan Balik Guru</p>
                    <p className="mt-1">{submission.feedback}</p>
                  </div>
                ) : null}
              </div>
            ) : null}
          </div>

          <form onSubmit={(e) => void handleSubmit(e)} className="soft-panel space-y-4 rounded-2xl p-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                {submission ? "Kirim Ulang Jawaban" : "Kumpulkan Jawaban"}
              </h2>
              <p className="mt-1 text-xs text-muted">
                Tempel tautan Google Drive, GitHub, dokumen, atau media hasil pekerjaan Anda.
              </p>
            </div>

            <label className="block text-xs font-semibold text-ink">
              Tautan Jawaban *
              <input
                required
                type="url"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://drive.google.com/..."
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
              />
            </label>

            <label className="block text-xs font-semibold text-ink">
              Catatan untuk Guru (Opsional)
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Tambahkan keterangan atau catatan pengerjaan..."
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
              />
            </label>

            <Button type="submit" disabled={submitting} className="w-full justify-center">
              <Icon icon="solar:upload-bold-duotone" width={18} height={18} />
              {submitting
                ? "Mengumpulkan..."
                : submission
                  ? "Perbarui Pengumpulan"
                  : "Kumpulkan Tugas"}
            </Button>
          </form>
        </div>
      )}
    </section>
  );
}
