"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { fetchChoices } from "@/lib/api";

type AssignmentRow = {
  id: string;
  title: string;
  subject_name?: string;
  subject?: string;
  due_date?: string;
  due?: string;
  submitted_count?: number;
  total_students?: number;
  status?: string;
};

function normalizeStatus(raw?: string): "Belum" | "Dikerjakan" | "Terlambat" | "Selesai" {
  const s = (raw || "").toLowerCase();
  if (s === "submitted" || s === "graded" || s === "selesai" || s === "done") return "Selesai";
  if (s === "late" || s === "terlambat" || s === "overdue") return "Terlambat";
  if (s === "in_progress" || s === "dikerjakan") return "Dikerjakan";
  return "Belum";
}

const tones = {
  Belum: "accent",
  Dikerjakan: "sea",
  Terlambat: "danger",
  Selesai: "success",
} as const;

export default function ParentAssignmentsPage() {
  const [assignments, setAssignments] = useState<AssignmentRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const list = await fetchChoices<AssignmentRow>("/assignments");
        if (!active) return;
        setAssignments(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat daftar tugas");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const done = assignments.filter((a) => normalizeStatus(a.status) === "Selesai").length;
  const late = assignments.filter((a) => normalizeStatus(a.status) === "Terlambat").length;
  const pending = assignments.filter((a) => {
    const st = normalizeStatus(a.status);
    return st === "Belum" || st === "Dikerjakan";
  }).length;

  return (
    <div>
      <PageHeader
        title="Tugas Anak"
        description="Daftar tugas anak beserta tenggat dan status pengumpulannya."
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Selesai" value={String(done)} icon="solar:clipboard-check-bold-duotone" tone="success" />
        <StatCard label="Belum Dikerjakan" value={String(pending)} icon="solar:clipboard-list-bold-duotone" tone="accent" />
        <StatCard label="Terlambat" value={String(late)} icon="solar:alarm-bold-duotone" tone="ink" />
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat daftar tugas...</div>
        ) : assignments.length === 0 ? (
          <EmptyHint title="Belum ada tugas" description="Tugas dari guru akan tampil di sini." />
        ) : (
          <DataTable<AssignmentRow>
            rowKey={(row) => row.id}
            columns={[
              { key: "title", header: "Tugas", render: (row) => <span className="font-medium">{row.title}</span> },
              { key: "subject", header: "Mata Pelajaran", render: (row) => row.subject_name || row.subject || "Umum" },
              {
                key: "due",
                header: "Tenggat",
                render: (row) => (row.due_date || row.due || "-").slice(0, 10),
              },
              {
                key: "status",
                header: "Status",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  return <Badge tone={tones[st]}>{st}</Badge>;
                },
              },
            ]}
            rows={assignments}
          />
        )}
      </div>
    </div>
  );
}
