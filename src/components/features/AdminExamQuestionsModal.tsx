"use client";

import { useCallback, useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { api, fetchChoices } from "@/lib/api";

export type AdminExamTarget = {
  id: string;
  title?: string;
  subject_name?: string;
  class_name?: string;
  status?: string;
};

type ExamQuestion = {
  id: string;
  question_text: string;
  options: string[];
  correct_answer?: string;
  points: number;
  order_no: number;
};

type QuestionBankOption = {
  id: string;
  title?: string;
  questions_count?: number;
  question_count?: number;
};

type BankQuestionRaw = {
  id?: string;
  question_text: string;
  options?: unknown;
  correct_answer: string;
  points?: number;
};

type ExamDetailResponse = {
  questions?: ExamQuestion[];
  exam?: { questions?: ExamQuestion[] };
};

function normalizeOptions(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === "string") return item.trim();
        if (item && typeof item === "object") {
          const obj = item as Record<string, unknown>;
          return String(obj.text ?? obj.label ?? obj.value ?? "").trim();
        }
        return String(item ?? "").trim();
      })
      .filter(Boolean);
  }
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? normalizeOptions(parsed) : [];
    } catch {
      return [];
    }
  }
  return [];
}

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];

export function AdminExamQuestionsModal({
  exam,
  onClose,
}: {
  exam: AdminExamTarget | null;
  onClose: () => void;
}) {
  const [tab, setTab] = useState<"list" | "manual" | "bank">("list");
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [loadingQs, setLoadingQs] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Hapus soal
  const [confirmDeleteId, setConfirmDeleteId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  // Form tambah / edit manual
  const [editingId, setEditingId] = useState("");
  const [qType, setQType] = useState<"mcq" | "short">("mcq");
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [shortAnswer, setShortAnswer] = useState("");
  const [points, setPoints] = useState("10");
  const [saving, setSaving] = useState(false);

  // Impor Bank Soal
  const [banks, setBanks] = useState<QuestionBankOption[]>([]);
  const [loadingBanks, setLoadingBanks] = useState(false);
  const [selectedBankId, setSelectedBankId] = useState("");
  const [bankPreview, setBankPreview] = useState<BankQuestionRaw[]>([]);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [importing, setImporting] = useState(false);

  const resetForm = useCallback(() => {
    setEditingId("");
    setQType("mcq");
    setQuestionText("");
    setOptions(["", "", "", ""]);
    setCorrectIndex(0);
    setShortAnswer("");
    setPoints("10");
  }, []);

  const loadQuestions = useCallback(async (examId: string) => {
    setLoadingQs(true);
    setError("");
    try {
      const res = await api<ExamDetailResponse>(`/exams/${examId}`);
      const list = Array.isArray(res?.questions)
        ? res.questions
        : Array.isArray(res?.exam?.questions)
          ? res.exam.questions
          : [];
      setQuestions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar soal ujian");
      setQuestions([]);
    } finally {
      setLoadingQs(false);
    }
  }, []);

  useEffect(() => {
    if (!exam) return;
    setTab("list");
    setError("");
    setNotice("");
    setConfirmDeleteId("");
    resetForm();
    void loadQuestions(exam.id);

    setLoadingBanks(true);
    fetchChoices<QuestionBankOption>("/question-banks")
      .then((list) => {
        setBanks(list);
        if (list.length > 0) {
          setSelectedBankId((prev) => prev || list[0].id);
        }
      })
      .catch(() => setBanks([]))
      .finally(() => setLoadingBanks(false));
  }, [exam, loadQuestions, resetForm]);

  useEffect(() => {
    if (!exam || tab !== "bank" || !selectedBankId) {
      setBankPreview([]);
      return;
    }
    let active = true;
    setLoadingPreview(true);
    api<{ questions?: BankQuestionRaw[] }>(`/question-banks/${selectedBankId}`)
      .then((res) => {
        if (active) {
          setBankPreview(Array.isArray(res?.questions) ? res.questions : []);
        }
      })
      .catch(() => {
        if (active) setBankPreview([]);
      })
      .finally(() => {
        if (active) setLoadingPreview(false);
      });
    return () => {
      active = false;
    };
  }, [exam, tab, selectedBankId]);

  function startEdit(q: ExamQuestion) {
    setError("");
    setNotice("");
    setConfirmDeleteId("");
    setEditingId(q.id);
    setQuestionText(q.question_text || "");
    setPoints(String(Number(q.points) > 0 ? Number(q.points) : 1));
    const opts = normalizeOptions(q.options);
    if (opts.length > 0) {
      setQType("mcq");
      const padded = opts.length >= 2 ? opts : [...opts, ""];
      setOptions(padded);
      const ansNorm = (q.correct_answer ?? "").trim().toLowerCase();
      const foundIdx = padded.findIndex((o) => o.trim().toLowerCase() === ansNorm);
      setCorrectIndex(foundIdx >= 0 ? foundIdx : 0);
      setShortAnswer("");
    } else {
      setQType("short");
      setShortAnswer(q.correct_answer ?? "");
      setOptions(["", "", "", ""]);
      setCorrectIndex(0);
    }
    setTab("manual");
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    if (!exam) return;
    setError("");
    setNotice("");

    const text = questionText.trim();
    if (!text) {
      setError("Pertanyaan wajib diisi.");
      return;
    }
    const pts = Number(points);
    if (!Number.isFinite(pts) || pts <= 0) {
      setError("Poin soal harus lebih dari 0.");
      return;
    }

    let payloadOptions: string[] = [];
    let payloadAnswer = "";

    if (qType === "mcq") {
      const selected = (options[correctIndex] ?? "").trim();
      payloadOptions = options.map((o) => o.trim()).filter(Boolean);
      if (payloadOptions.length < 2) {
        setError("Isi minimal 2 opsi jawaban untuk pilihan ganda.");
        return;
      }
      if (!selected) {
        setError("Opsi yang ditandai sebagai kunci jawaban tidak boleh kosong.");
        return;
      }
      payloadAnswer = selected;
    } else {
      payloadAnswer = shortAnswer.trim();
      if (!payloadAnswer) {
        setError("Kunci jawaban wajib diisi.");
        return;
      }
    }

    setSaving(true);
    try {
      if (editingId) {
        await api(`/exams/${exam.id}/questions/${editingId}`, {
          method: "PUT",
          body: JSON.stringify({
            question_text: text,
            options: payloadOptions,
            correct_answer: payloadAnswer,
            points: pts,
          }),
        });
        resetForm();
        setNotice("Soal berhasil diperbarui.");
        await loadQuestions(exam.id);
        setTab("list");
      } else {
        await api(`/exams/${exam.id}/import-questions`, {
          method: "POST",
          body: JSON.stringify({
            questions: [
              {
                question_text: text,
                options: payloadOptions,
                correct_answer: payloadAnswer,
                points: pts,
              },
            ],
          }),
        });
        setQuestionText("");
        setOptions(["", "", "", ""]);
        setCorrectIndex(0);
        setShortAnswer("");
        setNotice("Soal berhasil ditambahkan ke ujian.");
        await loadQuestions(exam.id);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : editingId
            ? "Gagal memperbarui soal"
            : "Gagal menambahkan soal",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleImportBank() {
    if (!exam) return;
    setError("");
    setNotice("");
    if (!selectedBankId) {
      setError("Pilih paket Bank Soal terlebih dahulu.");
      return;
    }
    if (bankPreview.length === 0) {
      setError("Paket Bank Soal yang dipilih belum memiliki soal.");
      return;
    }

    const list = bankPreview.map((q) => ({
      question_text: String(q.question_text ?? "").trim(),
      options: normalizeOptions(q.options),
      correct_answer: String(q.correct_answer ?? "").trim(),
      points: Number(q.points) > 0 ? Number(q.points) : 1,
    }));

    setImporting(true);
    try {
      await api(`/exams/${exam.id}/import-questions`, {
        method: "POST",
        body: JSON.stringify({ questions: list }),
      });
      setNotice(`${list.length} soal berhasil diimpor dari Bank Soal.`);
      await loadQuestions(exam.id);
      setTab("list");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengimpor soal dari Bank Soal");
    } finally {
      setImporting(false);
    }
  }

  async function handleDeleteQuestion(qid: string) {
    if (!exam) return;
    setDeletingId(qid);
    setError("");
    setNotice("");
    try {
      await api(`/exams/${exam.id}/questions/${qid}`, { method: "DELETE" });
      setConfirmDeleteId("");
      setNotice("Soal berhasil dihapus.");
      await loadQuestions(exam.id);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus soal");
    } finally {
      setDeletingId("");
    }
  }

  const totalPoints = questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0);

  return (
    <Modal
      open={Boolean(exam)}
      onClose={() => {
        if (!saving && !importing && !deletingId) onClose();
      }}
      title={exam ? `Kelola Soal — ${exam.title || "Ujian"}` : "Kelola Soal"}
      description={
        exam
          ? [exam.subject_name, exam.class_name, `Total ${questions.length} soal (${totalPoints} poin)`]
              .filter(Boolean)
              .join(" · ")
          : undefined
      }
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Tabs */}
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("list");
              resetForm();
              setError("");
              setNotice("");
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "list"
                ? "bg-[#126AC8] text-white"
                : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            Daftar Soal ({questions.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("manual");
              setError("");
              setNotice("");
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "manual"
                ? "bg-[#126AC8] text-white"
                : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            {editingId ? "Edit Soal" : "+ Tambah Manual"}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("bank");
              resetForm();
              setError("");
              setNotice("");
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
              tab === "bank"
                ? "bg-[#126AC8] text-white"
                : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            Impor Bank Soal
          </button>
        </div>

        {error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700">
            {error}
          </div>
        ) : null}

        {notice ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-700">
            {notice}
          </div>
        ) : null}

        <div className="max-h-[60vh] overflow-y-auto pr-1">
          {/* TAB 1: DAFTAR SOAL */}
          {tab === "list" ? (
            loadingQs ? (
              <p className="py-6 text-center text-sm text-muted">Memuat daftar soal...</p>
            ) : questions.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-ink/15 bg-ink/[0.02] p-6 text-center">
                <p className="text-sm font-semibold text-ink">Belum ada soal pada ujian ini</p>
                <p className="mt-1 text-xs text-muted">
                  Tambahkan butir soal secara manual atau impor dari Bank Soal.
                </p>
                <div className="mt-4 flex justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setTab("manual");
                    }}
                    className="rounded-xl bg-[#126AC8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#0f5bb0]"
                  >
                    + Tambah Soal Manual
                  </button>
                  <button
                    type="button"
                    onClick={() => setTab("bank")}
                    className="rounded-xl bg-[#EAF3FD] px-3.5 py-2 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
                  >
                    Impor Bank Soal
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {questions.map((q, idx) => {
                  const ansNorm = (q.correct_answer ?? "").trim().toLowerCase();
                  const opts = normalizeOptions(q.options);
                  return (
                    <div key={q.id} className="rounded-2xl border border-ink/10 bg-white p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-md bg-[#EAF3FD] px-2 py-0.5 text-xs font-semibold text-[#126AC8]">
                              Soal {idx + 1}
                            </span>
                            <span className="text-xs font-medium text-muted">
                              {q.points} poin
                            </span>
                          </div>
                          <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-ink">
                            {q.question_text}
                          </p>
                        </div>

                        {confirmDeleteId === q.id ? (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              disabled={deletingId === q.id}
                              onClick={() => void handleDeleteQuestion(q.id)}
                              className="rounded-lg bg-red-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-red-700 disabled:opacity-60"
                            >
                              {deletingId === q.id ? "Menghapus..." : "Yakin Hapus"}
                            </button>
                            <button
                              type="button"
                              disabled={deletingId === q.id}
                              onClick={() => setConfirmDeleteId("")}
                              className="rounded-lg border border-ink/15 px-2.5 py-1 text-xs font-medium text-muted transition hover:text-ink"
                            >
                              Batal
                            </button>
                          </div>
                        ) : (
                          <div className="flex shrink-0 items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => startEdit(q)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#EAF3FD] px-2.5 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
                            >
                              <Icon icon="solar:pen-bold-duotone" width={14} height={14} />
                              Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(q.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white"
                            >
                              <Icon icon="solar:trash-bin-minimalistic-bold-duotone" width={14} height={14} />
                              Hapus
                            </button>
                          </div>
                        )}
                      </div>

                      {opts.length > 0 ? (
                        <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                          {opts.map((opt, optIdx) => {
                            const isCorrect = ansNorm !== "" && opt.trim().toLowerCase() === ansNorm;
                            return (
                              <li
                                key={`${q.id}-${optIdx}`}
                                className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                                  isCorrect
                                    ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-800"
                                    : "border-ink/10 bg-ink/[0.02] text-ink"
                                }`}
                              >
                                <span className="shrink-0 font-bold">
                                  {OPTION_LABELS[optIdx] ?? optIdx + 1}.
                                </span>
                                <span className="min-w-0 flex-1 break-words">{opt}</span>
                                {isCorrect ? (
                                  <span className="shrink-0 text-[11px] text-emerald-700">✓ Kunci</span>
                                ) : null}
                              </li>
                            );
                          })}
                        </ul>
                      ) : q.correct_answer ? (
                        <p className="mt-2 inline-flex rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800">
                          Kunci jawaban: {q.correct_answer}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )
          ) : null}

          {/* TAB 2: TAMBAH / EDIT MANUAL */}
          {tab === "manual" ? (
            <form onSubmit={(e) => void handleSaveQuestion(e)} className="space-y-4">
              {editingId ? (
                <div className="flex items-center justify-between gap-2 rounded-xl border border-blue-200 bg-[#EAF3FD] px-3.5 py-2 text-xs text-[#126AC8]">
                  <span className="font-semibold">Sedang mengedit butir soal</span>
                  <button
                    type="button"
                    onClick={() => {
                      resetForm();
                      setTab("list");
                    }}
                    className="font-semibold underline hover:opacity-80"
                  >
                    Batal Edit
                  </button>
                </div>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setQType("mcq")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      qType === "mcq"
                        ? "bg-ink text-white"
                        : "border border-ink/15 bg-white text-muted hover:text-ink"
                    }`}
                  >
                    Pilihan Ganda
                  </button>
                  <button
                    type="button"
                    onClick={() => setQType("short")}
                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                      qType === "short"
                        ? "bg-ink text-white"
                        : "border border-ink/15 bg-white text-muted hover:text-ink"
                    }`}
                  >
                    Isian Singkat
                  </button>
                </div>

                <label className="flex items-center gap-2 text-xs font-medium text-ink">
                  Poin
                  <input
                    type="number"
                    min={1}
                    step="any"
                    value={points}
                    onChange={(e) => setPoints(e.target.value)}
                    className="w-20 rounded-xl border border-ink/15 px-2.5 py-1.5 text-xs outline-none focus:border-[#126AC8]"
                  />
                </label>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Pertanyaan
                </label>
                <textarea
                  rows={3}
                  required
                  value={questionText}
                  onChange={(e) => setQuestionText(e.target.value)}
                  placeholder="Tulis pertanyaan ujian di sini..."
                  className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm outline-none focus:border-[#126AC8]"
                />
              </div>

              {qType === "mcq" ? (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-ink">
                      Opsi Jawaban (pilih radio untuk kunci jawaban)
                    </span>
                    {options.length < 6 ? (
                      <button
                        type="button"
                        onClick={() => setOptions((prev) => [...prev, ""])}
                        className="text-xs font-semibold text-[#126AC8] hover:underline"
                      >
                        + Tambah Opsi
                      </button>
                    ) : null}
                  </div>
                  {options.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correct-option"
                        checked={correctIndex === idx}
                        onChange={() => setCorrectIndex(idx)}
                        title="Tandai sebagai kunci jawaban"
                        className="h-4 w-4 shrink-0 accent-emerald-600"
                      />
                      <span className="w-5 shrink-0 text-xs font-bold text-muted">
                        {OPTION_LABELS[idx] ?? idx + 1}.
                      </span>
                      <input
                        type="text"
                        value={opt}
                        onChange={(e) => {
                          const val = e.target.value;
                          setOptions((prev) => prev.map((o, i) => (i === idx ? val : o)));
                        }}
                        placeholder={`Teks opsi ${OPTION_LABELS[idx] ?? idx + 1}`}
                        className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#126AC8] ${
                          correctIndex === idx ? "border-emerald-400 bg-emerald-50/40" : "border-ink/15"
                        }`}
                      />
                      {options.length > 2 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setOptions((prev) => prev.filter((_, i) => i !== idx));
                            setCorrectIndex((prev) => {
                              if (prev === idx) return 0;
                              return prev > idx ? prev - 1 : prev;
                            });
                          }}
                          className="rounded-lg p-1.5 text-muted transition hover:bg-red-50 hover:text-red-600"
                          title="Hapus opsi"
                        >
                          <Icon icon="solar:close-circle-bold" width={18} height={18} />
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <p className="text-[11px] text-muted">
                    Opsi bertanda hijau akan disimpan sebagai kunci jawaban otomatis saat siswa mengumpulkan ujian.
                  </p>
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-ink">
                    Kunci Jawaban
                  </label>
                  <input
                    type="text"
                    required
                    value={shortAnswer}
                    onChange={(e) => setShortAnswer(e.target.value)}
                    placeholder="Contoh: Soekarno"
                    className="w-full rounded-xl border border-ink/15 px-3 py-2 text-sm outline-none focus:border-[#126AC8]"
                  />
                </div>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    resetForm();
                    setTab("list");
                  }}
                  className="rounded-xl border border-ink/15 px-4 py-2 text-xs font-semibold text-muted transition hover:text-ink"
                >
                  Kembali ke Daftar
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f5bb0] disabled:opacity-60"
                >
                  {saving
                    ? "Menyimpan..."
                    : editingId
                      ? "Simpan Perubahan"
                      : "Simpan Soal"}
                </button>
              </div>
            </form>
          ) : null}

          {/* TAB 3: IMPOR BANK SOAL */}
          {tab === "bank" ? (
            <div className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-semibold text-ink">
                  Pilih Paket Bank Soal
                </label>
                {loadingBanks ? (
                  <p className="text-xs text-muted">Memuat paket Bank Soal...</p>
                ) : banks.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-ink/15 p-3 text-xs text-muted">
                    Belum ada paket Bank Soal. Buat dulu di menu <strong>Bank Soal</strong>, atau gunakan tab <strong>+ Tambah Manual</strong>.
                  </p>
                ) : (
                  <select
                    value={selectedBankId}
                    onChange={(e) => setSelectedBankId(e.target.value)}
                    className="w-full rounded-xl border border-ink/15 bg-white px-3 py-2 text-sm outline-none focus:border-[#126AC8]"
                  >
                    <option value="">-- Pilih Bank Soal --</option>
                    {banks.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.title || "Bank Soal"} ({Number(b.questions_count ?? b.question_count ?? 0)} soal)
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {selectedBankId ? (
                <div className="rounded-2xl border border-ink/10 bg-ink/[0.02] p-3">
                  {loadingPreview ? (
                    <p className="text-xs text-muted">Memuat pratinjau soal...</p>
                  ) : bankPreview.length === 0 ? (
                    <p className="text-xs text-muted">Paket ini masih kosong (0 soal).</p>
                  ) : (
                    <>
                      <p className="mb-2 text-xs font-semibold text-ink">
                        Pratinjau: {bankPreview.length} soal siap diimpor
                      </p>
                      <ul className="space-y-1.5 text-xs text-ink">
                        {bankPreview.map((q, idx) => (
                          <li key={q.id ?? idx} className="rounded-lg bg-white px-2.5 py-1.5">
                            {idx + 1}. {q.question_text} ({Number(q.points) > 0 ? Number(q.points) : 1} poin)
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              ) : null}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={importing || bankPreview.length === 0}
                  onClick={() => void handleImportBank()}
                  className="rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#0f5bb0] disabled:opacity-60"
                >
                  {importing ? "Mengimpor..." : `Impor ${bankPreview.length} Soal ke Ujian`}
                </button>
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </Modal>
  );
}
