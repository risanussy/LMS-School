"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type SiswaStats = {
  average_grade: number;
  completed_tasks: number;
  total_tasks: number;
  attendance_percent: number;
  achievements_count: number;
};

type ScheduleItem = {
  id: string;
  subject_name?: string;
  teacher_name?: string;
  room?: string;
  start_time?: string;
  end_time?: string;
};

type UpcomingAssignment = {
  id: string;
  title: string;
  subject_name?: string;
  due_date?: string | null;
  status?: string;
};

type RecentMaterial = {
  id: string;
  title: string;
  subject_name?: string;
  file_url?: string;
  created_at?: string;
};

type SiswaDashboardPayload = {
  stats?: SiswaStats;
  today_schedules?: ScheduleItem[];
  upcoming_assignments?: UpcomingAssignment[];
  recent_materials?: RecentMaterial[];
};

function formatDate(raw?: string | null) {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw;
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function SiswaDashboardView() {
  const [data, setData] = useState<SiswaDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<SiswaDashboardPayload>("/siswa/dashboard");
      setData(res);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal memuat ringkasan dashboard siswa",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = data?.stats ?? {
    average_grade: 0,
    completed_tasks: 0,
    total_tasks: 0,
    attendance_percent: 0,
    achievements_count: 0,
  };
  const schedules = data?.today_schedules ?? [];
  const assignments = data?.upcoming_assignments ?? [];
  const materials = data?.recent_materials ?? [];

  const statCards = [
    {
      label: "Rata-rata Nilai",
      value: Number(stats.average_grade || 0).toFixed(1),
      icon: "solar:chart-square-bold-duotone",
      tone: "bg-[#EAF3FD] text-[#126AC8]",
      href: "/siswa/rapor",
    },
    {
      label: "Tugas Selesai",
      value: `${stats.completed_tasks}/${stats.total_tasks}`,
      icon: "solar:clipboard-check-bold-duotone",
      tone: "bg-emerald-100 text-emerald-700",
      href: "/siswa/tugas",
    },
    {
      label: "Kehadiran",
      value: `${Number(stats.attendance_percent || 0).toFixed(0)}%`,
      icon: "solar:calendar-mark-bold-duotone",
      tone: "bg-amber-100 text-amber-700",
      href: "/siswa/absensi",
    },
    {
      label: "Prestasi",
      value: stats.achievements_count,
      icon: "solar:medal-ribbons-star-bold-duotone",
      tone: "bg-indigo-100 text-indigo-700",
      href: "/siswa/ujian",
    },
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Dashboard Siswa"
        description="Pantau ringkasan nilai, jadwal pelajaran hari ini, tugas mendatang, dan materi terbaru."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Lihat Ujian",
            icon: "solar:pen-new-square-bold-duotone",
            variant: "primary",
            href: "/siswa/ujian",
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-28 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((card) => (
              <Link
                key={card.label}
                href={card.href}
                className="soft-panel flex items-center justify-between gap-4 rounded-2xl p-5 transition hover:border-[#126AC8]/35"
              >
                <div>
                  <p className="text-xs font-medium text-muted">{card.label}</p>
                  <p className="mt-1.5 font-display text-3xl font-bold text-ink">
                    {card.value}
                  </p>
                </div>
                <div
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.tone}`}
                >
                  <Icon icon={card.icon} width={26} height={26} />
                </div>
              </Link>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="soft-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Jadwal Pelajaran Hari Ini
                </h2>
                <Badge tone="sea">{schedules.length} mapel</Badge>
              </div>
              {schedules.length === 0 ? (
                <EmptyHint
                  title="Tidak ada jadwal hari ini"
                  description="Jadwal pelajaran hari ini akan tampil di sini."
                />
              ) : (
                <div className="divide-y divide-line">
                  {schedules.map((s) => (
                    <div
                      key={s.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="font-semibold text-ink">
                          {s.subject_name || "Mata Pelajaran"}
                        </p>
                        <p className="text-xs text-muted">
                          {s.teacher_name || ""}
                          {s.room ? ` · Ruang ${s.room}` : ""}
                        </p>
                      </div>
                      <Badge tone="muted">
                        {s.start_time || "-"}
                        {s.end_time ? ` - ${s.end_time}` : ""}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="soft-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Tugas Mendatang
                </h2>
                <Button href="/siswa/tugas" variant="ghost">
                  Lihat Semua
                </Button>
              </div>
              {assignments.length === 0 ? (
                <EmptyHint
                  title="Semua tugas beres"
                  description="Tugas baru dari guru untuk kelas kamu akan tampil di sini."
                />
              ) : (
                <div className="divide-y divide-line">
                  {assignments.slice(0, 5).map((a) => (
                    <Link
                      key={a.id}
                      href={`/siswa/tugas/${a.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 transition hover:text-[#126AC8]"
                    >
                      <div>
                        <p className="font-semibold text-ink">{a.title}</p>
                        <p className="text-xs text-muted">
                          {a.subject_name || "Tugas Kelas"}
                        </p>
                      </div>
                      <Badge tone="accent">{formatDate(a.due_date)}</Badge>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="soft-panel min-w-0 space-y-4 rounded-2xl p-5 lg:col-span-2">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Materi Terbaru
                </h2>
                <Button href="/siswa/materi" variant="ghost">
                  Lihat Semua
                </Button>
              </div>
              {materials.length === 0 ? (
                <EmptyHint
                  title="Belum ada materi baru"
                  description="Materi pembelajaran terbaru dari guru akan muncul di sini."
                />
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {materials.slice(0, 6).map((m) => (
                    <div
                      key={m.id}
                      className="rounded-xl border border-line bg-white p-4"
                    >
                      <p className="font-semibold text-ink">{m.title}</p>
                      <p className="mt-1 text-xs text-muted">
                        {m.subject_name || "Materi Kelas"} ·{" "}
                        {formatDate(m.created_at)}
                      </p>
                      {m.file_url ? (
                        <a
                          href={m.file_url}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-[#126AC8] underline"
                        >
                          <Icon icon="solar:link-bold-duotone" width={14} height={14} />
                          Buka Berkas
                        </a>
                      ) : null}
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        </>
      )}
    </section>
  );
}
