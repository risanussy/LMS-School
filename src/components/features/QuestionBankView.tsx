"use client";

import { downloadQuestionTemplate, parseQuestionExcel, type ImportedQuestionItem } from "@/lib/excelQuestions";
import { confirmDelete } from "@/lib/swal";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api, fetchChoices } from "@/lib/api";

export type QuestionBankRow = {
  id: string;
  title?: string;
  subject?: string;
  subject_name?: string;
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
};

type BankQuestionItem = {
  id: string;
  question_text: string;
  options?: string[] | string;
  correct_answer?: string;
  points?: number;
};

function difficultyTone(d?: string) {
  const s = (d || "").toLowerCase();
  if (s === "mudah" || s === "easy") return "success" as const;
  if (s === "sulit" || s === "hard") return "danger" as const;
  return "accent" as const;
}

function parseOptions(raw?: string[] | string): string[] {
  if (Array.isArray(raw)) return raw;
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

type Props = {
  title: string;
  description: string;
  showAuthor?: boolean;
};

export function QuestionBankView({
  title,
  description,
  showAuthor = true,
}: Props) {
  const [rows, setRows] = useState<QuestionBankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // Create modal
  const [openCreate, setOpenCreate] = useState(false);
  const [bankTitle, setBankTitle] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [saving, setSaving] = useState(false);

  // Edit modal
  const [editBank, setEditBank] = useState<QuestionBankRow | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editDifficulty, setEditDifficulty] = useState("medium");
  const [updating, setUpdating] = useState(false);
  const [deletingId, setDeletingId] = useState("");

  // Manage questions modal
  const [targetBank, setTargetBank] = useState<QuestionBankRow | null>(null);
  const [bankQuestions, setBankQuestions] = useState<BankQuestionItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [importMode, setImportMode] = useState<"single" | "bulk">("single");
  const [questionText, setQuestionText] = useState("");
  const [optionsRaw, setOptionsRaw] = useState("Pilihan A, Pilihan B, Pilihan C, Pilihan D");
  const [correctAnswer, setCorrectAnswer] = useState("Pilihan A");
  const [points, setPoints] = useState("5");
  const [excelFile, setExcelFile] = useState<File | null>(null);
  const [excelPreview, setExcelPreview] = useState<ImportedQuestionItem[]>([]);
  const [excelError, setExcelError] = useState("");
  const [parsingExcel, setParsingExcel] = useState(false);
  const [excelInputKey, setExcelInputKey] = useState(0);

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
  const [importingItems, setImportingItems] = useState(false);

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

  const loadBankDetail = useCallback(async (bankId: string) => {
    setLoadingItems(true);
    try {
      const res = await api<{ questions?: BankQuestionItem[] }>(`/question-banks/${bankId}`);
      setBankQuestions(Array.isArray(res?.questions) ? res.questions : []);
    } catch {
      setBankQuestions([]);
    } finally {
      setLoadingItems(false);
    }
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!bankTitle.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api("/question-banks", {
        method: "POST",
        body: JSON.stringify({
          title: bankTitle.trim(),
          difficulty,
        }),
      });
      setOpenCreate(false);
      setBankTitle("");
      setNotice("Bank soal baru berhasil dibuat.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat bank soal");
    } finally {
      setSaving(false);
    }
  }

  function openEditModal(row: QuestionBankRow) {
    setEditBank(row);
    setEditTitle(row.title || row.topic || "");
    setEditDifficulty(row.difficulty || row.level || "medium");
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editBank || !editTitle.trim()) return;
    setUpdating(true);
    setError("");
    setNotice("");
    try {
      await api(`/question-banks/${editBank.id}`, {
        method: "PUT",
        body: JSON.stringify({
          title: editTitle.trim(),
          difficulty: editDifficulty,
        }),
      });
      setEditBank(null);
      setNotice("Bank soal berhasil diperbarui.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memperbarui bank soal");
    } finally {
      setUpdating(false);
    }
  }

  const handleDelete = useCallback(
    async (row: QuestionBankRow) => {
      const label = row.title || row.topic || "bank soal ini";
      if (!(await confirmDelete(`Hapus "${label}" beserta seluruh butir soal di dalamnya?`))) return;
      setDeletingId(row.id);
      setError("");
      setNotice("");
      try {
        await api(`/question-banks/${row.id}`, { method: "DELETE" });
        setNotice(`Bank soal "${label}" berhasil dihapus.`);
        await load();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Gagal menghapus bank soal");
      } finally {
        setDeletingId("");
      }
    },
    [load],
  );

  async function handleAddQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!targetBank) return;
    setImportingItems(true);
    setError("");
    setNotice("");
    try {
      if (importMode === "bulk") {
        if (excelPreview.length === 0) {
          throw new Error("Upload file Excel (.xlsx / .xls) yang valid terlebih dahulu.");
        }
        await api(`/question-banks/${targetBank.id}/questions`, {
          method: "POST",
          body: JSON.stringify({ questions: excelPreview }),
        });
        const importedCount = excelPreview.length;
        setExcelFile(null);
        setExcelPreview([]);
        setExcelError("");
        setExcelInputKey((k) => k + 1);
        setNotice(`${importedCount} butir soal berhasil diimpor dari Excel.`);
      } else {
        const opts = optionsRaw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        await api(`/question-banks/${targetBank.id}/questions`, {
          method: "POST",
          body: JSON.stringify({
            question_text: questionText.trim(),
            options: opts,
            correct_answer: correctAnswer.trim(),
            points: Number(points) || 5,
          }),
        });
        setQuestionText("");
        setNotice("Butir soal berhasil ditambahkan ke bank soal.");
      }
      await loadBankDetail(targetBank.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah butir soal");
    } finally {
      setImportingItems(false);
    }
  }

  const totalQuestions = useMemo(
    () =>
      rows.reduce(
        (acc, r) => acc + Number(r.questions_count ?? r.question_count ?? r.total ?? 0),
        0,
      ),
    [rows],
  );

  const columns: Column<QuestionBankRow>[] = useMemo(() => {
    const base: Column<QuestionBankRow>[] = [
      {
        key: "title",
        header: "Judul Bank Soal",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.title || r.topic || "-"}</p>
            <p className="text-xs text-muted">{r.subject_name || r.subject || "Umum"}</p>
          </div>
        ),
      },
      {
        key: "difficulty",
        header: "Tingkat Kesulitan",
        render: (r) => {
          const d = r.difficulty || r.level || "medium";
          return <Badge tone={difficultyTone(d)}>{d}</Badge>;
        },
      },
      {
        key: "count",
        header: "Jumlah Soal",
        render: (r) => (
          <span className="font-semibold text-ink">
            {Number(r.questions_count ?? r.question_count ?? r.total ?? 0)} soal
          </span>
        ),
      },
    ];
    if (showAuthor) {
      base.push({
        key: "author",
        header: "Penyusun",
        render: (r) => (
          <span className="text-xs text-muted">{r.author_name || r.author || "-"}</span>
        ),
      });
    }
    base.push({
      key: "actions",
      header: "Aksi",
      render: (r) => (
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              setTargetBank(r);
              setImportMode("single");
              setQuestionText("");
              void loadBankDetail(r.id);
            }}
          >
            <Icon icon="solar:document-add-bold-duotone" width={16} height={16} />
            Kelola Soal
          </Button>
          <Button variant="ghost" onClick={() => openEditModal(r)}>
            <Icon icon="solar:pen-bold-duotone" width={16} height={16} />
            Edit
          </Button>
          <Button
            variant="danger"
            disabled={deletingId === r.id}
            onClick={() => void handleDelete(r)}
          >
            <Icon icon="solar:trash-bin-trash-bold-duotone" width={16} height={16} />
            {deletingId === r.id ? "Menghapus..." : "Hapus"}
          </Button>
        </div>
      ),
    });
    return base;
  }, [showAuthor, deletingId, handleDelete, loadBankDetail]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Buat Bank Soal",
            icon: "solar:add-circle-bold-duotone",
            onClick: () => setOpenCreate(true),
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

      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Total Paket Bank Soal"
          value={String(rows.length)}
          icon="solar:folder-with-files-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Total Butir Soal Tersimpan"
          value={String(totalQuestions)}
          icon="solar:layers-minimalistic-bold-duotone"
          tone="accent"
        />
      </div>

      <DataTable<QuestionBankRow>
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada bank soal"
        emptyDescription="Klik Buat Bank Soal untuk menyiapkan koleksi soal ujian atau latihan."
      />

      {/* Modal Buat Bank Soal */}
      <Modal
        open={openCreate}
        onClose={() => !saving && setOpenCreate(false)}
        title="Buat Bank Soal Baru"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4">
          <label className="block text-sm font-medium text-ink">
            Judul Bank Soal
            <input
              required
              value={bankTitle}
              onChange={(e) => setBankTitle(e.target.value)}
              placeholder="Bank Soal Matematika Kelas XI"
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Tingkat Kesulitan
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
            >
              <option value="easy">Mudah</option>
              <option value="medium">Sedang</option>
              <option value="hard">Sulit</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={saving}
              onClick={() => setOpenCreate(false)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan Bank Soal"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Edit Bank Soal */}
      <Modal
        open={Boolean(editBank)}
        onClose={() => !updating && setEditBank(null)}
        title="Edit Bank Soal"
      >
        <form onSubmit={(e) => void handleEdit(e)} className="grid gap-4">
          <label className="block text-sm font-medium text-ink">
            Judul Bank Soal
            <input
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Tingkat Kesulitan
            <select
              value={editDifficulty}
              onChange={(e) => setEditDifficulty(e.target.value)}
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-[#126AC8]"
            >
              <option value="easy">Mudah</option>
              <option value="medium">Sedang</option>
              <option value="hard">Sulit</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={updating}
              onClick={() => setEditBank(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={updating}>
              {updating ? "Menyimpan..." : "Simpan Perubahan"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal Kelola & Lihat Daftar Soal */}
      <Modal
        open={Boolean(targetBank)}
        onClose={() => !importingItems && setTargetBank(null)}
        title={
          targetBank
            ? `Kelola Soal — ${targetBank.title || targetBank.topic || "Bank Soal"}`
            : "Tambah Soal"
        }
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-5">
          <form onSubmit={(e) => void handleAddQuestions(e)} className="space-y-4">
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setImportMode("single")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  importMode === "single" ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                }`}
              >
                Tambah 1 Butir Soal
              </button>
              <button
                type="button"
                onClick={() => setImportMode("bulk")}
                className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                  importMode === "bulk" ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                }`}
              >
                Impor Excel (.xlsx)
              </button>
            </div>

            {importMode === "single" ? (
              <div className="grid gap-3">
                <label className="block text-sm font-medium text-ink">
                  Pertanyaan / Teks Soal
                  <textarea
                    required
                    rows={3}
                    value={questionText}
                    onChange={(e) => setQuestionText(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line p-3 text-sm"
                  />
                </label>
                <label className="block text-sm font-medium text-ink">
                  Pilihan Jawaban (pisahkan dengan koma)
                  <input
                    value={optionsRaw}
                    onChange={(e) => setOptionsRaw(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
                  />
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="block text-sm font-medium text-ink">
                    Kunci Jawaban
                    <input
                      required
                      value={correctAnswer}
                      onChange={(e) => setCorrectAnswer(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
                    />
                  </label>
                  <label className="block text-sm font-medium text-ink">
                    Bobot Poin
                    <input
                      type="number"
                      min={1}
                      value={points}
                      onChange={(e) => setPoints(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-line px-3.5 py-2.5 text-sm"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <div className="space-y-3 rounded-2xl border border-line bg-foam/40 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-ink">Upload File Excel (.xlsx / .xls)</p>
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
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3 text-xs">
                    <p className="font-semibold text-emerald-800">
                      Siap diimpor: {excelPreview.length} soal
                      {excelFile ? ` (${excelFile.name})` : ""}
                    </p>
                    <ul className="mt-2 max-h-40 space-y-1 overflow-y-auto text-ink">
                      {excelPreview.slice(0, 10).map((q, idx) => (
                        <li key={idx} className="rounded-lg bg-white/90 px-2.5 py-1.5">
                          <span className="font-semibold">{idx + 1}.</span> {q.question_text}{" "}
                          <span className="text-muted">
                            (Kunci: {q.correct_answer} · {q.points} poin)
                          </span>
                        </li>
                      ))}
                      {excelPreview.length > 10 ? (
                        <li className="px-2 text-muted">
                          ...dan {excelPreview.length - 10} soal lainnya.
                        </li>
                      ) : null}
                    </ul>
                  </div>
                ) : null}
              </div>
            )}

            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="secondary"
                disabled={importingItems}
                onClick={() => setTargetBank(null)}
              >
                Tutup
              </Button>
              <Button type="submit" disabled={importingItems}>
                {importingItems ? "Menyimpan..." : "Simpan Soal"}
              </Button>
            </div>
          </form>

          <div className="border-t border-line pt-4">
            <p className="mb-2 text-sm font-semibold text-ink">
              Daftar Soal Tersimpan ({bankQuestions.length})
            </p>
            {loadingItems ? (
              <p className="text-xs text-muted">Memuat daftar soal...</p>
            ) : bankQuestions.length === 0 ? (
              <p className="rounded-xl bg-foam p-3 text-xs text-muted">
                Belum ada butir soal di paket ini.
              </p>
            ) : (
              <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                {bankQuestions.map((q, idx) => {
                  const opts = parseOptions(q.options);
                  return (
                    <div key={q.id} className="rounded-xl border border-line bg-foam/50 p-3 text-xs">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-semibold text-ink">
                          {idx + 1}. {q.question_text}
                        </p>
                        <Badge tone="sea">{q.points ?? 5} poin</Badge>
                      </div>
                      {opts.length > 0 ? (
                        <p className="mt-1 text-muted">Opsi: {opts.join(" | ")}</p>
                      ) : null}
                      {q.correct_answer ? (
                        <p className="mt-1 font-medium text-success">
                          Kunci: {q.correct_answer}
                        </p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </Modal>
    </div>
  );
}
