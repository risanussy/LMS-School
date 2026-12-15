"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type Task = {
  id: string;
  title: string;
  class_name?: string;
  subject_name?: string;
  instructions?: string;
  due_date?: string | null;
  submission_count?: number;
  status?: string;
};

type AssignmentListResponse =
  | Task[]
  | {
      assignments?: Task[];
      count?: number;
    };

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

export function StudentAssignments() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submittingId, setSubmittingId] = useState("");
  const [submittedIds, setSubmittedIds] = useState<Record<string, boolean>>({});
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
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

  return (
    <section className="space-y-6">
      <PageHeader
        title="Tugas Saya"
        description="Lihat instruksi tugas dari guru dan kumpulkan tautan hasil pekerjaan Anda sebelum tenggat."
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

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
          <span>{notice}</span>
        </div>
      ) : null}

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 2 }).map((_, i) => (
            <div
              key={i}
              className="soft-panel h-52 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
      ) : tasks.length === 0 && !error ? (
        <EmptyHint
          title="Belum ada tugas"
          description="Tugas baru untuk kelas Anda akan muncul di halaman ini."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {tasks.map((task) => {
            const isSubmitted = Boolean(submittedIds[task.id]);
            const statusLabel = isSubmitted
              ? "Terkumpul"
              : task.status || "Ditugaskan";

            return (
              <article
                key={task.id}
                className="soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <Badge tone={isSubmitted ? "success" : "sea"}>
                      {statusLabel}
                    </Badge>
                    <span className="text-xs text-muted">
                      {task.subject_name || task.class_name || "Tugas Kelas"} ·{" "}
                      {formatDueDate(task.due_date)}
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-semibold text-ink">
                    {task.title}
                  </h2>
                  {task.instructions ? (
                    <p className="text-sm text-muted">{task.instructions}</p>
                  ) : null}
                </div>

                <form
                  className="grid gap-3 border-t border-line/70 pt-4"
                  onSubmit={async (e) => {
                    e.preventDefault();
                    const form = e.currentTarget;
                    const payload = Object.fromEntries(new FormData(form));
                    setSubmittingId(task.id);
                    setError("");
                    setNotice("");
                    try {
                      await api(`/assignments/${task.id}/submit`, {
                        method: "POST",
                        body: JSON.stringify(payload),
                      });
                      form.reset();
                      setSubmittedIds((prev) => ({ ...prev, [task.id]: true }));
                      setNotice(`Jawaban untuk "${task.title}" berhasil dikumpulkan.`);
                      await load();
                    } catch (err) {
                      setError(
                        err instanceof Error
                          ? err.message
                          : "Gagal mengumpulkan tugas",
                      );
                    } finally {
                      setSubmittingId("");
                    }
                  }}
                >
                  <label className="block text-xs font-semibold text-ink">
                    Tautan jawaban
                    <input
                      required
                      name="file_url"
                      type="url"
                      placeholder="https://drive.google.com/..."
                      className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] focus:border-sea focus:outline-none"
                    />
                  </label>
                  <label className="block text-xs font-semibold text-ink">
                    Catatan
                    <textarea
                      name="notes"
                      rows={2}
                      placeholder="Catatan tambahan untuk guru (opsional)"
                      className="mt-1 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-[#126AC8] focus:border-sea focus:outline-none"
                    />
                  </label>
                  <div className="flex justify-end">
                    <Button type="submit" disabled={submittingId === task.id}>
                      <Icon icon="solar:upload-bold-duotone" width={18} height={18} />
                      {submittingId === task.id
                        ? "Mengumpulkan..."
                        : isSubmitted
                          ? "Kirim Ulang Tugas"
                          : "Kumpulkan Tugas"}
                    </Button>
                  </div>
                </form>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
