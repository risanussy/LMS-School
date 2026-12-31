"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api } from "@/lib/api";

export type AttemptInfo = {
  id: string;
  status: string;
  score?: number | null;
  submitted_at?: string | null;
};

export type ExamSummary = {
  id: string;
  title: string;
  description?: string;
  class_name?: string;
  subject_name?: string;
  exam_date?: string;
  start_time?: string;
  duration_minutes: number;
  passing_score: number;
  status: string;
  my_attempt?: AttemptInfo | null;
};

type ExamQuestion = {
  id: string;
  question_text: string;
  options: string[];
  points: number;
  order_no: number;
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

function formatExamSchedule(examDate?: string, startTime?: string) {
  if (startTime) return formatDateTime(startTime);
  if (!examDate) return "Jadwal belum diatur";
  const d = new Date(examDate);
  if (Number.isNaN(d.getTime())) return examDate;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function normalizeOptions(raw?: string[] | string): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return [];
    }
  }
  return [];
}

function draftKey(examId: string, attemptId: string) {
  return `lms_exam_draft_${examId}_${attemptId}`;
}

export function StudentExams() {
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [attemptsMap, setAttemptsMap] = useState<Record<string, AttemptInfo | null>>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"aktif" | "riwayat">("aktif");
  const [search, setSearch] = useState("");

  const loadExams = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<{ exams?: ExamSummary[] } | ExamSummary[]>("/exams");
      const list = Array.isArray(res) ? res : (res.exams ?? []);
      setExams(list);

      const initial: Record<string, AttemptInfo | null> = {};
      const needDetail: ExamSummary[] = [];
      for (const ex of list) {
        if (ex.my_attempt !== undefined) {
          initial[ex.id] = ex.my_attempt;
        } else {
          needDetail.push(ex);
        }
      }
      setAttemptsMap(initial);

      // Sinkronkan status attempt jika endpoint list belum menyertakan my_attempt
      if (needDetail.length > 0 && needDetail.length <= 30) {
        const settled = await Promise.allSettled(
          needDetail.map((ex) => api<ExamDetail>(`/exams/${ex.id}`)),
        );
        const enriched: Record<string, AttemptInfo | null> = { ...initial };
        settled.forEach((item, idx) => {
          if (item.status === "fulfilled") {
            enriched[needDetail[idx].id] = item.value.my_attempt ?? null;
          }
        });
        setAttemptsMap(enriched);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat daftar ujian");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const { activeExams, historyExams } = useMemo(() => {
    const active: ExamSummary[] = [];
    const history: ExamSummary[] = [];
    for (const ex of exams) {
      const att = attemptsMap[ex.id] ?? ex.my_attempt ?? null;
      if (att?.submitted_at) history.push(ex);
      else active.push(ex);
    }
    return { activeExams: active, historyExams: history };
  }, [exams, attemptsMap]);

  const displayed = useMemo(() => {
    const source = tab === "aktif" ? activeExams : historyExams;
    const q = search.trim().toLowerCase();
    if (!q) return source;
    return source.filter(
      (ex) =>
        ex.title.toLowerCase().includes(q) ||
        (ex.subject_name || "").toLowerCase().includes(q) ||
        (ex.class_name || "").toLowerCase().includes(q),
    );
  }, [tab, activeExams, historyExams, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Ujian Saya"
        description="Pilih ujian aktif untuk mulai mengerjakan di halaman lembar ujian khusus, atau buka tab Riwayat untuk meninjau hasil."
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
            <Icon icon="solar:document-text-bold-duotone" width={16} height={16} />
            Ujian Aktif ({activeExams.length})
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
            Riwayat Ujian ({historyExams.length})
          </button>
        </div>

        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul ujian atau kelas..."
          className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none sm:w-72"
        />
      </div>

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-44 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : displayed.length === 0 ? (
        <EmptyHint
          title={
            search
              ? "Ujian tidak ditemukan"
              : tab === "aktif"
                ? "Belum ada ujian aktif"
                : "Belum ada riwayat ujian"
          }
          description={
            search
              ? "Coba ubah kata kunci pencarian Anda."
              : tab === "aktif"
                ? "Ujian yang telah diterbitkan oleh guru untuk kelas Anda akan tampil di sini."
                : "Ujian yang telah selesai dikerjakan akan muncul beserta nilainya di sini."
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {displayed.map((exam) => {
            const att = attemptsMap[exam.id] ?? exam.my_attempt ?? null;
            const finished = Boolean(att?.submitted_at);
            const inProgress = Boolean(att?.id && !att.submitted_at);
            const score = Number(att?.score ?? 0);
            const passed = score >= (exam.passing_score || 75);

            return (
              <article
                key={exam.id}
                className="soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    {finished ? (
                      <Badge tone={passed ? "success" : "accent"}>
                        {passed ? "Lulus" : "Belum Lulus"} · {score.toFixed(1)}
                      </Badge>
                    ) : inProgress ? (
                      <Badge tone="accent">Sedang Dikerjakan</Badge>
                    ) : (
                      <Badge tone="sea">{exam.status || "published"}</Badge>
                    )}
                    {exam.class_name ? <Badge tone="muted">Kelas {exam.class_name}</Badge> : null}
                  </div>

                  <h2 className="font-display text-xl font-semibold text-ink">{exam.title}</h2>
                  {exam.description ? (
                    <p className="line-clamp-2 text-sm text-muted">{exam.description}</p>
                  ) : null}

                  <div className="flex flex-wrap gap-4 pt-1 text-xs text-muted">
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon="solar:calendar-bold-duotone" width={15} height={15} />
                      {finished && att?.submitted_at
                        ? `Selesai ${formatDateTime(att.submitted_at)}`
                        : formatExamSchedule(exam.exam_date, exam.start_time)}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Icon icon="solar:clock-circle-bold-duotone" width={15} height={15} />
                      {exam.duration_minutes} menit · KKM {exam.passing_score}
                    </span>
                  </div>
                </div>

                <div className="flex justify-end border-t border-line/70 pt-3">
                  <Link
                    href={`/siswa/ujian/${exam.id}`}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0E56A3]"
                  >
                    <Icon
                      icon={finished ? "solar:eye-bold-duotone" : "solar:pen-new-square-bold-duotone"}
                      width={16}
                      height={16}
                    />
                    {finished
                      ? "Lihat Hasil"
                      : inProgress
                        ? "Lanjutkan Ujian"
                        : "Buka Lembar Ujian"}
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export function StudentExamAttemptPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const examId = typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [attemptId, setAttemptId] = useState("");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [viewMode, setViewMode] = useState<"per_soal" | "semua">("per_soal");
  const [currentIdx, setCurrentIdx] = useState(0);
  const [confirmingSubmit, setConfirmingSubmit] = useState(false);

  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [secondsLeft, setSecondsLeft] = useState<number | null>(null);
  const autoSubmittedRef = useRef(false);

  const loadExam = useCallback(async () => {
    if (!examId) return;
    setLoading(true);
    setError("");
    try {
      const raw = await api<ExamDetail>(`/exams/${examId}`);
      const questions = (Array.isArray(raw.questions) ? raw.questions : [])
        .map((q, i) => ({
          ...q,
          options: normalizeOptions(q.options),
          order_no: Number(q.order_no ?? i + 1),
        }))
        .sort((a, b) => a.order_no - b.order_no);

      const normalized: ExamDetail = { ...raw, questions };
      setExam(normalized);

      if (normalized.my_attempt?.submitted_at) {
        const finalScore = Number(normalized.my_attempt.score ?? 0);
        setAttemptId(normalized.my_attempt.id);
        setSubmitResult({
          attempt_id: normalized.my_attempt.id,
          score: finalScore,
          passing_score: normalized.passing_score,
          passed: finalScore >= (normalized.passing_score || 75),
        });
        setSecondsLeft(null);
      } else if (normalized.my_attempt?.id) {
        const activeId = normalized.my_attempt.id;
        setAttemptId(activeId);
        try {
          const saved = localStorage.getItem(draftKey(examId, activeId));
          if (saved) setAnswers(JSON.parse(saved) as Record<string, string>);
        } catch {
          // abaikan draft corrupt
        }
        setSecondsLeft(Math.max(1, normalized.duration_minutes || 60) * 60);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Gagal memuat lembar ujian");
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    void loadExam();
  }, [loadExam]);

  // Simpan draft jawaban lokal selama pengerjaan
  useEffect(() => {
    if (!examId || !attemptId || submitResult) return;
    try {
      localStorage.setItem(draftKey(examId, attemptId), JSON.stringify(answers));
    } catch {
      // abaikan
    }
  }, [examId, attemptId, answers, submitResult]);

  const submitAnswers = useCallback(async () => {
    if (!exam || !attemptId || submitting) return;
    setSubmitting(true);
    setConfirmingSubmit(false);
    setError("");
    try {
      const res = await api<SubmitResult>(`/exams/${exam.id}/attempts/${attemptId}/submit`, {
        method: "POST",
        body: JSON.stringify({ answers }),
      });
      setSubmitResult(res);
      setSecondsLeft(null);
      try {
        localStorage.removeItem(draftKey(exam.id, attemptId));
      } catch {
        // abaikan
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengumpulkan jawaban ujian");
    } finally {
      setSubmitting(false);
    }
  }, [exam, attemptId, answers, submitting]);

  // Timer hitung mundur
  useEffect(() => {
    if (!attemptId || submitResult || secondsLeft === null) return;
    if (secondsLeft <= 0) {
      if (!autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        void submitAnswers();
      }
      return;
    }
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev === null ? null : Math.max(0, prev - 1)));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [attemptId, submitResult, secondsLeft, submitAnswers]);

  async function handleStartExam() {
    if (!exam) return;
    setStarting(true);
    setError("");
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const resp = await fetch(`${API_URL}/exams/${exam.id}/attempts`, {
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
      let resolvedId = "";
      if (resp.ok && body.id) resolvedId = body.id;
      else if (resp.status === 409 && body.attempt_id) resolvedId = body.attempt_id;
      else throw new Error(body.error || "Gagal memulai sesi ujian");

      setAttemptId(resolvedId);
      setAnswers({});
      setCurrentIdx(0);
      autoSubmittedRef.current = false;
      setSecondsLeft(Math.max(1, exam.duration_minutes || 60) * 60);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memulai ujian");
    } finally {
      setStarting(false);
    }
  }

  const questions = exam?.questions ?? [];
  const totalQ = questions.length;
  const answeredCount = questions.filter((q) => (answers[q.id] || "").trim() !== "").length;
  const progressPct = totalQ > 0 ? Math.round((answeredCount / totalQ) * 100) : 0;
  const formattedClock =
    secondsLeft !== null
      ? `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
          secondsLeft % 60,
        ).padStart(2, "0")}`
      : null;

  const activeQuestion = questions[Math.min(currentIdx, Math.max(0, totalQ - 1))];

  function renderQuestionCard(q: ExamQuestion, idx: number) {
    return (
      <div
        key={q.id}
        className="space-y-4 rounded-2xl border border-line bg-white p-5 shadow-2xs"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#126AC8]">
              Soal {idx + 1} dari {totalQ}
            </p>
            <p className="text-base font-semibold leading-relaxed text-ink">{q.question_text}</p>
          </div>
          <span className="shrink-0 rounded-full bg-[#EAF3FD] px-3 py-1 text-xs font-semibold text-[#126AC8]">
            {q.points} poin
          </span>
        </div>

        {q.options.length > 0 ? (
          <div className="grid gap-2.5">
            {q.options.map((opt, optIdx) => {
              const checked = answers[q.id] === opt;
              const letter = String.fromCharCode(65 + optIdx);
              return (
                <label
                  key={`${q.id}-${optIdx}`}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                    checked
                      ? "border-[#126AC8] bg-[#EAF3FD] font-semibold text-[#0F2942] ring-1 ring-[#126AC8]/30"
                      : "border-line bg-white text-ink hover:border-[#126AC8]/40 hover:bg-[#F3F8FE]"
                  }`}
                >
                  <input
                    type="radio"
                    name={`q-${q.id}`}
                    value={opt}
                    checked={checked}
                    onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: opt }))}
                    className="accent-[#126AC8]"
                  />
                  <span
                    className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                      checked ? "bg-[#126AC8] text-white" : "bg-foam text-ink"
                    }`}
                  >
                    {letter}
                  </span>
                  <span className="min-w-0 flex-1 break-words">{opt}</span>
                </label>
              );
            })}
          </div>
        ) : (
          <textarea
            rows={4}
            value={answers[q.id] || ""}
            onChange={(e) => setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))}
            placeholder="Ketik jawaban Anda di sini..."
            className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
          />
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={exam ? exam.title : "Lembar Ujian"}
        description={
          exam
            ? `${exam.class_name ? `Kelas ${exam.class_name} · ` : ""}Durasi ${exam.duration_minutes} menit · KKM ${exam.passing_score}`
            : "Kerjakan soal ujian dengan tenang dan teliti."
        }
        actions={[
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/siswa/ujian"),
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
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : !exam ? null : submitResult ? (
        <section className="soft-panel mx-auto max-w-2xl space-y-5 rounded-3xl p-8 text-center">
          <div
            className={`mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl ${
              (submitResult.passed ?? submitResult.score >= (exam.passing_score || 75))
                ? "bg-emerald-100 text-emerald-700"
                : "bg-amber-100 text-amber-700"
            }`}
          >
            <Icon
              icon={
                (submitResult.passed ?? submitResult.score >= (exam.passing_score || 75))
                  ? "solar:medal-ribbons-star-bold-duotone"
                  : "solar:clipboard-check-bold-duotone"
              }
              width={36}
              height={36}
            />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Hasil Ujian Anda
            </p>
            <p className="mt-1 font-display text-5xl font-bold text-[#0F2942]">
              {Number(submitResult.score).toFixed(1)}
            </p>
            <div className="mt-3 flex justify-center">
              <Badge
                tone={
                  (submitResult.passed ?? submitResult.score >= (exam.passing_score || 75))
                    ? "success"
                    : "accent"
                }
              >
                {(submitResult.passed ?? submitResult.score >= (exam.passing_score || 75))
                  ? `Lulus (KKM ${exam.passing_score})`
                  : `Belum Mencapai KKM (${exam.passing_score})`}
              </Badge>
            </div>
            {submitResult.total_questions !== undefined ? (
              <p className="mt-3 text-sm text-muted">
                Jawaban benar: <strong>{submitResult.correct_count ?? 0}</strong> dari{" "}
                <strong>{submitResult.total_questions}</strong> soal
              </p>
            ) : null}
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-2">
            <Button href="/siswa/ujian" variant="secondary">
              Lihat Semua Ujian & Riwayat
            </Button>
          </div>
        </section>
      ) : !attemptId ? (
        <section className="soft-panel mx-auto max-w-2xl space-y-5 rounded-3xl p-8">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone="sea">{exam.status || "published"}</Badge>
            {exam.class_name ? <Badge tone="muted">Kelas {exam.class_name}</Badge> : null}
          </div>
          {exam.description ? (
            <p className="text-sm leading-relaxed text-ink/85">{exam.description}</p>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-line bg-white p-4">
              <p className="text-xs text-muted">Jumlah Soal</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">{totalQ} soal</p>
            </div>
            <div className="rounded-xl border border-line bg-white p-4">
              <p className="text-xs text-muted">Durasi</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">
                {exam.duration_minutes} menit
              </p>
            </div>
            <div className="rounded-xl border border-line bg-white p-4">
              <p className="text-xs text-muted">KKM</p>
              <p className="mt-1 font-display text-xl font-bold text-ink">{exam.passing_score}</p>
            </div>
          </div>
          <p className="text-xs text-muted">
            Jadwal: {formatExamSchedule(exam.exam_date, exam.start_time)}. Waktu mulai berjalan
            saat Anda menekan tombol <strong>Mulai Ujian</strong>.
          </p>
          <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
            <Button href="/siswa/ujian" variant="secondary">
              Kembali
            </Button>
            <Button disabled={starting || totalQ === 0} onClick={() => void handleStartExam()}>
              <Icon icon="solar:play-bold-duotone" width={18} height={18} />
              {starting ? "Memulai sesi..." : "Mulai Ujian"}
            </Button>
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-4">
          {/* Kolom Utama Lembar Soal */}
          <div className="min-w-0 space-y-4 lg:col-span-3">
            <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
              <div className="flex flex-wrap items-center gap-3">
                {formattedClock ? (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ${
                      secondsLeft !== null && secondsLeft < 300
                        ? "bg-rose-100 text-rose-700"
                        : "bg-[#EAF3FD] text-[#126AC8]"
                    }`}
                  >
                    <Icon icon="solar:clock-circle-bold-duotone" width={16} height={16} />
                    {formattedClock}
                  </span>
                ) : null}
                <span className="text-xs font-medium text-muted">
                  Terjawab: <strong className="text-ink">{answeredCount}</strong> / {totalQ} soal
                </span>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setViewMode("per_soal")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "per_soal"
                      ? "bg-[#126AC8] text-white"
                      : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                  }`}
                >
                  Per Soal
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("semua")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    viewMode === "semua"
                      ? "bg-[#126AC8] text-white"
                      : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                  }`}
                >
                  Semua Soal
                </button>
              </div>
            </div>

            {totalQ === 0 ? (
              <EmptyHint
                title="Soal belum tersedia"
                description="Guru belum menambahkan soal ke ujian ini."
              />
            ) : viewMode === "per_soal" && activeQuestion ? (
              <>
                {renderQuestionCard(activeQuestion, currentIdx)}
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={currentIdx <= 0}
                    onClick={() => setCurrentIdx((i) => Math.max(0, i - 1))}
                  >
                    <Icon icon="solar:arrow-left-bold-duotone" width={16} height={16} />
                    Sebelumnya
                  </Button>
                  {currentIdx < totalQ - 1 ? (
                    <Button
                      type="button"
                      onClick={() => setCurrentIdx((i) => Math.min(totalQ - 1, i + 1))}
                    >
                      Berikutnya
                      <Icon icon="solar:arrow-right-bold-duotone" width={16} height={16} />
                    </Button>
                  ) : (
                    <Button
                      type="button"
                      disabled={submitting}
                      onClick={() => setConfirmingSubmit(true)}
                    >
                      <Icon icon="solar:check-circle-bold-duotone" width={16} height={16} />
                      Selesai & Kumpulkan
                    </Button>
                  )}
                </div>
              </>
            ) : (
              <div className="space-y-4">
                {questions.map((q, idx) => renderQuestionCard(q, idx))}
              </div>
            )}

            {confirmingSubmit ? (
              <div className="flex flex-col gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-sm font-medium text-amber-900">
                  Kumpulkan sekarang? Anda sudah menjawab{" "}
                  <strong>
                    {answeredCount} dari {totalQ}
                  </strong>{" "}
                  soal.
                </p>
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={submitting}
                    onClick={() => setConfirmingSubmit(false)}
                  >
                    Periksa Lagi
                  </Button>
                  <Button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitAnswers()}
                  >
                    {submitting ? "Mengumpulkan..." : "Ya, Kumpulkan"}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>

          {/* Panel Navigasi Nomor Soal */}
          <aside className="soft-panel h-fit space-y-4 rounded-2xl p-5 lg:sticky lg:top-20">
            <div>
              <h2 className="text-sm font-semibold text-ink">Navigasi Soal</h2>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-foam">
                <div
                  className="h-full rounded-full bg-[#126AC8] transition-all"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs text-muted">{progressPct}% terjawab</p>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const answered = (answers[q.id] || "").trim() !== "";
                const isActive = viewMode === "per_soal" && idx === currentIdx;
                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => {
                      setViewMode("per_soal");
                      setCurrentIdx(idx);
                    }}
                    className={`flex h-9 items-center justify-center rounded-lg border text-xs font-bold transition ${
                      isActive
                        ? "border-[#126AC8] bg-[#126AC8] text-white"
                        : answered
                          ? "border-emerald-300 bg-emerald-100 text-emerald-700"
                          : "border-line bg-white text-ink hover:bg-[#EAF3FD]"
                    }`}
                  >
                    {idx + 1}
                  </button>
                );
              })}
            </div>

            <div className="space-y-1 border-t border-line/70 pt-3 text-[11px] text-muted">
              <p className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded bg-[#126AC8]" /> Soal aktif
              </p>
              <p className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded bg-emerald-200" /> Sudah dijawab
              </p>
              <p className="flex items-center gap-2">
                <span className="inline-block h-3 w-3 rounded border border-line bg-white" /> Belum dijawab
              </p>
            </div>

            <Button
              type="button"
              disabled={submitting || totalQ === 0}
              onClick={() => setConfirmingSubmit(true)}
              className="w-full justify-center"
            >
              <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
              {submitting ? "Mengumpulkan..." : "Kumpulkan Jawaban"}
            </Button>
          </aside>
        </div>
      )}
    </div>
  );
}
