"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { API_URL, api } from "@/lib/api";

type ReportKPIs = {
  avg_attendance_percent: number;
  attendance_delta_percent: number;
  avg_score: number;
  current_month_income: number;
  paid_rate_percent: number;
  students_need_attention_count: number;
};

type WeeklyAttendanceBar = {
  day: string;
  date: string;
  percent: number;
};

type SubjectAverageBar = {
  subject_id: string;
  subject_name: string;
  avg_score: number;
};

type SixMonthFinanceBar = {
  month_label: string;
  income: number;
  arrears: number;
};

type AttentionStudentItem = {
  student_id: string;
  full_name: string;
  class_name: string;
  attendance_percent: number;
  avg_score: number;
  reason: string;
};

type ReportResponse = {
  period?: string;
  kpis?: ReportKPIs;
  weekly_attendance?: WeeklyAttendanceBar[];
  subject_averages?: SubjectAverageBar[];
  finance_six_months?: SixMonthFinanceBar[];
  attention_students?: AttentionStudentItem[];
};

function formatRupiah(amount: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);
}

type ReportTab = "overview" | "attendance" | "academic" | "finance";

export function AdminReportsManager() {
  const [data, setData] = useState<ReportResponse>({});
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [activeTab, setActiveTab] = useState<ReportTab>("overview");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<ReportResponse>("/admin/reports");
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat laporan sekolah",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleExport() {
    setExporting(true);
    setError("");
    try {
      const section =
        activeTab === "attendance"
          ? "attendance"
          : activeTab === "academic"
            ? "academic"
            : activeTab === "finance"
              ? "finance"
              : "overview";
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const resp = await fetch(
        `${API_URL}/admin/reports/export?section=${encodeURIComponent(section)}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!resp.ok) {
        throw new Error("Gagal mengekspor laporan CSV");
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `laporan-${section}-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal ekspor laporan");
    } finally {
      setExporting(false);
    }
  }

  const kpis = data.kpis;
  const weekly = data.weekly_attendance ?? [];
  const subjects = data.subject_averages ?? [];
  const finance = data.finance_six_months ?? [];
  const attention = data.attention_students ?? [];

  const attentionColumns: Column<AttentionStudentItem>[] = [
    {
      key: "full_name",
      header: "Siswa",
      render: (row) => (
        <div>
          <p className="font-semibold text-ink">{row.full_name}</p>
          <p className="text-xs text-muted">{row.class_name || "-"}</p>
        </div>
      ),
    },
    {
      key: "attendance_percent",
      header: "Kehadiran",
      render: (row) => (
        <span className="font-medium text-ink">
          {Number(row.attendance_percent ?? 0).toFixed(1)}%
        </span>
      ),
    },
    {
      key: "avg_score",
      header: "Rata-rata Nilai",
      render: (row) => (
        <span className="font-medium text-ink">
          {Number(row.avg_score ?? 0).toFixed(1)}
        </span>
      ),
    },
    {
      key: "reason",
      header: "Catatan",
      render: (row) => <Badge tone="accent">{row.reason}</Badge>,
    },
  ];

  const attendanceColumns: Column<WeeklyAttendanceBar>[] = [
    {
      key: "day",
      header: "Hari",
      render: (row) => <span className="font-medium text-ink">{row.day}</span>,
    },
    {
      key: "date",
      header: "Tanggal",
      render: (row) => <span className="text-xs text-muted">{row.date}</span>,
    },
    {
      key: "percent",
      header: "Persentase Kehadiran",
      render: (row) => (
        <div className="flex items-center gap-3">
          <div className="h-2 w-32 overflow-hidden rounded-full bg-foam">
            <div
              className="h-full rounded-full bg-[#126AC8] hover:bg-[#0E56A3] text-white"
              style={{ width: `${Math.min(100, Math.max(0, row.percent))}%` }}
            />
          </div>
          <span className="text-xs font-semibold text-ink">
            {Number(row.percent ?? 0).toFixed(1)}%
          </span>
        </div>
      ),
    },
  ];

  const subjectColumns: Column<SubjectAverageBar>[] = [
    {
      key: "subject_name",
      header: "Mata Pelajaran",
      render: (row) => (
        <span className="font-medium text-ink">{row.subject_name}</span>
      ),
    },
    {
      key: "avg_score",
      header: "Rata-rata Nilai",
      render: (row) => (
        <Badge tone={row.avg_score >= 75 ? "success" : "accent"}>
          {Number(row.avg_score ?? 0).toFixed(1)}
        </Badge>
      ),
    },
  ];

  const financeColumns: Column<SixMonthFinanceBar>[] = [
    {
      key: "month_label",
      header: "Bulan",
      render: (row) => (
        <span className="font-medium text-ink">{row.month_label}</span>
      ),
    },
    {
      key: "income",
      header: "Pemasukan",
      render: (row) => (
        <span className="font-semibold text-success">
          {formatRupiah(row.income)}
        </span>
      ),
    },
    {
      key: "arrears",
      header: "Tunggakan",
      render: (row) => (
        <span className="font-semibold text-danger">
          {formatRupiah(row.arrears)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Laporan & Analitik Sekolah"
        description={
          data.period
            ? `Rekapitulasi kinerja akademik, kehadiran, dan keuangan · Periode ${data.period}`
            : "Tinjau rekapitulasi kehadiran, capaian nilai mata pelajaran, dan arus kas tagihan sekolah."
        }
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          {
            label: exporting ? "Mengekspor..." : "Ekspor CSV",
            icon: "solar:download-minimalistic-bold-duotone",
            disabled: exporting,
            onClick: () => void handleExport(),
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

      <div className="grid gap-4 sm:grid-cols-2 2xl:grid-cols-4">
        <StatCard
          label="Rata-rata Kehadiran"
          value={`${Number(kpis?.avg_attendance_percent ?? 0).toFixed(1)}%`}
          icon="solar:calendar-check-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Rata-rata Nilai"
          value={Number(kpis?.avg_score ?? 0).toFixed(1)}
          icon="solar:medal-ribbons-star-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Pemasukan Bulan Ini"
          value={formatRupiah(kpis?.current_month_income ?? 0)}
          hint={`Rasio lunas ${Number(kpis?.paid_rate_percent ?? 0).toFixed(1)}%`}
          icon="solar:wallet-money-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Siswa Perlu Perhatian"
          value={String(kpis?.students_need_attention_count ?? attention.length)}
          icon="solar:user-speak-rounded-bold-duotone"
          tone="ink"
        />
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: "overview", label: "Siswa Perlu Perhatian" },
          { id: "attendance", label: "Laporan Absensi" },
          { id: "academic", label: "Laporan Nilai" },
          { id: "finance", label: "Laporan Keuangan" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as ReportTab)}
            className={`rounded-xl px-4 py-2.5 text-xs font-semibold transition ${
              activeTab === tab.id
                ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "overview" ? (
        <DataTable<AttentionStudentItem>
          columns={attentionColumns}
          rows={attention}
          rowKey={(r) => r.student_id}
          loading={loading}
          emptyTitle="Tidak ada siswa dengan indikator risiko"
          emptyDescription="Seluruh siswa berada dalam ambang kehadiran dan nilai yang baik."
        />
      ) : null}

      {activeTab === "attendance" ? (
        <DataTable<WeeklyAttendanceBar>
          columns={attendanceColumns}
          rows={weekly}
          rowKey={(r) => r.date}
          loading={loading}
          emptyTitle="Belum ada data kehadiran mingguan"
          emptyDescription="Rekap harian akan tampil setelah sesi absensi berjalan."
        />
      ) : null}

      {activeTab === "academic" ? (
        <DataTable<SubjectAverageBar>
          columns={subjectColumns}
          rows={subjects}
          rowKey={(r) => r.subject_id}
          loading={loading}
          emptyTitle="Belum ada data nilai mata pelajaran"
          emptyDescription="Rata-rata nilai per mata pelajaran akan tampil setelah ujian atau tugas dinilai."
        />
      ) : null}

      {activeTab === "finance" ? (
        <DataTable<SixMonthFinanceBar>
          columns={financeColumns}
          rows={finance}
          rowKey={(r) => r.month_label}
          loading={loading}
          emptyTitle="Belum ada histori keuangan 6 bulan"
          emptyDescription="Rekap pemasukan dan tunggakan bulanan akan muncul di sini."
        />
      ) : null}
    </div>
  );
}
