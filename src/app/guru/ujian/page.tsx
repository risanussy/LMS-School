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
  title: string;
  subject_name?: string;
  subject?: string;
  class_name?: string;
  start_time?: string;
  scheduled_at?: string;
  exam_date?: string;
  duration_minutes?: number;
  participant_count?: number;
  total?: number;
  average_score?: number;
  avg?: number;
  passed_count?: number;
  passed?: number;
  status?: string;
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("60");
  const [saving, setSaving] = useState(false);

  const [importTarget, setImportTarget] = useState<ExamRow | null>(null);
  const [questionsJson, setQuestionsJson] = useState(
    () => JSON.stringify([{ question_text: "2 + 2 = ?", options: ["3", "4", "5"], correct_answer: "4", points: 10 }], null, 2),
  );
  const [importing, setImporting] = useState(false);

  const [statsModal, setStatsModal] = useState<{
    exam: ExamRow;
    stats: ExamStats;
  } | null>(null);
  const [loadingStatsId, setLoadingStatsId] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const list = await fetchChoices<ExamRow>("/exams");
      setRows(list);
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

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api("/exams", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          duration_minutes: Number(duration) || 60,
        }),
      });
      setOpenCreate(false);
      setTitle("");
      setNotice("Ujian baru berhasil dibuat.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat ujian");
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
      const parsed = JSON.parse(questionsJson);
      const list = Array.isArray(parsed) ? parsed : parsed.questions;
      if (!Array.isArray(list) || list.length === 0) {
        throw new Error("Format JSON soal harus berupa array non-kosong");
      }
      await api(`/exams/${importTarget.id}/import-questions`, {
        method: "POST",
        body: JSON.stringify({ questions: list }),
      });
      setImportTarget(null);
      setNotice(
        `${list.length} soal berhasil diimpor ke ujian "${importTarget.title}".`,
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

  async function handleOpenStats(exam: ExamRow) {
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
  }

  const columns: Column<ExamRow>[] = useMemo(
    () => [
      {
        key: "title",
        header: "Judul Ujian",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.title}</p>
            <p className="text-xs text-muted">
              {r.subject_name || r.subject || r.class_name || "Ujian"}
            </p>
          </div>
        ),
      },
      {
        key: "duration",
        header: "Durasi",
        render: (r) => (
          <span className="text-xs text-muted">
            {r.duration_minutes ? `${r.duration_minutes} menit` : "-"}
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
        render: (r) => (
          <div className="flex flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setImportTarget(r)}
            >
              <Icon icon="solar:import-bold-duotone" width={16} height={16} />
              Impor Soal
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
          </div>
        ),
      },
    ],
    [loadingStatsId],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manajemen Ujian"
        description="Buat jadwal ujian baru, impor butir soal ke paket ujian, dan pantau statistik hasil peserta."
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

      <DataTable<ExamRow>
        columns={columns}
        rows={rows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada ujian"
        emptyDescription="Klik Buat Ujian untuk menyiapkan ujian baru."
      />

      <Modal
        open={openCreate}
        onClose={() => !saving && setOpenCreate(false)}
        title="Buat Ujian Baru"
      >
        <form onSubmit={(e) => void handleCreate(e)} className="grid gap-4">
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
              {saving ? "Menyimpan..." : "Simpan Ujian"}
            </Button>
          </div>
        </form>
      </Modal>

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
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              disabled={importing}
              onClick={() => setImportTarget(null)}
            >
              Batal
            </Button>
            <Button type="submit" disabled={importing}>
              {importing ? "Mengimpor..." : "Impor Soal"}
            </Button>
          </div>
        </form>
      </Modal>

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
