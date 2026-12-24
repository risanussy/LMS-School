"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";

type DashboardStats = {
  total_students: number;
  new_students_this_month: number;
  total_teachers: number;
  active_subjects: number;
  total_parents: number;
  total_classes: number;
};

type AttendanceSummary = {
  date: string;
  total_records: number;
  hadir_count: number;
  hadir_percent: number;
  izin_count: number;
  izin_percent: number;
  sakit_count: number;
  sakit_percent: number;
  alpa_count: number;
  alpa_percent: number;
};

type AgendaItem = {
  id: string;
  title: string;
  target_role?: string;
  date?: string;
};

type ActivityItem = {
  type?: string;
  description: string;
  created_at?: string;
};

type MonthlyIncomeItem = {
  month_label: string;
  month_num: number;
  year: number;
  total: number;
};

type IncomeSummary = {
  period_label?: string;
  current_month_total: number;
  paid_invoices_count: number;
  total_invoices_count: number;
  monthly_trend: MonthlyIncomeItem[];
};

type AdminDashboardResponse = {
  stats?: DashboardStats;
  attendance_summary?: AttendanceSummary;
  agendas?: AgendaItem[];
  recent_activities?: ActivityItem[];
  income?: IncomeSummary;
};

type ChartTooltipProps = {
  active?: boolean;
  label?: string;
  payload?: Array<{
    name?: string;
    value?: number | string;
    payload?: { percent?: number };
  }>;
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

function formatRupiahShort(amount: number): string {
  const n = Number(amount) || 0;
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1).replace(".", ",")}M`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1).replace(".", ",")}jt`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}rb`;
  return String(n);
}

function formatShortDate(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(raw?: string): string {
  if (!raw) return "—";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 16);
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function IncomeTooltip({ active, label, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const value = Number(payload[0]?.value ?? 0);
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-ink">{label}</p>
      <p className="mt-0.5 font-semibold text-[#126AC8] tabular-nums">
        {formatRupiah(value)}
      </p>
    </div>
  );
}

function AttendanceTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const item = payload[0];
  const pct = Number(item?.payload?.percent ?? 0);
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lg">
      <p className="font-semibold text-ink">{item?.name}</p>
      <p className="mt-0.5 text-muted tabular-nums">
        {Number(item?.value ?? 0)} siswa ({pct.toFixed(1)}%)
      </p>
    </div>
  );
}

export function AdminDashboardView() {
  const [data, setData] = useState<AdminDashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      type Envelope = AdminDashboardResponse & { data?: AdminDashboardResponse };
      const res = await api<Envelope>("/admin/dashboard");
      const payload = res?.stats ? res : res?.data ?? res;
      setData(payload || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat data dashboard admin");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const stats: DashboardStats = data?.stats ?? {
    total_students: 0,
    new_students_this_month: 0,
    total_teachers: 0,
    active_subjects: 0,
    total_parents: 0,
    total_classes: 0,
  };

  const income: IncomeSummary = data?.income ?? {
    current_month_total: 0,
    paid_invoices_count: 0,
    total_invoices_count: 0,
    monthly_trend: [],
  };

  const attendance: AttendanceSummary = data?.attendance_summary ?? {
    date: "",
    total_records: 0,
    hadir_count: 0,
    hadir_percent: 0,
    izin_count: 0,
    izin_percent: 0,
    sakit_count: 0,
    sakit_percent: 0,
    alpa_count: 0,
    alpa_percent: 0,
  };

  const agendas = Array.isArray(data?.agendas) ? data.agendas : [];
  const activities = Array.isArray(data?.recent_activities) ? data.recent_activities : [];
  const trendData = useMemo(
    () =>
      (Array.isArray(income.monthly_trend) ? income.monthly_trend : []).map((item) => ({
        name: `${item.month_label}`,
        total: Number(item.total) || 0,
      })),
    [income.monthly_trend],
  );

  const incomeGrowth = useMemo(() => {
    if (trendData.length < 2) return null;
    const prev = trendData[trendData.length - 2].total;
    const curr = trendData[trendData.length - 1].total;
    if (prev <= 0) return curr > 0 ? 100 : 0;
    return Math.round(((curr - prev) / prev) * 1000) / 10;
  }, [trendData]);

  const attendanceSlices = useMemo(
    () => [
      {
        name: "Hadir",
        value: attendance.hadir_count,
        percent: attendance.hadir_percent,
        color: "#16a34a",
      },
      {
        name: "Izin",
        value: attendance.izin_count,
        percent: attendance.izin_percent,
        color: "#126AC8",
      },
      {
        name: "Sakit",
        value: attendance.sakit_count,
        percent: attendance.sakit_percent,
        color: "#f59e0b",
      },
      {
        name: "Alpa",
        value: attendance.alpa_count,
        percent: attendance.alpa_percent,
        color: "#dc2626",
      },
    ],
    [attendance],
  );

  const nonZeroAttendance = attendanceSlices.filter((s) => s.value > 0);
  const allTrendZero = trendData.length === 0 || trendData.every((t) => t.total === 0);

  const summaryCards = [
    {
      label: "Total Siswa",
      value: stats.total_students,
      hint:
        stats.new_students_this_month > 0
          ? `+${stats.new_students_this_month} bulan ini`
          : "Siswa terdaftar",
      icon: "solar:users-group-rounded-bold-duotone",
      iconClass: "bg-[#EAF3FD] text-[#126AC8]",
    },
    {
      label: "Total Guru",
      value: stats.total_teachers,
      hint: "Tenaga pendidik",
      icon: "solar:user-id-bold-duotone",
      iconClass: "bg-indigo-50 text-indigo-600",
    },
    {
      label: "Orang Tua",
      value: stats.total_parents,
      hint: "Akun wali murid",
      icon: "solar:users-group-two-rounded-bold-duotone",
      iconClass: "bg-emerald-50 text-emerald-600",
    },
    {
      label: "Kelas",
      value: stats.total_classes,
      hint: "Rombongan belajar",
      icon: "solar:buildings-2-bold-duotone",
      iconClass: "bg-amber-50 text-amber-600",
    },
    {
      label: "Mapel Aktif",
      value: stats.active_subjects,
      hint: "Kurikulum berjalan",
      icon: "solar:book-2-bold-duotone",
      iconClass: "bg-sky-50 text-sky-600",
    },
  ];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-ink">
            Dashboard Admin
          </h1>
          <p className="mt-0.5 text-sm text-muted">
            Ringkasan statistik sekolah, tren pemasukan, dan aktivitas terbaru.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-3.5 py-2 text-xs font-semibold text-[#126AC8] transition hover:bg-[#EAF3FD] disabled:opacity-60"
        >
          <Icon icon="solar:refresh-bold" width={15} height={15} />
          {loading ? "Memuat..." : "Muat Ulang"}
        </button>
      </div>

      {error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      ) : null}

      {/* Summary Cards Compact 1 Baris */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {summaryCards.map((card) => (
          <div
            key={card.label}
            className="soft-panel min-w-0 rounded-2xl px-4 py-3.5 transition hover:border-[#126AC8]/30"
          >
            <div className="flex items-start justify-between gap-2.5">
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-muted">{card.label}</p>
                <p className="mt-1 font-display text-2xl font-bold leading-tight text-ink tabular-nums">
                  {loading ? "—" : card.value.toLocaleString("id-ID")}
                </p>
                <p className="mt-0.5 truncate text-[11px] text-muted">{card.hint}</p>
              </div>
              <div className={`shrink-0 rounded-xl p-2.5 ${card.iconClass}`}>
                <Icon icon={card.icon} width={20} height={20} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid gap-4 lg:grid-cols-12">
        {/* Growth Pemasukan 6 Bulan */}
        <section className="soft-panel min-w-0 rounded-2xl p-5 lg:col-span-8">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Pertumbuhan Pemasukan (6 Bulan)
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2.5">
                <p className="font-display text-2xl font-bold text-ink tabular-nums">
                  {loading ? "—" : formatRupiah(income.current_month_total)}
                </p>
                {incomeGrowth !== null && !loading ? (
                  <Badge tone={incomeGrowth >= 0 ? "success" : "danger"}>
                    {incomeGrowth >= 0 ? `+${incomeGrowth}%` : `${incomeGrowth}%`} vs bln lalu
                  </Badge>
                ) : null}
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {income.period_label || "Bulan berjalan"} · {income.paid_invoices_count}/
                {income.total_invoices_count} tagihan lunas
              </p>
            </div>
          </div>

          <div className="mt-4 h-[250px] w-full min-w-0">
            {mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={trendData}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="incomeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#126AC8" stopOpacity={0.28} />
                      <stop offset="95%" stopColor="#126AC8" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                  <XAxis
                    dataKey="name"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: "#64748b", fontSize: 12 }}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={52}
                    tickFormatter={(v) => formatRupiahShort(Number(v))}
                    tick={{ fill: "#64748b", fontSize: 11 }}
                  />
                  <Tooltip content={<IncomeTooltip />} />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#126AC8"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#incomeGrad)"
                    activeDot={{ r: 5, fill: "#126AC8" }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : null}
          </div>
          {allTrendZero && !loading ? (
            <p className="mt-2 text-center text-xs text-muted">
              Belum ada pembayaran tagihan lunas dalam 6 bulan terakhir.
            </p>
          ) : null}
        </section>

        {/* Absensi Hari Ini */}
        <section className="soft-panel min-w-0 rounded-2xl p-5 lg:col-span-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Absensi Hari Ini
              </p>
              <p className="mt-1 font-display text-xl font-bold text-ink tabular-nums">
                {loading ? "—" : `${attendance.total_records} catatan`}
              </p>
              <p className="text-xs text-muted">
                {attendance.date ? formatShortDate(attendance.date) : "Hari ini"}
              </p>
            </div>
            <Badge tone={attendance.total_records > 0 ? "success" : "muted"}>
              Hadir {attendance.hadir_percent.toFixed(0)}%
            </Badge>
          </div>

          <div className="mt-3 h-[175px] w-full min-w-0">
            {nonZeroAttendance.length > 0 && mounted ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={nonZeroAttendance}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={74}
                    paddingAngle={2}
                  >
                    {nonZeroAttendance.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<AttendanceTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full flex-col items-center justify-center rounded-xl border border-dashed border-line bg-foam/40 text-center">
                <Icon
                  icon="solar:chart-2-bold-duotone"
                  width={32}
                  height={32}
                  className="text-muted/60"
                />
                <p className="mt-1.5 text-xs font-medium text-muted">
                  Belum ada data absensi hari ini
                </p>
              </div>
            )}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {attendanceSlices.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-xl border border-line bg-white px-2.5 py-2 text-xs"
              >
                <span className="flex items-center gap-1.5 font-medium text-ink">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />
                  {item.name}
                </span>
                <span className="font-semibold text-ink tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Bottom Row: Agenda & Aktivitas */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="soft-panel min-w-0 rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">
              Agenda & Pengumuman
            </h2>
            <Badge tone="sea">{agendas.length}</Badge>
          </div>
          {agendas.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-muted">
              Belum ada agenda atau pengumuman terbaru.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {agendas.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-ink">
                      {item.title}
                    </p>
                    <p className="text-xs text-muted">
                      Sasaran: {item.target_role || "Semua"}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {formatShortDate(item.date)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="soft-panel min-w-0 rounded-2xl p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-bold text-ink">
              Aktivitas Terbaru
            </h2>
            <Badge tone="muted">{activities.length}</Badge>
          </div>
          {activities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-line py-6 text-center text-xs text-muted">
              Belum ada aktivitas terbaru tercatat.
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {activities.map((item, idx) => (
                <li key={`${item.type || "act"}-${idx}`} className="flex items-start justify-between gap-3 py-2.5">
                  <div className="min-w-0 flex-1">
                    <p className="text-sm text-ink">{item.description}</p>
                    {item.type ? (
                      <span className="mt-0.5 inline-block text-[11px] font-medium uppercase tracking-wide text-muted">
                        {item.type}
                      </span>
                    ) : null}
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {formatDateTime(item.created_at)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
