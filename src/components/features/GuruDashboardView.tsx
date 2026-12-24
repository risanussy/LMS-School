"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type GuruStats = {
  kelas_diampu: number;
  total_siswa: number;
  total_materi: number;
  total_tugas: number;
};

type TaughtClass = {
  id: string;
  name: string;
  grade_level?: string;
  academic_year?: string;
  schedule_summary?: string;
  student_count?: number;
};

type TodaySchedule = {
  id: string;
  day_of_week?: number;
  start_time?: string;
  end_time?: string;
  room?: string;
  subject_name?: string;
  class_name?: string;
};

type RecentMaterial = {
  id: string;
  title: string;
  class_name?: string;
  subject_name?: string;
  file_url?: string;
  created_at?: string;
};

type RecentAssignment = {
  id: string;
  title: string;
  class_name?: string;
  subject_name?: string;
  due_date?: string | null;
  submitted_count?: number;
  total_students?: number;
  status?: string;
};

type GuruDashboardPayload = {
  stats?: GuruStats;
  kelas_diampu?: TaughtClass[];
  jadwal_hari_ini?: TodaySchedule[];
  materi_terbaru?: RecentMaterial[];
  tugas_terbaru?: RecentAssignment[];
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

export function GuruDashboardView() {
  const [data, setData] = useState<GuruDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<GuruDashboardPayload>("/guru/dashboard");
      setData(res);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Gagal memuat ringkasan dashboard guru",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = data?.stats ?? {
    kelas_diampu: 0,
    total_siswa: 0,
    total_materi: 0,
    total_tugas: 0,
  };
  const classes = data?.kelas_diampu ?? [];
  const schedules = data?.jadwal_hari_ini ?? [];
  const materials = data?.materi_terbaru ?? [];
  const assignments = data?.tugas_terbaru ?? [];

  const statCards = [
    {
      label: "Kelas Diampu",
      value: stats.kelas_diampu,
      icon: "solar:buildings-2-bold-duotone",
      tone: "bg-[#EAF3FD] text-[#126AC8]",
      href: "/guru/ujian",
    },
    {
      label: "Total Siswa",
      value: stats.total_siswa,
      icon: "solar:users-group-rounded-bold-duotone",
      tone: "bg-emerald-100 text-emerald-700",
      href: "/guru/rapor",
    },
    {
      label: "Materi Dibagikan",
      value: stats.total_materi,
      icon: "solar:book-2-bold-duotone",
      tone: "bg-amber-100 text-amber-700",
      href: "/guru/materi",
    },
    {
      label: "Tugas Aktif",
      value: stats.total_tugas,
      icon: "solar:clipboard-list-bold-duotone",
      tone: "bg-indigo-100 text-indigo-700",
      href: "/guru/tugas",
    },
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Dashboard Guru"
        description="Ringkasan kelas yang Anda ampu, jadwal mengajar hari ini, serta aktivitas materi dan tugas terbaru."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Buat Tugas",
            icon: "solar:add-circle-bold-duotone",
            variant: "primary",
            href: "/guru/tugas/tambah",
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
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-28 animate-pulse rounded-2xl bg-white/70" />
          ))}
        </div>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="soft-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Jadwal Mengajar Hari Ini
                </h2>
                <Badge tone="sea">{schedules.length} sesi</Badge>
              </div>
              {schedules.length === 0 ? (
                <EmptyHint
                  title="Tidak ada jadwal hari ini"
                  description="Jadwal pelajaran untuk hari ini akan tampil di sini."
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
                          {s.class_name ? `Kelas ${s.class_name}` : ""}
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
                  Kelas yang Diampu
                </h2>
                <Badge tone="accent">{classes.length} kelas</Badge>
              </div>
              {classes.length === 0 ? (
                <EmptyHint
                  title="Belum ada kelas"
                  description="Hubungi admin sekolah jika penugasan kelas belum tampil."
                />
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {classes.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-line bg-white p-4"
                    >
                      <p className="font-semibold text-ink">{c.name}</p>
                      <p className="mt-1 text-xs text-muted">
                        {c.grade_level ? `Tingkat ${c.grade_level}` : ""}
                        {c.academic_year ? ` · ${c.academic_year}` : ""}
                      </p>
                      <p className="mt-2 text-xs font-semibold text-[#126AC8]">
                        {c.student_count ?? 0} siswa
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="soft-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Tugas Terbaru
                </h2>
                <Button href="/guru/tugas" variant="ghost">
                  Lihat Semua
                </Button>
              </div>
              {assignments.length === 0 ? (
                <EmptyHint
                  title="Belum ada tugas"
                  description="Tugas terbaru yang Anda terbitkan akan muncul di sini."
                />
              ) : (
                <div className="divide-y divide-line">
                  {assignments.slice(0, 5).map((a) => (
                    <Link
                      key={a.id}
                      href={`/guru/tugas/${a.id}`}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 transition hover:text-[#126AC8]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink">{a.title}</p>
                        <p className="text-xs text-muted">
                          {a.class_name || "-"}
                          {a.subject_name ? ` · ${a.subject_name}` : ""}
                          {a.due_date ? ` · Tenggat ${formatDate(a.due_date)}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        {a.status ? (
                          <Badge
                            tone={
                              a.status.toLowerCase() === "terlambat"
                                ? "danger"
                                : a.status.toLowerCase() === "selesai"
                                  ? "success"
                                  : "muted"
                            }
                          >
                            {a.status}
                          </Badge>
                        ) : null}
                        <Badge tone="sea">
                          {a.submitted_count ?? 0}/{a.total_students ?? 0}
                        </Badge>
                      </div>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="soft-panel space-y-4 rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-semibold text-ink">
                  Materi Terbaru
                </h2>
                <Button href="/guru/materi" variant="ghost">
                  Lihat Semua
                </Button>
              </div>
              {materials.length === 0 ? (
                <EmptyHint
                  title="Belum ada materi"
                  description="Materi terbaru yang Anda unggah akan tampil di sini."
                />
              ) : (
                <div className="divide-y divide-line">
                  {materials.slice(0, 5).map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3"
                    >
                      <div>
                        <p className="font-semibold text-ink">{m.title}</p>
                        <p className="text-xs text-muted">
                          {m.class_name || "-"}
                          {m.subject_name ? ` · ${m.subject_name}` : ""}
                        </p>
                      </div>
                      <span className="text-xs text-muted">
                        {formatDate(m.created_at)}
                      </span>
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
