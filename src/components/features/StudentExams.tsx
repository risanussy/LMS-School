"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api } from "@/lib/api";

type ExamSummary = {
  id: string;
  title: string;
  description?: string;
  class_name?: string;
  exam_date?: string;
  start_time?: string;
  duration_minutes: number;
  passing_score: number;
  status: string;
};

type ExamQuestion = {
  id: string;
  question_text: string;
  options: string[];
  points: number;
  order_no: number;
};

type AttemptInfo = {
  id: string;
  status: string;
  score?: number | null;
  submitted_at?: string | null;
};

type ExamDetail = ExamSummary & {
  questions: ExamQuestion[];
  my_attempt?: AttemptInfo | null;
};

type SubmitResult = {
  attempt_id?: string;
  score: number;
  earned_points?: number;
  total_points?: number;
  correct_count?: number;
  total_questions?: number;
  passing_score?: number;
  passed?: boolean;
};

function formatDateTime(raw?: string) {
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

export function StudentExams() {
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [activeExam, setActiveExam] = useState<ExamDetail | null>(null);
  const [attemptId, setAttemptId] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startingId, setStartingId] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<{ exams?: ExamSummary[] } | ExamSummary[]>("/exams");
      const list = Array.isArray(res) ? res : (res.exams ?? []);
      setExams(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar ujian");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  useEffect(() => {
    if (!activeExam || submitResult || secondsLeft === null || secondsLeft <= 0) {
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [activeExam, submitResult, secondsLeft]);

  async function startOrOpenExam(examId: string) {
    setStartingId(examId);
    setError("");
    setSubmitResult(null);
    try {
      const detail = await api<ExamDetail>(`/exams/${examId}`);
      if (detail.my_attempt?.submitted_at) {
        const finalScore = Number(detail.my_attempt.score ?? 0);
        setActiveExam(detail);
        setAttemptId(detail.my_attempt.id);
        setSubmitResult({
          attempt_id: detail.my_attempt.id,
          score: finalScore,
          passing_score: detail.passing_score,
          passed: finalScore >= detail.passing_score,
        });
        setSecondsLeft(null);
        return;
      }

      let resolvedAttemptId = detail.my_attempt?.id ?? "";
      if (!resolvedAttemptId) {
        const token =
          typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
        const resp = await fetch(`${API_URL}/exams/${examId}/attempts`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
          },
          body: JSON.stringify({}),
        });
        const body = (await resp.json().catch(() => ({}))) as {
          id?: string;
          attempt_id?: string;
          error?: string;
        };
        if (resp.ok && body.id) {
          resolvedAttemptId = body.id;
        } else if (resp.status === 409 && body.attempt_id) {
          resolvedAttemptId = body.attempt_id;
        } else {
          throw new Error(body.error || "Gagal memulai sesi ujian");
        }
      }

      setActiveExam(detail);
      setAttemptId(resolvedAttemptId);
      setAnswers({});
      setSecondsLeft(Math.max(1, detail.duration_minutes || 60) * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuka ujian");
    } finally {
      setStartingId("");
    }
  }

  async function handleSubmitExam(e: React.FormEvent) {
    e.preventDefault();
    if (!activeExam || !attemptId) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await api<SubmitResult>(
        `/exams/${activeExam.id}/attempts/${attemptId}/submit`,
        {
          method: "POST",
          body: JSON.stringify({ answers }),
        },
      );
      setSubmitResult(res);
      setSecondsLeft(null);
      await loadExams();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengumpulkan jawaban ujian");
    } finally {
      setSubmitting(false);
    }
  }

  const answeredCount = activeExam
    ? activeExam.questions.filter((q) => (answers[q.id] || "").trim() !== "").length
    : 0;

  const formattedClock =
    secondsLeft !== null
      ? `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
          secondsLeft % 60,
        ).padStart(2, "0")}`
      : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ujian Saya"
        description="Pilih ujian aktif untuk memulai sesi pengerjaan soal dan melihat hasil penilaian otomatis."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void loadExams(),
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

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="soft-panel h-40 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
      ) : exams.length === 0 ? (
        <EmptyHint
          title="Belum ada ujian aktif"
          description="Ujian yang telah diterbitkan oleh guru untuk kelas Anda akan tampil di sini."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {exams.map((exam) => (
            <article
              key={exam.id}
              className="soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5"
            >
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Badge tone="accent">{exam.status || "published"}</Badge>
                  {exam.class_name ? (
                    <span className="text-xs font-medium text-muted">
                      Kelas {exam.class_name}
                    </span>
                  ) : null}
                </div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  {exam.title}
                </h2>
                {exam.description ? (
                  <p className="text-sm text-muted">{exam.description}</p>
                ) : null}
                <div className="grid grid-cols-2 gap-2 pt-2 text-xs text-muted">
                  <div className="flex items-center gap-1.5">
                    <Icon icon="solar:calendar-bold-duotone" width={15} height={15} />
                    <span>{formatDateTime(exam.start_time || exam.exam_date)}</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Icon icon="solar:clock-circle-bold-duotone" width={15} height={15} />
                    <span>
                      {exam.duration_minutes} menit · KKM {exam.passing_score}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex justify-end border-t border-line/70 pt-3">
                <Button
                  disabled={startingId === exam.id}
                  onClick={() => void startOrOpenExam(exam.id)}
                >
                  <Icon icon="solar:pen-new-square-bold-duotone" width={18} height={18} />
                  {startingId === exam.id ? "Membuka sesi..." : "Kerjakan / Lihat Hasil"}
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(activeExam)}
        onClose={() => {
          if (!submitting) {
            setActiveExam(null);
            setSubmitResult(null);
            setSecondsLeft(null);
          }
        }}
        title={activeExam?.title || "Lembar Ujian"}
        description={
          activeExam
            ? `Durasi ${activeExam.duration_minutes} menit · KKM ${activeExam.passing_score}`
            : undefined
        }
        maxWidthClass="max-w-3xl"
      >
        {activeExam && submitResult ? (
          <div className="space-y-5">
            <div className="rounded-2xl border border-line bg-foam/70 p-6 text-center">
              <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                Hasil Penilaian Ujian
              </p>
              <p className="mt-2 font-display text-5xl font-bold text-ink">
                {Number(submitResult.score).toFixed(1)}
              </p>
              <div className="mt-3 flex justify-center">
                <Badge
                  tone={
                    submitResult.passed ??
                    submitResult.score >= (activeExam.passing_score || 75)
                      ? "success"
                      : "danger"
                  }
                >
                  {(submitResult.passed ??
                  submitResult.score >= (activeExam.passing_score || 75))
                    ? "Lulus KKM"
                    : "Belum Mencapai KKM"}
                </Badge>
              </div>
              {submitResult.total_questions !== undefined ? (
                <p className="mt-3 text-sm text-muted">
                  Jawaban benar: {submitResult.correct_count ?? 0} dari{" "}
                  {submitResult.total_questions} soal
                </p>
              ) : null}
            </div>
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  setActiveExam(null);
                  setSubmitResult(null);
                }}
              >
                Selesai
              </Button>
            </div>
          </div>
        ) : activeExam ? (
          <form onSubmit={(e) => void handleSubmitExam(e)} className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-foam px-4 py-3 text-xs font-semibold text-ink">
              <span>
                Terjawab: {answeredCount} / {activeExam.questions.length} soal
              </span>
              {formattedClock ? (
                <span className="inline-flex items-center gap-1.5 text-sea">
                  <Icon icon="solar:alarm-bold-duotone" width={16} height={16} />
                  Sisa waktu: {formattedClock}
                </span>
              ) : null}
            </div>

            {activeExam.questions.length === 0 ? (
              <EmptyHint
                title="Butir soal belum tersedia"
                description="Hubungi guru pengampu apabila daftar soal pada ujian ini masih kosong."
              />
            ) : (
              <div className="space-y-4">
                {activeExam.questions.map((q, idx) => (
                  <div
                    key={q.id}
                    className="rounded-2xl border border-line bg-white p-4 shadow-2xs text-[#126AC8]"
                  >
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <p className="text-sm font-semibold text-ink">
                        {idx + 1}. {q.question_text}
                      </p>
                      <span className="shrink-0 rounded-full bg-foam px-2.5 py-0.5 text-xs font-medium text-muted">
                        {q.points} poin
                      </span>
                    </div>

                    {Array.isArray(q.options) && q.options.length > 0 ? (
                      <div className="grid gap-2">
                        {q.options.map((opt, optIdx) => {
                          const checked = answers[q.id] === opt;
                          const letter = String.fromCharCode(65 + optIdx);
                          return (
                            <label
                              key={`${q.id}-${optIdx}`}
                              className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                                checked
                                  ? "border-sea bg-sea/10 font-medium text-[#126AC8]"
                                  : "border-line bg-white text-[#126AC8] hover:bg-[#126AC8] hover:text-white/60"
                              }`}
                            >
                              <input
                                type="radio"
                                name={`q-${q.id}`}
                                value={opt}
                                checked={checked}
                                onChange={() =>
                                  setAnswers((prev) => ({ ...prev, [q.id]: opt }))
                                }
                                className="accent-sea"
                              />
                              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-foam text-xs font-semibold text-ink">
                                {letter}
                              </span>
                              <span>{opt}</span>
                            </label>
                          );
                        })}
                      </div>
                    ) : (
                      <input
                        type="text"
                        value={answers[q.id] || ""}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder="Ketik jawaban singkat Anda..."
                        className="w-full rounded-xl border border-line px-3.5 py-2.5 text-sm text-ink focus:border-sea focus:outline-none"
                      />
                    )}
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 border-t border-line/70 pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={submitting}
                onClick={() => {
                  setActiveExam(null);
                  setSecondsLeft(null);
                }}
              >
                Tutup
              </Button>
              <Button
                type="submit"
                disabled={submitting || activeExam.questions.length === 0}
              >
                <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
                {submitting ? "Mengumpulkan..." : "Kumpulkan Jawaban"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
