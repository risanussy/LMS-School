"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api, fetchChoices } from "@/lib/api";
import {
  downloadQuestionTemplate,
  parseQuestionExcel,
  type ImportedQuestionItem,
} from "@/lib/excelQuestions";
import { confirmDelete } from "@/lib/swal";

export type QuestionBankRow = {
  id: string;
  title?: string;
  subject?: string;
  subject_name?: string;
  class_id?: string | null;
  class_name?: string | null;
  topic?: string;
  level?: string;
  difficulty?: string;
  total?: number;
  question_count?: number;
  questions_count?: number;
  author?: string;
  author_name?: string;
  updated?: string;
  updated_at?: string;
  created_at?: string;
};

type BankQuestionItem = {
  id: string;
  question_text: string;
  options?: unknown;
  correct_answer?: string;
  points?: number;
  difficulty?: string;
};

type BankDetailResponse = {
  question_bank?: QuestionBankRow;
  questions?: BankQuestionItem[];
  data?: {
    question_bank?: QuestionBankRow;
    questions?: BankQuestionItem[];
  };
};

type CreateBankResponse = {
  id?: string;
  question_bank?: { id?: string };
  data?: { id?: string; question_bank?: { id?: string } };
};

type ClassChoice = {
  id: string;
  name?: string;
  title?: string;
  grade_level?: string;
  level?: string;
};

const OPTION_LABELS = ["A", "B", "C", "D", "E", "F"];
const LIST_PAGE_SIZE = 10;
const DETAIL_PAGE_SIZE = 10;

function normalizeDifficultyKey(raw?: string): "easy" | "medium" | "hard" {
  const s = (raw || "").toLowerCase();
  if (s === "mudah" || s === "easy") return "easy";
  if (s === "sulit" || s === "hard") return "hard";
  return "medium";
}

function difficultyLabel(raw?: string): string {
  const k = normalizeDifficultyKey(raw);
  if (k === "easy") return "Mudah";
  if (k === "hard") return "Sulit";
  return "Sedang";
}

function difficultyTone(raw?: string): "success" | "accent" | "danger" {
  const k = normalizeDifficultyKey(raw);
  if (k === "easy") return "success";
  if (k === "hard") return "danger";
  return "accent";
}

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
      return raw
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    }
  }
  return [];
}

function formatDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function getQuestionCount(row: QuestionBankRow): number {
  return Number(row.questions_count ?? row.question_count ?? row.total ?? 0);
}

/* ==================== 1. HALAMAN LIST BANK SOAL ==================== */
export function QuestionBankListPage({
  title,
  description,
  basePath,
  showAuthor = true,
}: {
  title: string;
  description: string;
  basePath: string;
  showAuthor?: boolean;
}) {
  const [rows, setRows] = useState<QuestionBankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingId, setDeletingId] = useState("");

  const [search, setSearch] = useState("");
  const [difficultyFilter, setDifficultyFilter] = useState("all");
  const [page, setPage] = useState(1);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchChoices<QuestionBankRow>("/question-banks");
      setRows(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat bank soal");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rows.filter((r) => {
      if (difficultyFilter !== "all") {
        if (normalizeDifficultyKey(r.difficulty ?? r.level) !== difficultyFilter) {
          return false;
        }
      }
      if (!q) return true;
      const haystack = [
        r.title,
        r.topic,
        r.subject_name,
        r.subject,
        r.class_name,
        r.author_name,
        r.author,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rows, search, difficultyFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / LIST_PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * LIST_PAGE_SIZE;
    return filtered.slice(start, start + LIST_PAGE_SIZE);
  }, [filtered, safePage]);

  useEffect(() => {
    setPage(1);
  }, [search, difficultyFilter]);

  const totalQuestions = useMemo(
    () => rows.reduce((sum, r) => sum + getQuestionCount(r), 0),
    [rows],
  );
  const hardCount = useMemo(
    () => rows.filter((r) => normalizeDifficultyKey(r.difficulty ?? r.level) === "hard").length,
    [rows],
  );
  const avgPerBank = rows.length > 0 ? (totalQuestions / rows.length).toFixed(1) : "0";

  async function handleDelete(row: QuestionBankRow) {
    const label = row.title || row.topic || "bank soal ini";
    const ok = await confirmDelete(
      `Hapus "${label}"?`,
      "Seluruh butir soal di dalam paket ini ikut terhapus.",
    );
    if (!ok) return;
    setDeletingId(row.id);
    setError("");
    setNotice("");
    try {
      await api(`/question-banks/${row.id}`, { method: "DELETE" });
      setNotice(`Paket bank soal "${label}" berhasil dihapus.`);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus bank soal");
    } finally {
      setDeletingId("");
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            {title}
          </h1>
          <p className="mt-0.5 text-sm text-muted">{description}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void load()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-[#126AC8] transition hover:bg-[#EAF3FD] disabled:opacity-60"
          >
            <Icon icon="solar:refresh-bold" width={15} height={15} />
            Muat Ulang
          </button>
          <Link
            href={`${basePath}/tambah`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0f5bb0]"
          >
            <Icon icon="solar:add-circle-bold" width={16} height={16} />
            Buat Bank Soal
          </Link>
        </div>
      </div>

      {/* Compact Stat Cards 1 Baris */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Total Paket</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
            {rows.length}
          </p>
        </div>
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Total Butir Soal</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#126AC8] tabular-nums">
            {totalQuestions}
          </p>
        </div>
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Rata-rata / Paket</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
            {avgPerBank}
          </p>
        </div>
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Tingkat Sulit</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
            {hardCount}
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {notice}
        </div>
      ) : null}

      {/* Search & Filter Toolbar */}
      <div className="soft-panel space-y-4 rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5">
            {[
              { value: "all", label: "Semua" },
              { value: "easy", label: "Mudah" },
              { value: "medium", label: "Sedang" },
              { value: "hard", label: "Sulit" },
            ].map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setDifficultyFilter(opt.value)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  difficultyFilter === opt.value
                    ? "bg-[#126AC8] text-white"
                    : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari judul atau kelas..."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
          />
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-line text-[11px] font-semibold uppercase tracking-wide text-muted">
                <th className="px-3 py-2.5">Judul Paket</th>
                <th className="px-3 py-2.5">Kelas</th>
                <th className="px-3 py-2.5">Tingkat</th>
                <th className="px-3 py-2.5">Jumlah Soal</th>
                {showAuthor ? <th className="px-3 py-2.5">Penulis</th> : null}
                <th className="px-3 py-2.5">Diperbarui</th>
                <th className="px-3 py-2.5 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {loading ? (
                <tr>
                  <td
                    colSpan={showAuthor ? 7 : 6}
                    className="px-3 py-8 text-center text-xs text-muted"
                  >
                    Memuat daftar bank soal...
                  </td>
                </tr>
              ) : pageRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={showAuthor ? 7 : 6}
                    className="px-3 py-8 text-center text-xs text-muted"
                  >
                    Tidak ada paket bank soal yang sesuai.
                  </td>
                </tr>
              ) : (
                pageRows.map((row) => {
                  const qCount = getQuestionCount(row);
                  return (
                    <tr key={row.id} className="transition hover:bg-foam/40">
                      <td className="max-w-[320px] px-3 py-3">
                        <Link
                          href={`${basePath}/${row.id}`}
                          className="block truncate font-semibold text-ink hover:text-[#126AC8]"
                        >
                          {row.title || row.topic || "Paket Bank Soal"}
                        </Link>
                        {row.subject_name || row.subject ? (
                          <p className="truncate text-xs text-muted">
                            {row.subject_name || row.subject}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-3 py-3 whitespace-nowrap">
                        {row.class_name ? (
                          <span className="inline-flex rounded-lg bg-[#EAF3FD] px-2.5 py-1 text-xs font-semibold text-[#126AC8]">
                            {row.class_name}
                          </span>
                        ) : (
                          <span className="text-xs text-muted">—</span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Badge tone={difficultyTone(row.difficulty ?? row.level)}>
                          {difficultyLabel(row.difficulty ?? row.level)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3 text-xs font-semibold text-ink tabular-nums">
                        {qCount} soal
                      </td>
                      {showAuthor ? (
                        <td className="px-3 py-3 text-xs text-muted">
                          {row.author_name || row.author || "—"}
                        </td>
                      ) : null}
                      <td className="px-3 py-3 text-xs text-muted whitespace-nowrap">
                        {formatDate(row.updated_at ?? row.updated ?? row.created_at)}
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <Link
                            href={`${basePath}/${row.id}`}
                            className="inline-flex items-center gap-1 rounded-lg bg-[#EAF3FD] px-2.5 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
                          >
                            Detail
                          </Link>
                          <Link
                            href={`${basePath}/${row.id}/edit`}
                            className="inline-flex items-center gap-1 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8]"
                          >
                            Edit
                          </Link>
                          <button
                            type="button"
                            disabled={deletingId === row.id}
                            onClick={() => void handleDelete(row)}
                            className="rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                          >
                            {deletingId === row.id ? "..." : "Hapus"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
          <span>
            Menampilkan {filtered.length === 0 ? 0 : (safePage - 1) * LIST_PAGE_SIZE + 1}–
            {Math.min(safePage * LIST_PAGE_SIZE, filtered.length)} dari {filtered.length} paket
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink transition hover:bg-foam disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <span className="px-2 font-semibold text-ink">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink transition hover:bg-foam disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================== 2. HALAMAN CREATE / EDIT BANK SOAL ==================== */
export function QuestionBankFormPage({
  mode,
  basePath,
}: {
  mode: "create" | "edit";
  basePath: string;
}) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const bankId = typeof params?.id === "string" ? params.id : "";

  const [title, setTitle] = useState("");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [classId, setClassId] = useState("");
  const [classes, setClasses] = useState<ClassChoice[]>([]);
  const [loadingInit, setLoadingInit] = useState(mode === "edit");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchChoices<ClassChoice>("/classes")
      .then((list) => {
        if (active) setClasses(list);
      })
      .catch(() => {
        if (active) setClasses([]);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (mode !== "edit" || !bankId) return;
    let active = true;
    setLoadingInit(true);
    api<BankDetailResponse>(`/question-banks/${bankId}`)
      .then((res) => {
        if (!active) return;
        const bank = res?.question_bank ?? res?.data?.question_bank;
        if (bank) {
          setTitle(bank.title || bank.topic || "");
          setDifficulty(normalizeDifficultyKey(bank.difficulty ?? bank.level));
          setClassId(bank.class_id || "");
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Gagal memuat data bank soal");
        }
      })
      .finally(() => {
        if (active) setLoadingInit(false);
      });
    return () => {
      active = false;
    };
  }, [mode, bankId]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanTitle = title.trim();
    if (!cleanTitle) {
      setError("Judul paket bank soal wajib diisi.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      if (mode === "edit") {
        await api(`/question-banks/${bankId}`, {
          method: "PUT",
          body: JSON.stringify({ title: cleanTitle, difficulty, class_id: classId }),
        });
        router.push(`${basePath}/${bankId}`);
      } else {
        const res = await api<CreateBankResponse>("/question-banks", {
          method: "POST",
          body: JSON.stringify({ title: cleanTitle, difficulty, ...(classId ? { class_id: classId } : {}) }),
        });
        const newId =
          res?.id ?? res?.question_bank?.id ?? res?.data?.id ?? res?.data?.question_bank?.id;
        router.push(newId ? `${basePath}/${newId}` : basePath);
      }
      router.refresh();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : mode === "edit"
            ? "Gagal memperbarui bank soal"
            : "Gagal membuat bank soal",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <Link
          href={mode === "edit" && bankId ? `${basePath}/${bankId}` : basePath}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
        >
          <Icon icon="solar:arrow-left-bold" width={14} height={14} />
          {mode === "edit" ? "Kembali ke Detail Paket" : "Kembali ke Daftar Bank Soal"}
        </Link>
        <h1 className="mt-2 font-display text-2xl font-bold tracking-tight text-ink">
          {mode === "edit" ? "Edit Paket Bank Soal" : "Buat Paket Bank Soal Baru"}
        </h1>
        <p className="mt-0.5 text-sm text-muted">
          {mode === "edit"
            ? "Perbarui nama paket dan tingkat kesulitan soal."
            : "Setelah paket dibuat, Anda bisa menambahkan soal manual atau impor massal dari file Excel."}
        </p>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}

      <div className="soft-panel rounded-2xl p-6">
        {loadingInit ? (
          <p className="py-6 text-center text-sm text-muted">Memuat data paket...</p>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Judul Paket Bank Soal
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Contoh: Bank Soal UAS Matematika Kelas X"
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Tingkat Kesulitan
              </label>
              <select
                value={difficulty}
                onChange={(e) =>
                  setDifficulty(e.target.value as "easy" | "medium" | "hard")
                }
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              >
                <option value="easy">Mudah</option>
                <option value="medium">Sedang</option>
                <option value="hard">Sulit</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-ink">
                Kelas
              </label>
              <select
                value={classId}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
              >
                <option value="">Semua / Belum ditentukan</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.name || cls.title || cls.grade_level || cls.level || cls.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <Link
                href={mode === "edit" && bankId ? `${basePath}/${bankId}` : basePath}
                className="rounded-xl border border-line bg-white px-4 py-2 text-xs font-semibold text-muted transition hover:text-ink"
              >
                Batal
              </Link>
              <Button type="submit" disabled={saving}>
                {saving
                  ? "Menyimpan..."
                  : mode === "edit"
                    ? "Simpan Perubahan"
                    : "Simpan & Lanjut Kelola Soal"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

/* ==================== 3. HALAMAN DETAIL & IMPOR EXCEL BANK SOAL ==================== */
export function QuestionBankDetailPage({ basePath }: { basePath: string }) {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const bankId = typeof params?.id === "string" ? params.id : "";

  const [bank, setBank] = useState<QuestionBankRow | null>(null);
  const [questions, setQuestions] = useState<BankQuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deletingBank, setDeletingBank] = useState(false);

  // Pencarian & pagination daftar soal
  const [searchQ, setSearchQ] = useState("");
  const [pageQ, setPageQ] = useState(1);

  // Mode tambah soal
  const [addMode, setAddMode] = useState<"excel" | "manual">("excel");
  const [saving, setSaving] = useState(false);

  // Manual form (MCQ / Isian Singkat)
  const [qType, setQType] = useState<"mcq" | "short">("mcq");
  const [questionText, setQuestionText] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correctIndex, setCorrectIndex] = useState(0);
  const [shortAnswer, setShortAnswer] = useState("");
  const [points, setPoints] = useState("10");

  // Excel import form
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<ImportedQuestionItem[]>([]);
  const [excelError, setExcelError] = useState("");
  const [parsingExcel, setParsingExcel] = useState(false);
  const [excelInputKey, setExcelInputKey] = useState(0);

  const loadDetail = useCallback(async () => {
    if (!bankId) return;
    setLoading(true);
    setError("");
    try {
      const res = await api<BankDetailResponse>(`/question-banks/${bankId}`);
      const detail = res?.question_bank ?? res?.data?.question_bank ?? null;
      const list = Array.isArray(res?.questions)
        ? res.questions
        : Array.isArray(res?.data?.questions)
          ? res.data.questions
          : [];
      setBank(detail);
      setQuestions(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat detail bank soal");
    } finally {
      setLoading(false);
    }
  }, [bankId]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const filteredQuestions = useMemo(() => {
    const q = searchQ.trim().toLowerCase();
    if (!q) return questions;
    return questions.filter((item) => {
      const opts = normalizeOptions(item.options).join(" ");
      return `${item.question_text} ${opts} ${item.correct_answer || ""}`
        .toLowerCase()
        .includes(q);
    });
  }, [questions, searchQ]);

  const totalPages = Math.max(1, Math.ceil(filteredQuestions.length / DETAIL_PAGE_SIZE));
  const safePage = Math.min(pageQ, totalPages);
  const visibleQuestions = useMemo(() => {
    const start = (safePage - 1) * DETAIL_PAGE_SIZE;
    return filteredQuestions.slice(start, start + DETAIL_PAGE_SIZE);
  }, [filteredQuestions, safePage]);

  useEffect(() => {
    setPageQ(1);
  }, [searchQ]);

  const totalPoints = useMemo(
    () => questions.reduce((sum, q) => sum + (Number(q.points) || 0), 0),
    [questions],
  );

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
      setExcelError(err instanceof Error ? err.message : "Gagal membaca file Excel");
    } finally {
      setParsingExcel(false);
    }
  }

  async function handleImportExcel() {
    if (!bankId || excelPreview.length === 0) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api(`/question-banks/${bankId}/questions`, {
        method: "POST",
        body: JSON.stringify({ questions: excelPreview }),
      });
      const count = excelPreview.length;
      setExcelFile(null);
      setExcelPreview([]);
      setExcelError("");
      setExcelInputKey((k) => k + 1);
      setNotice(`${count} butir soal berhasil diimpor dari Excel.`);
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengimpor soal dari Excel");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddManual(e: React.FormEvent) {
    e.preventDefault();
    if (!bankId) return;
    setError("");
    setNotice("");

    const text = questionText.trim();
    if (!text) {
      setError("Pertanyaan wajib diisi.");
      return;
    }
    const pts = Number(points);
    if (!Number.isFinite(pts) || pts <= 0) {
      setError("Bobot poin harus lebih dari 0.");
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
      await api(`/question-banks/${bankId}/questions`, {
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
      setNotice("Butir soal berhasil ditambahkan.");
      await loadDetail();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambahkan butir soal");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteBank() {
    if (!bankId) return;
    const label = bank?.title || "bank soal ini";
    const ok = await confirmDelete(
      `Hapus "${label}"?`,
      "Seluruh butir soal di dalam paket ini ikut terhapus.",
    );
    if (!ok) return;
    setDeletingBank(true);
    setError("");
    try {
      await api(`/question-banks/${bankId}`, { method: "DELETE" });
      router.push(basePath);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus bank soal");
      setDeletingBank(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link
            href={basePath}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#126AC8] hover:underline"
          >
            <Icon icon="solar:arrow-left-bold" width={14} height={14} />
            Kembali ke Daftar Bank Soal
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-2.5">
            <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
              {bank?.title || (loading ? "Memuat..." : "Detail Bank Soal")}
            </h1>
            {bank ? (
              <Badge tone={difficultyTone(bank.difficulty ?? bank.level)}>
                {difficultyLabel(bank.difficulty ?? bank.level)}
              </Badge>
            ) : null}
            {bank?.class_name ? (
              <span className="inline-flex rounded-lg bg-[#EAF3FD] px-2.5 py-1 text-xs font-semibold text-[#126AC8]">
                {bank.class_name}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 text-sm text-muted">
            Kelola butir soal di dalam paket melalui input manual atau impor file Excel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={`${basePath}/${bankId}/edit`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-ink transition hover:border-[#126AC8] hover:text-[#126AC8]"
          >
            <Icon icon="solar:pen-bold-duotone" width={15} height={15} />
            Edit Paket
          </Link>
          <button
            type="button"
            disabled={deletingBank}
            onClick={() => void handleDeleteBank()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
          >
            <Icon icon="solar:trash-bin-minimalistic-bold-duotone" width={15} height={15} />
            {deletingBank ? "Menghapus..." : "Hapus Paket"}
          </button>
        </div>
      </div>

      {/* Info Summary */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Jumlah Soal</p>
          <p className="mt-1 font-display text-2xl font-bold text-[#126AC8] tabular-nums">
            {questions.length}
          </p>
        </div>
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Total Poin</p>
          <p className="mt-1 font-display text-2xl font-bold text-ink tabular-nums">
            {totalPoints}
          </p>
        </div>
        <div className="soft-panel rounded-2xl px-4 py-3.5">
          <p className="text-xs font-medium text-muted">Tingkat Kesulitan</p>
          <p className="mt-1 font-display text-lg font-bold text-ink">
            {bank ? difficultyLabel(bank.difficulty ?? bank.level) : "—"}
          </p>
        </div>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
          {error}
        </div>
      ) : null}
      {notice ? (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-700">
          {notice}
        </div>
      ) : null}

      {/* Form Tambah / Impor Excel */}
      <section className="soft-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-base font-bold text-ink">
            Tambahkan Butir Soal
          </h2>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAddMode("excel")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                addMode === "excel"
                  ? "bg-[#126AC8] text-white"
                  : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              Impor Excel (.xlsx)
            </button>
            <button
              type="button"
              onClick={() => setAddMode("manual")}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
                addMode === "manual"
                  ? "bg-[#126AC8] text-white"
                  : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              + Input Manual
            </button>
          </div>
        </div>

        {addMode === "excel" ? (
          <div className="space-y-3 rounded-2xl border border-line bg-foam/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold text-ink">
                  Upload File Excel (.xlsx / .xls)
                </p>
                <p className="text-xs text-muted">
                  Kolom wajib: Pertanyaan, Kunci Jawaban. Pilihan ganda: Opsi A–E, Poin.
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadQuestionTemplate("template-bank-soal.xlsx")}
                className="rounded-xl bg-[#EAF3FD] px-3 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
              >
                Download Template Excel
              </button>
            </div>

            <input
              key={excelInputKey}
              type="file"
              accept=".xlsx,.xls"
              onChange={(e) => void handleExcelChange(e)}
              className="block w-full cursor-pointer rounded-xl border border-dashed border-[#126AC8]/40 bg-white px-3 py-2.5 text-xs text-ink file:mr-3 file:rounded-lg file:border-0 file:bg-[#126AC8] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#0f5bb0]"
            />

            {parsingExcel ? (
              <p className="text-xs text-muted">Membaca file Excel...</p>
            ) : null}
            {excelError ? (
              <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {excelError}
              </p>
            ) : null}
            {excelPreview.length > 0 ? (
              <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                <p className="font-semibold text-emerald-800">
                  Pratinjau siap diimpor: {excelPreview.length} soal
                  {excelFile ? ` (${excelFile.name})` : ""}
                </p>
                <ul className="max-h-48 space-y-1.5 overflow-y-auto text-ink">
                  {excelPreview.slice(0, 15).map((q, idx) => (
                    <li key={idx} className="rounded-lg bg-white/90 px-2.5 py-1.5">
                      <span className="font-semibold">{idx + 1}.</span> {q.question_text}{" "}
                      <span className="text-muted">
                        (Kunci: {q.correct_answer} · {q.points} poin)
                      </span>
                    </li>
                  ))}
                  {excelPreview.length > 15 ? (
                    <li className="px-2 text-muted">
                      ...dan {excelPreview.length - 15} soal lainnya.
                    </li>
                  ) : null}
                </ul>
                <div className="flex justify-end">
                  <Button
                    type="button"
                    disabled={saving}
                    onClick={() => void handleImportExcel()}
                  >
                    {saving ? "Mengimpor..." : `Impor ${excelPreview.length} Soal`}
                  </Button>
                </div>
              </div>
            ) : null}
          </div>
        ) : (
          <form onSubmit={(e) => void handleAddManual(e)} className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setQType("mcq")}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    qType === "mcq"
                      ? "bg-ink text-white"
                      : "border border-line bg-white text-muted hover:text-ink"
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
                      : "border border-line bg-white text-muted hover:text-ink"
                  }`}
                >
                  Isian Singkat
                </button>
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-ink">
                Poin
                <input
                  type="number"
                  min={1}
                  step="any"
                  value={points}
                  onChange={(e) => setPoints(e.target.value)}
                  className="w-20 rounded-xl border border-line px-2.5 py-1.5 text-xs outline-none focus:border-[#126AC8]"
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
                placeholder="Tulis pertanyaan di sini..."
                className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-[#126AC8]"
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
                      name="qb-correct-option"
                      checked={correctIndex === idx}
                      onChange={() => setCorrectIndex(idx)}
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
                      placeholder={`Opsi ${OPTION_LABELS[idx] ?? idx + 1}`}
                      className={`min-w-0 flex-1 rounded-xl border px-3 py-2 text-sm outline-none focus:border-[#126AC8] ${
                        correctIndex === idx
                          ? "border-emerald-400 bg-emerald-50/40"
                          : "border-line bg-white"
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
                        className="rounded-lg p-1.5 text-muted hover:bg-red-50 hover:text-red-600"
                      >
                        <Icon icon="solar:close-circle-bold" width={18} height={18} />
                      </button>
                    ) : null}
                  </div>
                ))}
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
                  className="w-full rounded-xl border border-line bg-white px-3 py-2 text-sm outline-none focus:border-[#126AC8]"
                />
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Butir Soal"}
              </Button>
            </div>
          </form>
        )}
      </section>

      {/* Daftar Butir Soal */}
      <section className="soft-panel space-y-4 rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-bold text-ink">
            Daftar Butir Soal ({filteredQuestions.length})
          </h2>
          <input
            type="search"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            placeholder="Cari pertanyaan atau jawaban..."
            className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-[#126AC8] sm:w-64"
          />
        </div>

        {loading ? (
          <p className="py-6 text-center text-xs text-muted">Memuat daftar soal...</p>
        ) : visibleQuestions.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-muted">
            {questions.length === 0
              ? "Paket ini belum memiliki butir soal. Upload Excel atau input manual di atas."
              : "Tidak ada soal yang cocok dengan kata kunci pencarian."}
          </p>
        ) : (
          <div className="space-y-3">
            {visibleQuestions.map((q, i) => {
              const displayIdx = (safePage - 1) * DETAIL_PAGE_SIZE + i + 1;
              const opts = normalizeOptions(q.options);
              const ansNorm = (q.correct_answer ?? "").trim().toLowerCase();
              return (
                <article
                  key={q.id}
                  className="rounded-2xl border border-line bg-white p-4"
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-md bg-[#EAF3FD] px-2 py-0.5 text-xs font-semibold text-[#126AC8]">
                      Soal {displayIdx}
                    </span>
                    <span className="text-xs font-medium text-muted">
                      {Number(q.points) || 1} poin
                    </span>
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm font-medium text-ink">
                    {q.question_text}
                  </p>
                  {opts.length > 0 ? (
                    <ul className="mt-3 grid gap-1.5 sm:grid-cols-2">
                      {opts.map((opt, optIdx) => {
                        const isCorrect =
                          ansNorm !== "" && opt.trim().toLowerCase() === ansNorm;
                        return (
                          <li
                            key={`${q.id}-${optIdx}`}
                            className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs ${
                              isCorrect
                                ? "border-emerald-300 bg-emerald-50 font-semibold text-emerald-800"
                                : "border-line bg-foam/40 text-ink"
                            }`}
                          >
                            <span className="shrink-0 font-bold">
                              {OPTION_LABELS[optIdx] ?? optIdx + 1}.
                            </span>
                            <span className="min-w-0 flex-1 break-words">{opt}</span>
                            {isCorrect ? (
                              <span className="shrink-0 text-[11px] text-emerald-700">
                                ✓ Kunci
                              </span>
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
                </article>
              );
            })}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
          <span>
            Halaman {safePage} dari {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPageQ((p) => Math.max(1, p - 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink hover:bg-foam disabled:opacity-40"
            >
              Sebelumnya
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPageQ((p) => Math.min(totalPages, p + 1))}
              className="rounded-lg border border-line bg-white px-3 py-1 font-semibold text-ink hover:bg-foam disabled:opacity-40"
            >
              Berikutnya
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
