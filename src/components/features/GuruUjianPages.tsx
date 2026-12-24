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
import { api, fetchChoices } from "@/lib/api";
import {
  downloadQuestionTemplate,
  parseQuestionExcel,
  type ImportedQuestionItem,
} from "@/lib/excelQuestions";
import { confirmDelete } from "@/lib/swal";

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
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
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

export function GuruUjianListPage() {
  const router = useRouter();
  const [rows, setRows] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [publishingId, setPublishingId] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<
    "all" | "Draft" | "Berlangsung" | "Selesai"
  >("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const examList = await fetchChoices<ExamRow>("/exams");
      setRows(examList);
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
      if (!(await confirmDelete(`Hapus ujian "${exam.title}"?`))) return;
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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      const st = normalizeStatus(r.status);
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        (r.class_name || "").toLowerCase().includes(q) ||
        (r.subject_name || r.subject || "").toLowerCase().includes(q)
      );
    });
  }, [rows, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);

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
              {r.subject_name || r.subject
                ? ` · ${r.subject_name || r.subject}`
                : ""}
            </p>
          </div>
        ),
      },
      {
        key: "duration",
        header: "Durasi & KKM",
        render: (r) => (
          <span className="text-sm text-ink">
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
        className: "text-right",
        render: (r) => {
          const isDraft = normalizeStatus(r.status) === "Draft";
          return (
            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button href={`/guru/ujian/${r.id}/impor`} variant="secondary">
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
              <Button href={`/guru/ujian/${r.id}/edit`} variant="ghost">
                <Icon icon="solar:pen-bold-duotone" width={16} height={16} />
                Edit
              </Button>
              <Button href={`/guru/ujian/${r.id}/statistik`} variant="ghost">
                <Icon
                  icon="solar:chart-square-bold-duotone"
                  width={16}
                  height={16}
                />
                Statistik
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
    [publishingId, deletingId, handlePublish, handleDeleteExam],
  );

  return (
    <section className="space-y-6">
      <PageHeader
        title="Manajemen Ujian"
        description="Buat ujian, impor soal dari Bank Soal atau Excel, terbitkan ke kelas, dan pantau statistik hasil siswa."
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
            variant: "primary",
            onClick: () => router.push("/guru/ujian/tambah"),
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
        <PaginatedTable<ExamRow>
          columns={columns}
          rows={filtered}
          rowKey={(r) => r.id}
          emptyTitle={
            search || statusFilter !== "all"
              ? "Ujian tidak ditemukan"
              : "Belum ada ujian"
          }
          emptyDescription={
            search || statusFilter !== "all"
              ? "Coba ubah kata kunci pencarian atau filter status."
              : "Klik Buat Ujian untuk mulai menyiapkan ujian kelas."
          }
          search={{
            value: search,
            onChange: (val) => {
              setSearch(val);
              setPage(1);
            },
            placeholder: "Cari judul ujian, kelas, atau mapel...",
          }}
          toolbarExtra={
            <div className="flex flex-wrap gap-1.5">
              {(["all", "Draft", "Berlangsung", "Selesai"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab);
                    setPage(1);
                  }}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                    statusFilter === tab
                      ? "bg-[#126AC8] text-white"
                      : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                  }`}
                >
                  {tab === "all" ? "Semua" : tab}
                </button>
              ))}
            </div>
          }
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

export function GuruUjianFormPage({ mode }: { mode: "create" | "edit" }) {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const examId =
    mode === "edit" && typeof params?.id === "string"
      ? decodeURIComponent(params.id)
      : "";

  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [subjects, setSubjects] = useState<SubjectOption[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [classId, setClassId] = useState("");
  const [subjectId, setSubjectId] = useState("");
  const [duration, setDuration] = useState("60");
  const [passingScore, setPassingScore] = useState("75");

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function init() {
      setLoading(true);
      setError("");
      try {
        const [classList, subjectList] = await Promise.all([
          fetchChoices<ClassOption>("/classes").catch(() => []),
          fetchChoices<SubjectOption>("/subjects").catch(() => []),
        ]);
        if (!active) return;
        setClasses(classList);
        setSubjects(subjectList);

        if (mode === "edit" && examId) {
          let detail: ExamRow | null = null;
          try {
            detail = await api<ExamRow>(`/exams/${examId}`);
          } catch {
            const list = await fetchChoices<ExamRow>("/exams");
            detail = list.find((e) => e.id === examId) ?? null;
          }
          if (!active) return;
          if (!detail) {
            setError("Data ujian tidak ditemukan.");
            return;
          }
          setTitle(detail.title || "");
          setDescription(detail.description || "");
          setClassId(detail.class_id || classList[0]?.id || "");
          setSubjectId(detail.subject_id || "");
          setDuration(String(detail.duration_minutes || 60));
          setPassingScore(String(detail.passing_score || 75));
        } else {
          setClassId(classList[0]?.id || "");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Gagal memuat formulir ujian",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [mode, examId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      const payload: Record<string, unknown> = {
        title: title.trim(),
        description: description.trim(),
        duration_minutes: Number(duration) || 60,
        passing_score: Number(passingScore) || 75,
      };
      if (classId) payload.class_id = classId;
      if (subjectId) payload.subject_id = subjectId;

      if (mode === "edit" && examId) {
        await api(`/exams/${examId}`, {
          method: "PUT",
          body: JSON.stringify(payload),
        });
      } else {
        await api("/exams", {
          method: "POST",
          body: JSON.stringify(payload),
        });
      }
      router.push("/guru/ujian");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menyimpan ujian");
      setSaving(false);
    }
  }

  return (
    <section className="space-y-6">
      <PageHeader
        title={mode === "edit" ? "Edit Ujian" : "Buat Ujian Baru"}
        description={
          mode === "edit"
            ? "Perbarui judul, deskripsi, durasi, KKM, kelas, atau mata pelajaran ujian."
            : "Setelah ujian disimpan, lanjutkan dengan mengimpor soal lalu terbitkan agar muncul di akun siswa."
        }
        actions={[
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/guru/ujian"),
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
      ) : (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="soft-panel grid gap-5 rounded-2xl p-6 md:grid-cols-2"
        >
          <label className="block text-xs font-semibold text-ink md:col-span-2">
            Judul Ujian *
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: UTS Matematika Semester Ganjil"
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-ink">
            Kelas
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            >
              <option value="">Pilih kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-ink">
            Mata Pelajaran
            <select
              value={subjectId}
              onChange={(e) => setSubjectId(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            >
              <option value="">Pilih mata pelajaran</option>
              {subjects.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-xs font-semibold text-ink">
            Durasi (Menit) *
            <input
              required
              type="number"
              min={1}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-ink">
            Nilai KKM *
            <input
              required
              type="number"
              min={0}
              max={100}
              value={passingScore}
              onChange={(e) => setPassingScore(e.target.value)}
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <label className="block text-xs font-semibold text-ink md:col-span-2">
            Deskripsi / Petunjuk Ujian
            <textarea
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tuliskan petunjuk pengerjaan untuk siswa..."
              className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink placeholder:text-muted focus:border-[#126AC8] focus:outline-none"
            />
          </label>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-4 md:col-span-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => router.push("/guru/ujian")}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              <Icon icon="solar:diskette-bold-duotone" width={18} height={18} />
              {saving
                ? "Menyimpan..."
                : mode === "edit"
                  ? "Simpan Perubahan"
                  : "Simpan Ujian"}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

export function GuruUjianImportPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const examId =
    typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [exam, setExam] = useState<ExamRow | null>(null);
  const [banks, setBanks] = useState<QuestionBankOption[]>([]);
  const [importSource, setImportSource] = useState<"bank" | "excel">("bank");
  const [selectedBankId, setSelectedBankId] = useState("");
  const [bankPreview, setBankPreview] = useState<BankQuestionRaw[]>([]);
  const [loadingBankPreview, setLoadingBankPreview] = useState(false);

  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<ImportedQuestionItem[]>([]);
  const [excelError, setExcelError] = useState("");
  const [parsingExcel, setParsingExcel] = useState(false);
  const [excelInputKey, setExcelInputKey] = useState(0);

  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!examId) return;
    let active = true;
    async function init() {
      setLoading(true);
      setError("");
      try {
        const [examRes, bankRes] = await Promise.allSettled([
          api<ExamRow>(`/exams/${examId}`),
          fetchChoices<QuestionBankOption>("/question-banks"),
        ]);
        if (!active) return;

        if (examRes.status === "fulfilled") {
          setExam(examRes.value);
        } else {
          setError("Data ujian tidak ditemukan.");
        }

        const bankList = bankRes.status === "fulfilled" ? bankRes.value : [];
        setBanks(bankList);
        if (bankList.length > 0) {
          setSelectedBankId(bankList[0].id);
          setImportSource("bank");
        } else {
          setImportSource("excel");
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Gagal memuat halaman impor soal",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void init();
    return () => {
      active = false;
    };
  }, [examId]);

  useEffect(() => {
    if (importSource !== "bank" || !selectedBankId) {
      setBankPreview([]);
      return;
    }
    let active = true;
    setLoadingBankPreview(true);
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
        if (active) setLoadingBankPreview(false);
      });
    return () => {
      active = false;
    };
  }, [importSource, selectedBankId]);

  async function handleExcelChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0] ?? null;
    setExcelFile(file);
    setExcelError("");
    setExcelPreview([]);
    if (!file) return;
    setParsingExcel(true);
    try {
      const parsed = await parseQuestionExcel(file);
      setExcelPreview(parsed);
    } catch (err) {
      setExcelError(
        err instanceof Error ? err.message : "Gagal membaca file Excel",
      );
    } finally {
      setParsingExcel(false);
    }
  }

  async function handleImport(e: React.FormEvent) {
    e.preventDefault();
    if (!examId) return;
    setImporting(true);
    setError("");
    setNotice("");
    try {
      let list: ImportedQuestionItem[] = [];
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
        if (excelPreview.length === 0) {
          throw new Error(
            "Upload file Excel (.xlsx / .xls) yang valid terlebih dahulu.",
          );
        }
        list = excelPreview;
      }

      await api(`/exams/${examId}/import-questions`, {
        method: "POST",
        body: JSON.stringify({ questions: list }),
      });

      setExcelFile(null);
      setExcelPreview([]);
      setExcelError("");
      setExcelInputKey((k) => k + 1);
      setNotice(
        `${list.length} soal berhasil diimpor ke ujian "${exam?.title || ""}".`,
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengimpor soal ujian",
      );
    } finally {
      setImporting(false);
    }
  }

  async function handlePublishNow() {
    if (!examId) return;
    setPublishing(true);
    setError("");
    setNotice("");
    try {
      await api(`/exams/${examId}/publish`, { method: "POST" });
      setExam((prev) => (prev ? { ...prev, status: "published" } : prev));
      setNotice(
        `Ujian "${exam?.title || ""}" berhasil diterbitkan dan sekarang tampil di akun siswa.`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerbitkan ujian");
    } finally {
      setPublishing(false);
    }
  }

  const previewItems =
    importSource === "bank"
      ? bankPreview.map((q) => ({
          question_text: q.question_text,
          options: normalizeOptions(q.options),
          correct_answer: q.correct_answer,
          points: Number(q.points) || 5,
        }))
      : excelPreview;

  return (
    <section className="space-y-6">
      <PageHeader
        title={exam ? `Impor Soal: ${exam.title}` : "Impor Soal Ujian"}
        description="Pilih sumber soal dari paket Bank Soal atau unggah file Excel (.xlsx / .xls)."
        actions={[
          {
            label: "Kembali ke Daftar",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/guru/ujian"),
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
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <div className="flex items-center gap-2">
            <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
            <span>{notice}</span>
          </div>
          {exam && normalizeStatus(exam.status) === "Draft" ? (
            <Button
              variant="accent"
              disabled={publishing}
              onClick={() => void handlePublishNow()}
            >
              {publishing ? "Menerbitkan..." : "Terbitkan Sekarang"}
            </Button>
          ) : null}
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : (
        <form
          onSubmit={(e) => void handleImport(e)}
          className="soft-panel space-y-5 rounded-2xl p-6"
        >
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setImportSource("bank")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                importSource === "bank"
                  ? "bg-[#126AC8] text-white"
                  : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
              }`}
            >
              <Icon icon="solar:database-bold-duotone" width={16} height={16} />
              Dari Bank Soal
            </button>
            <button
              type="button"
              onClick={() => setImportSource("excel")}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                importSource === "excel"
                  ? "bg-[#126AC8] text-white"
                  : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
              }`}
            >
              <Icon icon="solar:file-text-bold-duotone" width={16} height={16} />
              Upload Excel (.xlsx / .xls)
            </button>
          </div>

          {importSource === "bank" ? (
            <label className="block text-xs font-semibold text-ink">
              Pilih Paket Bank Soal
              <select
                value={selectedBankId}
                onChange={(e) => setSelectedBankId(e.target.value)}
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm font-normal text-ink focus:border-[#126AC8] focus:outline-none"
              >
                <option value="">-- Pilih paket bank soal --</option>
                {banks.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.title || "Paket Soal"} (
                    {b.questions_count ?? b.question_count ?? 0} soal)
                  </option>
                ))}
              </select>
            </label>
          ) : (
            <div className="space-y-3 rounded-xl border border-dashed border-line bg-foam/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-sm font-semibold text-ink">
                    Unggah File Excel Soal
                  </p>
                  <p className="text-xs text-muted">
                    Gunakan template resmi agar kolom opsi dan kunci jawaban terbaca akurat.
                  </p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => downloadQuestionTemplate("template-soal-ujian.xlsx")}
                >
                  <Icon
                    icon="solar:download-minimalistic-bold-duotone"
                    width={16}
                    height={16}
                  />
                  Unduh Template
                </Button>
              </div>
              <input
                key={excelInputKey}
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => void handleExcelChange(e)}
                className="block w-full rounded-xl border border-line bg-white px-3 py-2 text-xs text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-[#EAF3FD] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-[#126AC8]"
              />
              {excelFile ? (
                <p className="text-xs text-muted">File dipilih: {excelFile.name}</p>
              ) : null}
              {parsingExcel ? (
                <p className="text-xs text-[#126AC8]">Membaca isi file Excel...</p>
              ) : null}
              {excelError ? (
                <p className="text-xs font-medium text-danger">{excelError}</p>
              ) : null}
            </div>
          )}

          <div className="space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Pratinjau Soal ({previewItems.length} soal)
            </p>
            {loadingBankPreview ? (
              <div className="h-24 animate-pulse rounded-xl bg-foam" />
            ) : previewItems.length === 0 ? (
              <EmptyHint
                title="Belum ada soal untuk pratinjau"
                description={
                  importSource === "bank"
                    ? "Pilih paket Bank Soal yang sudah berisi soal."
                    : "Unggah file Excel yang sesuai template untuk melihat pratinjau."
                }
              />
            ) : (
              <div className="space-y-2">
                {previewItems.slice(0, 10).map((q, idx) => (
                  <div
                    key={idx}
                    className="rounded-xl border border-line bg-white p-4 text-sm"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-medium text-ink">
                        {idx + 1}. {q.question_text}
                      </p>
                      <Badge tone="sea">{q.points} poin</Badge>
                    </div>
                    {q.options.length > 0 ? (
                      <p className="mt-1.5 text-xs text-muted">
                        Opsi: {q.options.join(" | ")}
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs font-semibold text-emerald-700">
                      Kunci: {q.correct_answer || "-"}
                    </p>
                  </div>
                ))}
                {previewItems.length > 10 ? (
                  <p className="text-xs text-muted">
                    ...dan {previewItems.length - 10} soal lainnya siap diimpor.
                  </p>
                ) : null}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-4">
            <Button
              type="button"
              variant="secondary"
              disabled={importing}
              onClick={() => router.push("/guru/ujian")}
            >
              Batal
            </Button>
            <Button
              type="submit"
              disabled={importing || previewItems.length === 0}
            >
              <Icon icon="solar:import-bold-duotone" width={18} height={18} />
              {importing
                ? "Mengimpor..."
                : `Impor ${previewItems.length} Soal ke Ujian`}
            </Button>
          </div>
        </form>
      )}
    </section>
  );
}

export function GuruUjianStatsPage() {
  const params = useParams<{ id?: string }>();
  const router = useRouter();
  const examId =
    typeof params?.id === "string" ? decodeURIComponent(params.id) : "";

  const [exam, setExam] = useState<ExamRow | null>(null);
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!examId) return;
    setLoading(true);
    setError("");
    try {
      const [examRes, statsRes] = await Promise.allSettled([
        api<ExamRow>(`/exams/${examId}`),
        api<ExamStats>(`/exams/${examId}/stats`),
      ]);
      if (examRes.status === "fulfilled") setExam(examRes.value);
      if (statsRes.status === "fulfilled") {
        setStats(statsRes.value);
      } else {
        throw statsRes.reason;
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat statistik ujian",
      );
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <section className="space-y-6">
      <PageHeader
        title={exam ? `Statistik: ${exam.title}` : "Statistik Ujian"}
        description={
          exam
            ? `${exam.class_name ? `Kelas ${exam.class_name} · ` : ""}Durasi ${exam.duration_minutes ?? 60} menit · KKM ${exam.passing_score ?? 75}`
            : "Ringkasan partisipasi dan capaian nilai ujian siswa."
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
            onClick: () => router.push("/guru/ujian"),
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-28 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : !stats ? null : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Total Peserta</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {stats.attempts_count ?? 0}
              </p>
              <p className="mt-1 text-xs text-muted">
                {stats.scored_count ?? 0} sudah bernilai
              </p>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Rata-rata Nilai</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#126AC8]">
                {Number(stats.avg_score ?? 0).toFixed(1)}
              </p>
              <p className="mt-1 text-xs text-muted">
                KKM {exam?.passing_score ?? 75}
              </p>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Siswa Lulus KKM</p>
              <p className="mt-2 font-display text-3xl font-bold text-emerald-700">
                {stats.passed_count ?? 0}
              </p>
              <p className="mt-1 text-xs text-muted">
                Tingkat kelulusan {Number(stats.pass_rate_percent ?? 0).toFixed(1)}%
              </p>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Rentang Nilai</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {Number(stats.min_score ?? 0).toFixed(0)} –{" "}
                {Number(stats.max_score ?? 0).toFixed(0)}
              </p>
              <p className="mt-1 text-xs text-muted">Terendah – Tertinggi</p>
            </div>
          </div>

          <div className="soft-panel space-y-3 rounded-2xl p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-semibold text-ink">
                Persentase Kelulusan Kelas
              </p>
              <Badge tone="success">
                {Number(stats.pass_rate_percent ?? 0).toFixed(1)}%
              </Badge>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-foam">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, Number(stats.pass_rate_percent ?? 0)))}%`,
                }}
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
