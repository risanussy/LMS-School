"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api, fetchChoices } from "@/lib/api";

type ExamItem = { id: string; title: string };
type ResultRow = {
  id?: string;
  attempt_id?: string;
  student_id?: string;
  student_name?: string;
  nis?: string;
  class_name?: string;
  exam_title?: string;
  correct_count?: number;
  total_questions?: number;
  score?: number;
  passed?: boolean;
  status?: string;
  submitted_at?: string;
};

type AutoGradeResponse = {
  exam_id?: string;
  questions_count?: number;
  graded_count?: number;
};

function scoreTone(score: number) {
  if (score >= 85) return "text-success";
  if (score >= 75) return "text-sea";
  return "text-accent-deep";
}

function statusBadge(status?: string): {
  label: string;
  tone: "sea" | "accent" | "success" | "danger" | "muted";
} {
  const s = (status || "").toLowerCase();
  if (s === "auto_graded" || s === "graded") {
    return { label: "Dinilai Otomatis", tone: "success" };
  }
  if (s === "submitted") {
    return { label: "Perlu Review", tone: "accent" };
  }
  if (s === "in_progress") {
    return { label: "Berlangsung", tone: "muted" };
  }
  return { label: status || "Selesai", tone: "sea" };
}

export default function GuruAutoGradePage() {
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [examId, setExamId] = useState("");
  const [rows, setRows] = useState<ResultRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [grading, setGrading] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    let active = true;
    async function loadExams() {
      setLoading(true);
      try {
        const list = await fetchChoices<ExamItem>("/exams");
        if (!active) return;
        setExams(list);
        if (list.length > 0) setExamId(list[0].id);
      } catch (err) {
        if (!active) return;
        setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat daftar ujian" });
      } finally {
        if (active) setLoading(false);
      }
    }
    loadExams();
    return () => {
      active = false;
    };
  }, []);

  async function loadResults(targetId: string, keepFeedback = false) {
    if (!targetId) return;
    setLoading(true);
    if (!keepFeedback) setFeedback(null);
    try {
      const list = await fetchChoices<ResultRow>(`/exams/${targetId}/results`);
      setRows(list);
    } catch (err) {
      setRows([]);
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal memuat hasil ujian" });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (examId) loadResults(examId);
  }, [examId]);

  async function handleAutoGrade() {
    if (!examId) return;
    setGrading(true);
    setFeedback(null);
    try {
      const res = await api<AutoGradeResponse>(`/exams/${examId}/auto-grade`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.questions_count === 0) {
        setFeedback({
          type: "err",
          text: `Ujian ini belum memiliki soal — ${res.graded_count ?? 0} pengumpulan tetap bernilai 0.`,
        });
      } else {
        setFeedback({
          type: "ok",
          text: `Auto-grade selesai dijalankan (${res.graded_count ?? 0} peserta dinilai dari ${res.questions_count ?? 0} soal).`,
        });
      }
      await loadResults(examId, true);
    } catch (err) {
      setFeedback({ type: "err", text: err instanceof Error ? err.message : "Gagal menjalankan auto-grade" });
    } finally {
      setGrading(false);
    }
  }

  const selectedExamTitle = exams.find((e) => e.id === examId)?.title || "-";
  const auto = rows.filter(
    (r) => (r.status || "").toLowerCase().includes("auto") || (r.status || "").toLowerCase() === "graded",
  ).length;
  const avg = rows.length > 0 ? Math.round(rows.reduce((s, r) => s + Number(r.score ?? 0), 0) / rows.length) : 0;

  return (
    <>
      <PageHeader
        title="Auto Grade"
        description="Soal pilihan ganda dinilai otomatis begitu siswa mengumpulkan."
        actions={[
          {
            label: grading ? "Memproses..." : "Jalankan Auto Grade",
            icon: "solar:magic-stick-3-bold-duotone",
            variant: "accent",
            onClick: handleAutoGrade,
            disabled: grading || !examId,
          },
        ]}
      />

      {feedback ? (
        <div
          className={`soft-panel mb-4 rounded-2xl p-4 text-sm ${
            feedback.type === "ok" ? "bg-success/10 text-success" : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="soft-panel mb-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl p-4">
        <label className="flex items-center gap-3">
          <span className="text-sm font-medium text-ink">Pilih Ujian</span>
          <select
            value={examId}
            onChange={(e) => setExamId(e.target.value)}
            className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
          >
            {exams.length === 0 ? <option value="">Belum ada ujian</option> : null}
            {exams.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.title}
              </option>
            ))}
          </select>
        </label>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pengumpulan" value={String(rows.length)} hint="Total peserta masuk" icon="solar:inbox-in-bold-duotone" tone="sea" />
        <StatCard label="Dinilai Otomatis" value={String(auto)} hint="Tanpa koreksi manual" icon="solar:magic-stick-3-bold-duotone" tone="success" />
        <StatCard label="Perlu Review" value={String(Math.max(0, rows.length - auto))} hint="Belum/perlu review" icon="solar:pen-new-square-bold-duotone" tone="accent" />
        <StatCard label="Rata-rata Skor" value={String(avg)} hint="Dari yang sudah masuk" icon="solar:chart-bold-duotone" tone="ink" />
      </section>

      <div className="soft-panel mt-6 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-sea/10 to-accent/10 p-4 text-sm text-ink">
        <Icon icon="solar:info-circle-bold-duotone" width={20} height={20} className="text-sea" />
        Kunci jawaban diambil dari soal ujian & Bank Soal.
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat hasil ujian...</div>
        ) : rows.length === 0 ? (
          <EmptyHint
            title="Belum ada pengumpulan ujian"
            description="Hasil ujian siswa akan muncul di sini setelah ada peserta yang mengumpulkan."
          />
        ) : (
          <DataTable<ResultRow>
            rows={rows}
            rowKey={(r) => r.attempt_id || r.id || r.student_id || ""}
            columns={[
              {
                key: "student",
                header: "Siswa",
                render: (r) => (
                  <div>
                    <p className="font-medium">{r.student_name || "Siswa"}</p>
                    <p className="text-xs text-muted">{r.class_name || (r.nis ? `NIS ${r.nis}` : "-")}</p>
                  </div>
                ),
              },
              {
                key: "exam",
                header: "Ujian",
                render: (r) => <span className="text-muted">{r.exam_title || selectedExamTitle}</span>,
              },
              {
                key: "submitted",
                header: "Dikumpulkan",
                render: (r) => (r.submitted_at ? String(r.submitted_at).slice(0, 16).replace("T", " ") : "-"),
              },
              {
                key: "correct",
                header: "Benar",
                render: (r) => (
                  <span className="tabular-nums">
                    {r.correct_count ?? 0}/{r.total_questions ?? 0}
                  </span>
                ),
              },
              {
                key: "score",
                header: "Skor Otomatis",
                render: (r) => (
                  <span className={`font-display text-lg font-semibold tabular-nums ${scoreTone(Number(r.score ?? 0))}`}>
                    {r.score ?? 0}
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                render: (r) => {
                  const st = statusBadge(r.status);
                  return (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={st.tone}>{st.label}</Badge>
                      {typeof r.passed === "boolean" && (r.status || "").toLowerCase() !== "in_progress" ? (
                        <Badge tone={r.passed ? "success" : "danger"}>
                          {r.passed ? "Lulus" : "Belum Lulus"}
                        </Badge>
                      ) : null}
                    </div>
                  );
                },
              },
            ]}
          />
        )}
      </div>
    </>
  );
}
