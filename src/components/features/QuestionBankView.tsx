"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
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

export function QuestionBankView({ title, description, showAuthor = true }: Props) {
  const [rows, setRows] = useState<QuestionBankRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [openCreate, setOpenCreate] = useState(false);
  const [bankTitle, setBankTitle] = useState("");
  const [difficulty, setDifficulty] = useState("medium");
  const [saving, setSaving] = useState(false);

  async function load() {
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
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!bankTitle.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api("/question-banks", {
        method: "POST",
        body: JSON.stringify({ title: bankTitle.trim(), difficulty }),
      });
      setBankTitle("");
      setOpenCreate(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menambah bank soal");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await api(`/question-banks/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus bank soal");
    }
  }

  const totalQuestions = rows.reduce((sum, r) => sum + Number(r.question_count ?? r.total ?? 0), 0);
  const subjects = new Set(rows.map((r) => r.subject_name || r.subject || r.title || r.id)).size;
  const hard = rows
    .filter((r) => ["sulit", "hard"].includes((r.difficulty || "").toLowerCase()))
    .reduce((sum, r) => sum + Number(r.question_count ?? r.total ?? 0), 0);

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={[
          {
            label: "Tambah Paket Soal",
            icon: "solar:add-circle-bold-duotone",
            variant: "accent",
            onClick: () => setOpenCreate(true),
          },
        ]}
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Soal" value={String(totalQuestions)} hint="Semua paket soal" icon="solar:notebook-bold-duotone" tone="sea" />
        <StatCard label="Paket Soal" value={String(subjects)} hint="Terkelola di bank soal" icon="solar:book-2-bold-duotone" tone="ink" />
        <StatCard label="Soal Tingkat Sulit" value={String(hard)} hint="Untuk pengayaan & olimpiade" icon="solar:fire-bold-duotone" tone="accent" />
        <StatCard
          label="Diperbarui Terakhir"
          value={rows[0]?.updated_at ? String(rows[0].updated_at).slice(0, 10) : "-"}
          hint="Paket soal terbaru"
          icon="solar:clock-circle-bold-duotone"
          tone="success"
        />
      </section>

      <div className="mt-6">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat bank soal...</div>
        ) : rows.length === 0 ? (
          <EmptyHint title="Belum ada paket soal" description="Tambahkan paket soal baru untuk mulai mengisi bank soal." />
        ) : (
          <DataTable<QuestionBankRow>
            rows={rows}
            rowKey={(r) => r.id}
            columns={[
              {
                key: "subject",
                header: "Paket Soal",
                render: (r) => (
                  <div className="flex items-center gap-3">
                    <div className="rounded-xl bg-foam p-2 text-sea">
                      <Icon icon="solar:notebook-bold-duotone" width={18} height={18} />
                    </div>
                    <div>
                      <p className="font-medium">{r.title || r.subject_name || r.subject || "Paket Soal"}</p>
                      <p className="text-xs text-muted">{r.topic || r.subject_name || "-"}</p>
                    </div>
                  </div>
                ),
              },
              {
                key: "difficulty",
                header: "Kesulitan",
                render: (r) => <Badge tone={difficultyTone(r.difficulty)}>{r.difficulty || "Sedang"}</Badge>,
              },
              {
                key: "total",
                header: "Jumlah Soal",
                render: (r) => `${r.question_count ?? r.total ?? 0} soal`,
              },
              ...(showAuthor
                ? [
                    {
                      key: "author",
                      header: "Pembuat",
                      render: (r: QuestionBankRow) => r.author_name || r.author || "-",
                    },
                  ]
                : []),
              {
                key: "actions",
                header: "Aksi",
                className: "text-right",
                render: (r) => (
                  <Button variant="danger" className="!px-3 !py-1.5" onClick={() => handleDelete(r.id)}>
                    <Icon icon="solar:trash-bin-trash-bold-duotone" width={16} height={16} />
                    Hapus
                  </Button>
                ),
              },
            ]}
          />
        )}
      </div>

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Tambah Paket Bank Soal">
        <form onSubmit={handleCreate} className="space-y-4">
          <label className="block text-sm font-medium text-ink">
            Judul Paket Soal
            <input
              required
              value={bankTitle}
              onChange={(e) => setBankTitle(e.target.value)}
              placeholder="Contoh: Turunan & Integral XI"
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Tingkat Kesulitan
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            >
              <option value="easy">Mudah</option>
              <option value="medium">Sedang</option>
              <option value="hard">Sulit</option>
            </select>
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={() => setOpenCreate(false)}>
              Batal
            </Button>
            <Button type="submit" variant="accent" disabled={saving}>
              {saving ? "Menyimpan..." : "Simpan"}
            </Button>
          </div>
        </form>
      </Modal>
    </>
  );
}
