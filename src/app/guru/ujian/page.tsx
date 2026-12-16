"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type ExamRow = {
  id: string;
  class_id?: string;
  subject_id?: string;
  title: string;
  description?: string;
  subject_name?: string;
  subject?: string;
  class_name?: string;
  start_time?: string;
  scheduled_at?: string;
  exam_date?: string;
  duration_minutes?: number;
  passing_score?: number;
  status?: string;
};

type ClassOption = { id: string; name: string };
type SubjectOption = { id: string; name: string };

type QuestionBankOption = {
  id: string;
  title?: string;
  difficulty?: string;
  questions_count?: number;
  question_count?: number;
};

type BankQuestionRaw = {
  id: string;
  question_text: string;
  options?: string[] | string;
  correct_answer: string;
  points?: number;
};

type ExamStats = {
  attempts_count: number;
  scored_count: number;
  avg_score: number;
  min_score: number;
  max_score: number;
  passed_count: number;
  pass_rate_percent: number;
};

function normalizeOptions(raw?: string[] | string): string[] {
  if (Array.isArray(raw)) return raw.map(String);
  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(String);
    } catch {
      return raw.split(",").map((s) => s.trim()).filter(Boolean);
    }
  }
  return [];
}

function normalizeStatus(raw?: string): "Draft" | "Berlangsung" | "Selesai" {
  const s = (raw || "").toLowerCase();
  if (
    s === "published" ||
    s === "ongoing" ||
    s === "berlangsung" ||
    s === "active"
  ) {
    return "Berlangsung";
  }
  if (s === "completed" || s === "finished" || s === "selesai") {
    return "Selesai";
  }
  return "Draft";
}

const statusTone = {
  Draft: "muted",
  Berlangsung: "accent",
  Selesai: "success",
} as const;

export default function GuruUjianPage() {
  const [rows, setRows] = useState<ExamRow[]>([]);
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [banks, setBanks] = useState<QuestionBankOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create / Edit Exam modal
  const [openForm, setOpenForm] = useState(false);
  const [editingExam, setEditingExam] = useState<ExamRow | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [duration, setDuration] = useState("60");
  const [passingScore, setPassingScore] = useState("75");
  const [saving, setSaving] = useState(false);

  // Import Questions modal
  const [importTarget, setImportTarget] = useState<ExamRow | null>(null);
  const [importSource, setImportSource] = useState<"bank" | "json">("bank");
  const [selectedBankId, setSelectedBankId] = useState("");
  const [bankPreview, setBankPreview] = useState<BankQuestionRaw[]>([]);
  const [loadingBankPreview, setLoadingBankPreview] = useState(false);
  const [questionsJson, setQuestionsJson] = useState(
    () =>
      JSON.stringify(
        [
          {
            question_text: "2 + 2 = ?",
            options: ["3", "4", "5"],
            correct_answer: "4",
            points: 10,
          },
        ],
        null,
        2,
      ),
  );
  const [importing, setImporting] = useState(false);

  // Action states
  const [publishingId, setPublishingId] = useState("");
  const [deletingId, setDeletingId] = useState("");
  const [statsModal, setStatsModal] = useState<{
    exam: ExamRow;
    stats: ExamStats;
  } | null>(null);
  const [loadingStatsId, setLoadingStatsId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [examList, classList, subjectList, bankList] = await Promise.all([
        fetchChoices<ExamRow>("/exams"),
        fetchChoices<ClassOption>("/classes").catch(() => []),
        fetchChoices<SubjectOption>("/subjects").catch(() => []),
        fetchChoices<QuestionBankOption>("/question-banks").catch(() => []),
      ]);
      setRows(examList);
      setClasses(classList);
      setSubjects(subjectList);
      setBanks(bankList);
      if (classList.length > 0) {
        setClassId((prev) => prev || classList[0].id);
      }
      if (bankList.length > 0) {
        setSelectedBankId((prev) => prev || bankList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar ujian",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!importTarget || importSource !== "bank" || !selectedBankId) {
      setBankPreview([]);
      return;
    }
    let active = true;
    async function fetchBankItems() {
      setLoadingBankPreview(true);
      try {
        const res = await api<{ questions?: BankQuestionRaw[] }>(
          `/question-banks/${selectedBankId}`,
        );
        if (!active) return;
        setBankPreview(Array.isArray(res?.questions) ? res.questions : []);
      } catch {
        if (active) setBankPreview([]);
      } finally {
        if (active) setLoadingBankPreview(false);
      }
    }
    void fetchBankItems();
    return () => {
      active = false;
    };
  }, [importTarget, importSource, selectedBankId]);

  function openCreateModal() {
    setEditingExam(null);
    setTitle("");
    setDescription("");
    setClassId(classes[0]?.id || "");
    setSubjectId("");
    setDuration("60");
    setPassingScore("75");
    setOpenForm(true);
  }

  function openEditModal(exam: ExamRow) {
    setEditingExam(exam);
    setTitle(exam.title || "");
    setDescription(exam.description || "");
    setClassId(exam.class_id || classes[0]?.id || "");
    setSubjectId(exam.subject_id || "");
    setDuration(String(exam.duration_minutes || 60));
    setPassingScore(String(exam.passing_score || 75));
    setOpenForm(true);
  }

  async function handleSaveExam(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        duration_minutes: Number(duration) || 60,
        passing_score: Number(passingScore) || 75,
      };
      if (classId) payload.class_id = classId;
      if (subjectId) payload.subject_id = subjectId;

      if (editingExam) {
        await api(`/exams/${editingExam.id}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
        setNotice(`Ujian "${title.trim()}" berhasil diperbarui.`);
      } else {
        await api("/exams", {
          method: "POST",
          body: JSON.stringify(payload),
        });
        setNotice(
          "Ujian baru berhasil dibuat. Silakan impor soal dari Bank Soal lalu klik Terbitkan agar tampil di siswa.",
        );
      }
      setOpenForm(false);
      setEditingExam(null);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan ujian");
    } finally {
      setSaving(false);
    }
  }

  async function handleImportQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!importTarget) return;
    setImporting(true);
    setError("");
    setNotice("");
    try {
      let list: Array<{
        question_text: string;
        options: string[];
        correct_answer: string;
        points: number;
      }> = [];

      if (importSource === "bank") {
        if (!selectedBankId) {
          throw new Error("Pilih paket Bank Soal terlebih dahulu");
        }
        if (bankPreview.length === 0) {
          throw new Error("Paket Bank Soal yang dipilih masih kosong (0 soal)");
        }
        list = bankPreview.map((q) => ({
          question_text: q.question_text,
          options: normalizeOptions(q.options),
          correct_answer: q.correct_answer,
          points: Number(q.points) || 5,
        }));
      } else {
        const parsed = JSON.parse(questionsJson);
        const rawList = Array.isArray(parsed) ? parsed : parsed.questions;
        if (!Array.isArray(rawList) || rawList.length === 0) {
          throw new Error("Format JSON soal harus berupa array non-kosong");
        }
        list = rawList;
      }

      await api(`/exams/${importTarget.id}/import-questions`, {
        method: "POST",
        body: JSON.stringify({ questions: list }),
      });
      setImportTarget(null);
      setNotice(
        `${list.length} soal berhasil diimpor ke ujian "${importTarget.title}". Klik Terbitkan jika status ujian masih Draft.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengimpor soal ujian",
      );
    } finally {
      setImporting(false);
    }
  }

  const handlePublish = useCallback(
    async (exam: ExamRow) => {
      setPublishingId(exam.id);
      setError("");
      setNotice("");
      try {
        await api(`/exams/${exam.id}/publish`, { method: "POST" });
        setNotice(
          `Ujian "${exam.title}" berhasil diterbitkan dan sekarang tampil di akun siswa kelas terkait.`,
        );
        await load();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : "Gagal menerbitkan ujian",
        );
      } finally {
        setPublishingId("");
      }
    },
    [load],
  );

  const handleDeleteExam = useCallback(
    async (exam: ExamRow) => {
      if (!window.confirm(`Hapus ujian "${exam.title}"?`)) return;
      setDeletingId(exam.id);
      setError("");
      setNotice("");
      try {
        await api(`/exams/${exam.id}`, { method: "DELETE" });
        setNotice(`Ujian "${exam.title}" berhasil dihapus.`);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus ujian");
      } finally {
        setDeletingId("");
      }
    },
    [load],
  );

  const handleOpenStats = useCallback(async (exam: ExamRow) => {
    setLoadingStatsId(exam.id);
    setError("");
    try {
      const st = await api<ExamStats>(`/exams/${exam.id}/stats`);
      setStatsModal({ exam, stats: st });
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat statistik ujian",
      );
    } finally {
      setLoadingStatsId("");
    }
  }, []);

  const columns: Column<ExamRow>[] = useMemo(
    () => [
      {
        key: "title",
        header: "Judul Ujian",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.title}</p>
            <p className="text-xs text-muted">
              {r.class_name ? `Kelas ${r.class_name}` : "Belum pilih kelas"}
              {r.subject_name || r.subject ? ` · ${r.subject_name || r.subject}` : ""}
            </p>
          </div>
        ),
      },
      {
        key: "duration",
        header: "Durasi & KKM",
        render: (r) => (
          <span className="text-xs text-muted">
            {r.duration_minutes ? `${r.duration_minutes} menit` : "-"} · KKM{" "}
            {r.passing_score ?? 75}
          </span>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (r) => {
          const st = normalizeStatus(r.status);
          return <Badge tone={statusTone[st]}>{st}</Badge>;
        },
      },
      {
        key: "actions",
        header: "Aksi",
        render: (r) => {
          const isDraft = normalizeStatus(r.status) === "Draft";
          return (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="secondary"
                onClick={() => {
                  setImportTarget(r);
                  setImportSource(banks.length > 0 ? "bank" : "json");
                }}
              >
                <Icon icon="solar:import-bold-duotone" width={16} height={16} />
                Impor Soal
              </Button>
              {isDraft ? (
                <Button
                  variant="accent"
                  disabled={publishingId === r.id}
                  onClick={() => void handlePublish(r)}
                >
                  <Icon icon="solar:plain-bold-duotone" width={16} height={16} />
                  {publishingId === r.id ? "Menerbitkan..." : "Terbitkan"}
                </Button>
              ) : null}
              <Button variant="ghost" onClick={() => openEditModal(r)}>
                <Icon icon="solar:pen-bold-duotone" width={16} height={16} />
                Edit
              </Button>
              <Button
                variant="ghost"
                disabled={loadingStatsId === r.id}
                onClick={() => void handleOpenStats(r)}
              >
                <Icon
                  icon="solar:chart-square-bold-duotone"
                  width={16}
                  height={16}
                />
                {loadingStatsId === r.id ? "Memuat..." : "Statistik"}
              </Button>
              <Button
                variant="danger"
                disabled={deletingId === r.id}
                onClick={() => void handleDeleteExam(r)}
              >
                <Icon
                  icon="solar:trash-bin-trash-bold-duotone"
                  width={16}
                  height={16}
                />
                {deletingId === r.id ? "Menghapus..." : "Hapus"}
              </Button>
            </div>
          );
        },
      },
    ],
    [
      banks.length,
      publishingId,
      loadingStatsId,
      deletingId,
      handlePublish,
      handleOpenStats,
      handleDeleteExam,
    ],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Ujian"
        description="Buat jadwal ujian per kelas, impor soal dari Bank Soal, dan terbitkan agar tampil di siswa."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Buat Ujian",
            icon: "solar:add-circle-bold-duotone",
            onClick: openCreateModal,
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

      <DataTable<ExamRow>
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada ujian"
        emptyDescription="Klik Buat Ujian untuk menyiapkan ujian baru."
      />

      {/* Modal Buat / Edit Ujian */}
      <Modal
        open={openForm}
        onClose={() => !saving && setOpenForm(false)}
        title={editingExam ? "Edit Ujian" : "Buat Ujian Baru"}
      >
        <form onSubmit={(e) => void handleSaveExam(e)} className="grid gap-4">
          <label className="block text-sm font-medium text-ink">
            Judul Ujian
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ulangan Harian 1"
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>

          <label className="block text-sm font-medium text-ink">
            Kelas Tujuan (Wajib agar muncul di siswa kelas tersebut)
            <select
              required
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
            >
              <option value="">-- Pilih Kelas --</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          {subjects.length > 0 ? (
            <label className="block text-sm font-medium text-ink">
              Mata Pelajaran (Opsional)
              <select
                value={subjectId}
                onChange={(e) => setSubjectId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
              >
                <option value="">-- Umum / Semua Mapel --</option>
                {subjects.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </label>
          ) : null}

          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-ink">
              Durasi (Menit)
              <input
                required
                type="number"
                min={5}
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
            <label className="block text-sm font-medium text-ink">
              KKM / Nilai Lulus
              <input
                required
                type="number"
                min={1}
                max={100}
                value={passingScore}
                onChange={(e) => setPassingScore(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
              />
            </label>
          </div>

          <label className="block text-sm font-medium text-ink">
            Deskripsi / Petunjuk (Opsional)
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Kerjakan dengan jujur dan teliti."
              className="mt-1 w-full rounded-xl border border-line p-3 text-sm"
            />
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setOpenForm(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving
                ? "Menyimpan..."
                : editingExam
                  ? "Simpan Perubahan"
                  : "Simpan Ujian"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Impor Soal dari Bank Soal atau JSON */}
      <Modal
        open={Boolean(importTarget)}
        onClose={() => !importing && setImportTarget(null)}
        title={
          importTarget ? `Impor Soal — ${importTarget.title}` : "Impor Soal"
        }
        maxWidthClass="max-w-2xl"
      >
        <form
          onSubmit={(e) => void handleImportQuestions(e)}
          className="space-y-4"
        >
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setImportSource("bank")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                importSource === "bank" ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              Dari Bank Soal
            </button>
            <button
              type="button"
              onClick={() => setImportSource("json")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                importSource === "json" ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              Input JSON Manual
            </button>
          </div>

          {importSource === "bank" ? (
            <div className="space-y-3">
              <label className="block text-sm font-medium text-ink">
                Pilih Paket Bank Soal
                <select
                  value={selectedBankId}
                  onChange={(e) => setSelectedBankId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
                >
                  <option value="">-- Pilih Bank Soal --</option>
                  {banks.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title || "Bank Soal"} (
                      {Number(b.questions_count ?? b.question_count ?? 0)} soal)
                    </option>
                  ))}
                </select>
              </label>

              {loadingBankPreview ? (
                <p className="text-xs text-muted">Memuat butir soal...</p>
              ) : (
                <div className="rounded-xl border border-line bg-foam/50 p-3 text-xs">
                  <p className="font-semibold text-ink">
                    Pratinjau Soal Siap Diimpor: {bankPreview.length} butir
                  </p>
                  {bankPreview.length > 0 ? (
                    <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto text-muted">
                      {bankPreview.map((q, idx) => (
                        <li key={q.id}>
                          {idx + 1}. {q.question_text} ({q.points ?? 5} poin)
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-1 text-muted">
                      Paket ini belum memiliki butir soal. Tambahkan soal dulu di menu Bank Soal.
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : (
            <label className="block text-sm font-medium text-ink">
              Daftar Butir Soal (JSON Array)
              <textarea
                required
                rows={9}
                value={questionsJson}
                onChange={(e) => setQuestionsJson(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line p-3 font-mono text-xs"
              />
            </label>
          )}

          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={importing}
              onClick={() => setImportTarget(null)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={
                importing ||
                (importSource === "bank" && bankPreview.length === 0)
              }
            >
              {importing ? "Mengimpor..." : "Impor ke Ujian"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Statistik */}
      <Modal
        open={Boolean(statsModal)}
        onClose={() => setStatsModal(null)}
        title={
          statsModal ? `Statistik — ${statsModal.exam.title}` : "Statistik Ujian"
        }
      >
        {statsModal ? (
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-foam p-4">
              <p className="text-xs text-muted">Jumlah Peserta</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">
                {statsModal.stats.attempts_count}
              </p>
            </div>
            <div className="rounded-xl bg-foam p-4">
              <p className="text-xs text-muted">Rata-rata Nilai</p>
              <p className="mt-1 font-display text-2xl font-semibold text-ink">
                {Number(statsModal.stats.avg_score ?? 0).toFixed(1)}
              </p>
            </div>
            <div className="rounded-xl bg-foam p-4">
              <p className="text-xs text-muted">Nilai Tertinggi</p>
              <p className="mt-1 font-display text-2xl font-semibold text-success">
                {Number(statsModal.stats.max_score ?? 0).toFixed(1)}
              </p>
            </div>
            <div className="rounded-xl bg-foam p-4">
              <p className="text-xs text-muted">Tingkat Kelulusan</p>
              <p className="mt-1 font-display text-2xl font-semibold text-sea">
                {Number(statsModal.stats.pass_rate_percent ?? 0).toFixed(1)}%
              </p>
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
}
