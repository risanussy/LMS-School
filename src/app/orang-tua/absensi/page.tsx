"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api, fetchChoices } from "@/lib/api";

type AttendanceSummary = {
  hadir_percent?: number;
  izin_percent?: number;
  sakit_percent?: number;
  alpa_percent?: number;
  hadir?: number;
  izin?: number;
  sakit?: number;
  alpa?: number;
};

type ChildInfo = {
  student_id?: string;
  full_name?: string;
  class_name?: string;
};

type LogRow = {
  id: string;
  date?: string;
  created_at?: string;
  subject?: string;
  subject_name?: string;
  status?: string;
  notes?: string;
};

function normalizeStatus(raw?: string): "Hadir" | "Izin" | "Sakit" | "Alpa" {
  const s = (raw || "").toLowerCase();
  if (s === "izin") return "Izin";
  if (s === "sakit") return "Sakit";
  if (s === "alpa") return "Alpa";
  return "Hadir";
}

const tones = {
  Hadir: "success",
  Izin: "accent",
  Sakit: "sea",
  Alpa: "danger",
} as const;

export default function ParentAttendancePage() {
  const [child, setChild] = useState<ChildInfo | null>(null);
  const [summary, setSummary] = useState<AttendanceSummary>({});
  const [logs, setLogs] = useState<LogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [childrenRes, summaryRes, logsRes] = await Promise.all([
          fetchChoices<ChildInfo>("/parents/me/children").catch(() => []),
          api<AttendanceSummary>("/attendances/summary").catch(() => ({})),
          fetchChoices<LogRow>("/attendances").catch(() => []),
        ]);
        if (!active) return;
        setChild(childrenRes[0] ?? null);
        setSummary(summaryRes);
        setLogs(logsRes);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat data absensi anak");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const cards = [
    { label: "Hadir", value: Number(summary.hadir_percent ?? 0), color: "bg-success", icon: "solar:check-circle-bold-duotone", tone: "success" as const },
    { label: "Izin", value: Number(summary.izin_percent ?? 0), color: "bg-accent", icon: "solar:document-text-bold-duotone", tone: "accent" as const },
    { label: "Sakit", value: Number(summary.sakit_percent ?? 0), color: "bg-[#126AC8] hover:bg-[#0E56A3] text-white", icon: "solar:heart-pulse-bold-duotone", tone: "sea" as const },
    { label: "Alpa", value: Number(summary.alpa_percent ?? 0), color: "bg-danger", icon: "solar:close-circle-bold-duotone", tone: "ink" as const },
  ];

  const desc = child?.full_name
    ? `Rekap kehadiran ${child.full_name}${child.class_name ? ` (${child.class_name})` : ""} semester ini.`
    : "Rekap kehadiran anak semester ini.";

  return (
    <div>
      <PageHeader title="Absensi Anak" description={desc} />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map((item) => (
          <StatCard
            key={item.label}
            label={item.label}
            value={`${item.value}%`}
            icon={item.icon}
            tone={item.tone}
          />
        ))}
      </div>

      <section className="soft-panel mt-6 rounded-2xl p-6">
        <h2 className="font-display text-xl font-semibold text-ink">Komposisi Kehadiran</h2>
        <div className="mt-4 flex h-4 w-full overflow-hidden rounded-full bg-sand">
          {cards.map((item) => (
            <div
              key={item.label}
              className={item.color}
              style={{ width: `${item.value}%` }}
              title={`${item.label} ${item.value}%`}
            />
          ))}
        </div>
        <ul className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
          {cards.map((item) => (
            <li key={item.label} className="flex items-center gap-2">
              <span className={`h-3 w-3 rounded-full ${item.color}`} />
              {item.label} · {item.value}%
            </li>
          ))}
        </ul>
      </section>

      <div className="mt-6">
        <h2 className="mb-3 font-display text-xl font-semibold text-ink">Riwayat Terbaru</h2>
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat riwayat absensi...</div>
        ) : logs.length === 0 ? (
          <EmptyHint title="Belum ada riwayat absensi" description="Catatan kehadiran terbaru akan tampil di sini." />
        ) : (
          <DataTable<LogRow>
            rowKey={(row) => row.id}
            columns={[
              {
                key: "date",
                header: "Tanggal",
                render: (row) => (
                  <span className="font-medium">
                    {(row.date || row.created_at || "-").slice(0, 10)}
                  </span>
                ),
              },
              { key: "subject", header: "Cakupan", render: (row) => row.subject_name || row.subject || "Semua mata pelajaran" },
              {
                key: "status",
                header: "Status",
                render: (row) => {
                  const st = normalizeStatus(row.status);
                  return <Badge tone={tones[st]}>{st}</Badge>;
                },
              },
              { key: "note", header: "Keterangan", render: (row) => <span className="text-muted">{row.notes || "-"}</span> },
            ]}
            rows={logs}
          />
        )}
      </div>
    </div>
  );
}
