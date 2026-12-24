"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type OrangTuaStats = {
  total_anak: number;
  rata_rata_kehadiran: number;
  rata_rata_nilai: number;
  tagihan_belum_lunas: number;
  nominal_belum_lunas: number;
  tugas_belum_selesai: number;
  tugas_selesai: number;
  total_tugas: number;
};

type ChildSummary = {
  student_id: string;
  nis?: string;
  full_name: string;
  class_name?: string;
  status?: string;
  hadir_count?: number;
  total_absensi?: number;
  persentase_hadir?: number;
  rata_rata_nilai?: number;
  tagihan_belum_lunas?: number;
  nominal_belum_lunas?: number;
};

type OrangTuaDashboardPayload = {
  stats?: OrangTuaStats;
  children?: ChildSummary[];
  anak?: ChildSummary[];
  students?: ChildSummary[];
};

function formatCurrency(val?: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(val || 0));
}

export function OrangTuaDashboardView() {
  const [data, setData] = useState<OrangTuaDashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<OrangTuaDashboardPayload>("/dashboard/orang-tua");
      setData(res);
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Gagal memuat ringkasan dashboard orang tua",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats = data?.stats ?? {
    total_anak: 0,
    rata_rata_kehadiran: 0,
    rata_rata_nilai: 0,
    tagihan_belum_lunas: 0,
    nominal_belum_lunas: 0,
    tugas_belum_selesai: 0,
    tugas_selesai: 0,
    total_tugas: 0,
  };

  const children = data?.children ?? data?.anak ?? data?.students ?? [];

  const statCards = [
    {
      label: "Rata-rata Kehadiran",
      value: `${Number(stats.rata_rata_kehadiran || 0).toFixed(1)}%`,
      sub: `${stats.total_anak} anak terdaftar`,
      icon: "solar:calendar-mark-bold-duotone",
      tone: "bg-emerald-100 text-emerald-700",
      href: "/orang-tua/absensi",
    },
    {
      label: "Rata-rata Nilai",
      value: Number(stats.rata_rata_nilai || 0).toFixed(1),
      sub: "Rekap akademik",
      icon: "solar:chart-square-bold-duotone",
      tone: "bg-[#EAF3FD] text-[#126AC8]",
      href: "/orang-tua/rapor",
    },
    {
      label: "Tagihan Belum Lunas",
      value: stats.tagihan_belum_lunas,
      sub: formatCurrency(stats.nominal_belum_lunas),
      icon: "solar:wallet-money-bold-duotone",
      tone: "bg-amber-100 text-amber-700",
      href: "/orang-tua/keuangan",
    },
    {
      label: "Tugas Selesai",
      value: `${stats.tugas_selesai}/${stats.total_tugas}`,
      sub: `${stats.tugas_belum_selesai} belum selesai`,
      icon: "solar:clipboard-check-bold-duotone",
      tone: "bg-indigo-100 text-indigo-700",
      href: "/orang-tua/pesan",
    },
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        title="Dashboard Orang Tua"
        description="Pantau kehadiran, capaian nilai, tagihan sekolah, dan perkembangan tugas anak secara terpusat."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: "Pesan Guru",
            icon: "solar:chat-round-dots-bold-duotone",
            variant: "primary",
            href: "/orang-tua/pesan",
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
            <div
              key={i}
              className="soft-panel h-28 animate-pulse rounded-2xl bg-white/70"
            />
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
                  <p className="mt-1 text-xs text-muted">{card.sub}</p>
                </div>
                <div
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${card.tone}`}
                >
                  <Icon icon={card.icon} width={26} height={26} />
                </div>
              </Link>
            ))}
          </div>

          <section className="soft-panel space-y-4 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-semibold text-ink">
                  Ringkasan Anak Terdaftar
                </h2>
                <p className="text-xs text-muted">
                  Status kehadiran dan administrasi per siswa yang terhubung dengan akun Anda.
                </p>
              </div>
              <Button href="/orang-tua/absensi" variant="ghost">
                Lihat Absensi
              </Button>
            </div>

            {children.length === 0 ? (
              <EmptyHint
                title="Belum ada data anak terhubung"
                description="Hubungi admin sekolah jika profil anak belum tertaut ke akun orang tua."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {children.map((child) => (
                  <article
                    key={child.student_id}
                    className="space-y-3 rounded-2xl border border-line bg-white p-5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-ink">
                          {child.full_name}
                        </h3>
                        <p className="text-xs text-muted">
                          NIS: {child.nis || "-"}
                          {child.class_name ? ` · Kelas ${child.class_name}` : ""}
                        </p>
                      </div>
                      <Badge tone="success">{child.status || "Aktif"}</Badge>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-1 text-xs">
                      <div className="rounded-xl bg-foam/70 p-3">
                        <p className="text-muted">Kehadiran</p>
                        <p className="mt-0.5 font-semibold text-ink">
                          {Number(child.persentase_hadir ?? 0).toFixed(1)}% (
                          {child.hadir_count ?? 0}/{child.total_absensi ?? 0})
                        </p>
                      </div>
                      <div className="rounded-xl bg-foam/70 p-3">
                        <p className="text-muted">Tagihan Belum Lunas</p>
                        <p className="mt-0.5 font-semibold text-ink">
                          {formatCurrency(child.nominal_belum_lunas)}
                        </p>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </section>
  );
}
