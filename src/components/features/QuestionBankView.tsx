"use client";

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
  pg?: number;
  essay?: number;
  author?: string;
  author_name?: string;
  updated?: string;
  updated_at?: string;
};

function difficultyTone(d?: string) {
  const s = (d || "").toLowerCase();
  if (s === "mudah" || s === "easy") return "success" as const;
  if (s === "sulit" || s === "hard") return "danger" as const;
  return "accent" as const;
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

  const [openCreate, setOpenCreate] = useState(false);
  const [bankTitle, setBankTitle] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [saving, setSaving] = useState(false);

  const [targetBank, setTargetBank] = useState<QuestionBankRow | null>(null);
  const [importMode, setImportMode] = useState<"single" | "bulk">("single");
  const [questionText, setQuestionText] = useState("");
  const [optionsRaw, setOptionsRaw] = useState("Pilihan A, Pilihan B, Pilihan C, Pilihan D");
  const [correctAnswer, setCorrectAnswer] = useState("Pilihan A");
  const [points, setPoints] = useState("5");
  const [bulkJson, setBulkJson] = useState(
    () => JSON.stringify([{ question_text: "Berapakah hasil 12 + 8?", options: ["18", "20", "22", "24"], correct_answer: "20", points: 10 }], null, 2),
  );
  const [importingItems, setImportingItems] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchChoices<QuestionBankRow>("/question-banks");
      setRows(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat bank soal",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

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
      setError(
        err instanceof Error ? err.message : "Gagal membuat bank soal",
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleAddQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!targetBank) return;
    setImportingItems(true);
    setError("");
    setNotice("");
    try {
      if (importMode === "bulk") {
        const parsed = JSON.parse(bulkJson);
        const list = Array.isArray(parsed) ? parsed : parsed.questions;
        if (!Array.isArray(list) || list.length === 0) {
          throw new Error("Format JSON harus berupa array butir soal");
        }
        await api(`/question-banks/${targetBank.id}/questions`, {
          method: "POST",
          body: JSON.stringify({ questions: list }),
        });
        setNotice(`${list.length} butir soal berhasil diimpor ke bank soal.`);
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
      setTargetBank(null);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal menambah butir soal",
      );
    } finally {
      setImportingItems(false);
    }
  }

  const totalQuestions = useMemo(
    () =>
      rows.reduce(
        (acc, r) => acc + Number(r.question_count ?? r.total ?? 0),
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
            <p className="text-xs text-muted">
              {r.subject_name || r.subject || "Umum"}
            </p>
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
            {Number(r.question_count ?? r.total ?? 0)} soal
          </span>
        ),
      },
    ];
    if (showAuthor) {
      base.push({
        key: "author",
        header: "Penyusun",
        render: (r) => (
          <span className="text-xs text-muted">
            {r.author_name || r.author || "-"}
          </span>
        ),
      });
    }
    base.push({
      key: "actions",
      header: "Aksi",
      render: (r) => (
        <Button
          variant="secondary"
          onClick={() => {
            setTargetBank(r);
            setImportMode("single");
            setQuestionText("");
          }}
        >
          <Icon icon="solar:document-add-bold-duotone" width={16} height={16} />
          Tambah / Impor Soal
        </Button>
      ),
    });
    return base;
  }, [showAuthor]);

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
              className="mt-1 w-full rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm"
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
        <form onSubmit={(e) => void handleAddQuestions(e)} className="space-y-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setImportMode("single")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                importMode === "single"
                  ? "bg-ink text-white"
                  : "bg-foam text-ink"
              }`}
            >
              Tambah 1 Butir Soal
            </button>
            <button
              type="button"
              onClick={() => setImportMode("bulk")}
              className={`rounded-xl px-3.5 py-2 text-xs font-semibold ${
                importMode === "bulk"
                  ? "bg-ink text-white"
                  : "bg-foam text-ink"
              }`}
            >
              Impor Massal (JSON)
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
            <label className="block text-sm font-medium text-ink">
              Array Butir Soal (JSON)
              <textarea
                required
                rows={8}
                value={bulkJson}
                onChange={(e) => setBulkJson(e.target.value)}
                className="mt-1 w-full rounded-xl border border-line p-3 font-mono text-xs"
              />
            </label>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              disabled={importingItems}
              onClick={() => setTargetBank(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={importingItems}>
              {importingItems ? "Menyimpan..." : "Simpan Soal"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
