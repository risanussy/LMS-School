"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type ExamRow = {
  id: string;
  title: string;
  subject_name?: string;
  subject?: string;
  start_time?: string;
  scheduled_at?: string;
  date?: string;
  participant_count?: number;
  total?: number;
  average_score?: number;
  avg?: number;
  passed_count?: number;
  passed?: number;
  status?: string;
};

function normalizeStatus(raw?: string): "Draft" | "Berlangsung" | "Selesai" {
  const s = (raw || "").toLowerCase();
  if (s === "published" || s === "ongoing" || s === "berlangsung" || s === "active") return "Berlangsung";
  if (s === "completed" || s === "finished" || s === "selesai") return "Selesai";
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
  const [openCreate, setOpenCreate] = useState(false);
  const [title, setTitle] = useState("");
  const [duration, setDuration] = useState("60");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    setError("");
    try {
      const list = await fetchChoices<ExamRow>("/exams");
      setRows(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat daftar ujian");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError("");
    try {
      await api("/exams", {
        method: "POST",
        body: JSON.stringify({
          title: title.trim(),
          duration_minutes: Number(duration) || 60,
        }),
      });
      setTitle("");
      setOpenCreate(false);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal membuat ujian");
    } finally {
      setSaving(false);
    }
  }

  async function handlePublish(id: string) {
    setError("");
    try {
      await api(`/exams/${id}/publish`, { method: "POST", body: JSON.stringify({}) });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menerbitkan ujian");
    }
  }

  async function handleDelete(id: string) {
    setError("");
    try {
      await api(`/exams/${id}`, { method: "DELETE" });
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal menghapus ujian");
    }
  }

  return (
    <div>
      <PageHeader
        title="Ujian"
        description="Atur jadwal ujian dan lihat ringkasan hasil dari kelas yang Anda ampu."
        actions={[
          {
            label: "Buat Ujian",
            icon: "solar:document-add-bold-duotone",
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

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat daftar ujian...</div>
      ) : rows.length === 0 ? (
        <EmptyHint
          title="Belum ada ujian"
          description="Buat ujian baru untuk kelas yang Anda ampu."
        />
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.id}
          columns={[
            {
              key: "title",
              header: "Ujian",
              render: (row) => (
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-foam p-2 text-sea">
                    <Icon icon="solar:document-text-bold-duotone" width={20} height={20} />
                  </div>
                  <div>
                    <p className="font-medium">{row.title}</p>
                    <p className="text-xs text-muted">{row.subject_name || row.subject || "Umum"}</p>
                  </div>
                </div>
              ),
            },
            {
              key: "date",
              header: "Tanggal",
              render: (row) => {
                const raw = row.start_time || row.scheduled_at || row.date;
                return raw ? String(raw).slice(0, 10) : "-";
              },
            },
            {
              key: "total",
              header: "Peserta",
              render: (row) => `${row.participant_count ?? row.total ?? 0} siswa`,
            },
            {
              key: "avg",
              header: "Rata-rata",
              render: (row) => {
                const st = normalizeStatus(row.status);
                const avg = row.average_score ?? row.avg;
                return st === "Selesai" && avg !== undefined ? (
                  <span className="font-semibold">{avg}</span>
                ) : (
                  <span className="text-muted">—</span>
                );
              },
            },
            {
              key: "status",
              header: "Status",
              render: (row) => {
                const st = normalizeStatus(row.status);
                return <Badge tone={statusTone[st]}>{st}</Badge>;
              },
            },
            {
              key: "actions",
              header: "Aksi",
              className: "text-right",
              render: (row) => {
                const st = normalizeStatus(row.status);
                return (
                  <div className="flex justify-end gap-2">
                    {st === "Draft" ? (
                      <Button variant="secondary" className="!px-3 !py-1.5" onClick={() => handlePublish(row.id)}>
                        <Icon icon="solar:upload-bold-duotone" width={16} height={16} />
                        Terbitkan
                      </Button>
                    ) : null}
                    <Button variant="danger" className="!px-3 !py-1.5" onClick={() => handleDelete(row.id)}>
                      <Icon icon="solar:trash-bin-trash-bold-duotone" width={16} height={16} />
                      Hapus
                    </Button>
                  </div>
                );
              },
            },
          ]}
        />
      )}

      <Modal open={openCreate} onClose={() => setOpenCreate(false)} title="Buat Ujian Baru">
        <form onSubmit={handleCreate} className="space-y-4">
          <label className="block text-sm font-medium text-ink">
            Judul Ujian
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Contoh: UTS Matematika"
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            />
          </label>
          <label className="block text-sm font-medium text-ink">
            Durasi (menit)
            <input
              type="number"
              min={10}
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            />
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
    </div>
  );
}
