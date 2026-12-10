"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { fetchChoices } from "@/lib/api";

type ExamRow = {
  id: string;
  title: string;
  subject_name?: string;
  subject?: string;
  start_time?: string;
  scheduled_at?: string;
  date?: string;
  average_score?: number;
  avg?: number;
  status?: string;
};

function normalizeStatus(raw?: string): "Selesai" | "Berlangsung" | "Draft" {
  const s = (raw || "").toLowerCase();
  if (s === "completed" || s === "finished" || s === "selesai") return "Selesai";
  if (s === "published" || s === "ongoing" || s === "berlangsung" || s === "active") return "Berlangsung";
  return "Draft";
}

const tones = {
  Selesai: "success",
  Berlangsung: "accent",
  Draft: "muted",
} as const;

const statusLabel = {
  Selesai: "Selesai",
  Berlangsung: "Berlangsung",
  Draft: "Terjadwal",
} as const;

export default function ParentExamsPage() {
  const [exams, setExams] = useState<ExamRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const list = await fetchChoices<ExamRow>("/exams");
        if (!active) return;
        setExams(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat jadwal ujian");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const finished = exams.filter((e) => normalizeStatus(e.status) === "Selesai").length;
  const ongoing = exams.filter((e) => normalizeStatus(e.status) === "Berlangsung").length;
  const upcoming = exams.filter((e) => normalizeStatus(e.status) === "Draft").length;

  return (
    <div>
      <PageHeader
        title="Ujian Anak"
        description="Jadwal dan hasil ujian anak pada semester berjalan."
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Selesai" value={String(finished)} icon="solar:check-circle-bold-duotone" tone="success" />
        <StatCard label="Berlangsung" value={String(ongoing)} icon="solar:document-text-bold-duotone" tone="accent" />
        <StatCard label="Terjadwal" value={String(upcoming)} icon="solar:calendar-bold-duotone" tone="sea" />
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat jadwal ujian...</div>
        ) : exams.length === 0 ? (
          <EmptyHint title="Belum ada ujian" description="Jadwal ujian anak akan tampil di sini." />
        ) : (
          <DataTable<ExamRow>
            rowKey={(row) => row.id}
            columns={[
              { key: "title", header: "Ujian", render: (row) => <span className="font-medium">{row.title}</span> },
              { key: "subject", header: "Mata Pelajaran", render: (row) => row.subject_name || row.subject || "Umum" },
              {
                key: "date",
                header: "Tanggal",
                render: (row) => (row.start_time || row.scheduled_at || row.date || "-").slice(0, 10),
              },
              {
                key: "avg",
                header: "Rata-rata Kelas",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  const avg = row.average_score ?? row.avg;
                  return st === "Selesai" && avg !== undefined ? Number(avg).toFixed(1) : <span className="text-muted">-</span>;
                },
              },
              {
                key: "status",
                header: "Status",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  return <Badge tone={tones[st]}>{statusLabel[st]}</Badge>;
                },
              },
            ]}
            rows={exams}
          />
        )}
      </div>
    </div>
  );
}
