"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type AttendanceSummary = {
  date?: string;
  total_records?: number;
  hadir_count?: number;
  hadir_percent?: number;
  izin_count?: number;
  izin_percent?: number;
  sakit_count?: number;
  sakit_percent?: number;
  alpa_count?: number;
  alpa_percent?: number;
};

type ClassAttendanceRow = {
  class_id: string;
  class_name?: string;
  homeroom_teacher_name?: string;
  total_students?: number;
  hadir_count?: number;
  izin_count?: number;
  sakit_count?: number;
  alpa_count?: number;
  attendance_percent?: number;
};

type AdminAttendanceResponse = {
  date?: string;
  summary?: AttendanceSummary;
  per_classes?: ClassAttendanceRow[];
};

function fmtPct(val?: number): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

function fmtDateLabel(raw?: string): string {
  if (!raw) return "-";
  const d = new Date(raw.length === 10 ? `${raw}T00:00:00` : raw);
  if (Number.isNaN(d.getTime())) return raw;
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

export function AdminAttendanceMonitor() {
  const [data, setData] = useState<AdminAttendanceResponse | null>(null);
  const [selectedDate, setSelectedDate] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async (dateFilter: string) => {
    setLoading(true);
    setError("");
    try {
      const qs = dateFilter ? `?date=${encodeURIComponent(dateFilter)}` : "";
      const res = await api<AdminAttendanceResponse>(`/admin/attendances${qs}`);
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat monitoring absensi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(selectedDate);
  }, [load, selectedDate]);

  const rows = useMemo(() => data?.per_classes ?? [], [data]);
  const summary = data?.summary;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (r) =>
        (r.class_name || "").toLowerCase().includes(q) ||
        (r.homeroom_teacher_name || "").toLowerCase().includes(q),
    );
  }, [rows, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * limit, safePage * limit),
    [filtered, safePage, limit],
  );

  const columns: Column<ClassAttendanceRow>[] = useMemo(
    () => [
      {
        key: "class_name",
        header: "Kelas",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.class_name || "-"}</p>
            <p className="text-xs text-muted">
              {r.total_students ?? 0} siswa terdaftar
            </p>
          </div>
        ),
      },
      {
        key: "homeroom_teacher_name",
        header: "Wali Kelas",
        render: (r) => (
          <span className="text-sm text-ink">
            {r.homeroom_teacher_name || "-"}
          </span>
        ),
      },
      {
        key: "hadir_count",
        header: "Hadir",
        render: (r) => (
          <span className="font-semibold text-success tabular-nums">
            {r.hadir_count ?? 0}
          </span>
        ),
      },
      {
        key: "izin_count",
        header: "Izin",
        render: (r) => (
          <span className="font-medium text-sea tabular-nums">
            {r.izin_count ?? 0}
          </span>
        ),
      },
      {
        key: "sakit_count",
        header: "Sakit",
        render: (r) => (
          <span className="font-medium text-accent-deep tabular-nums">
            {r.sakit_count ?? 0}
          </span>
        ),
      },
      {
        key: "alpa_count",
        header: "Alpa",
        render: (r) => (
          <span className="font-medium text-danger tabular-nums">
            {r.alpa_count ?? 0}
          </span>
        ),
      },
      {
        key: "attendance_percent",
        header: "Kehadiran",
        render: (r) => {
          const recorded =
            (r.hadir_count ?? 0) +
            (r.izin_count ?? 0) +
            (r.sakit_count ?? 0) +
            (r.alpa_count ?? 0);
          if (recorded === 0) {
            return <Badge tone="muted">Belum tercatat</Badge>;
          }
          const pct = Number(r.attendance_percent ?? 0);
          const tone = pct >= 90 ? "success" : pct >= 75 ? "accent" : "danger";
          return <Badge tone={tone}>{fmtPct(pct)}%</Badge>;
        },
      },
    ],
    [],
  );

  const activeDateLabel = fmtDateLabel(selectedDate || data?.date);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Monitoring Absensi"
        description={`Rekap kehadiran harian seluruh kelas (${activeDateLabel}).`}
        actions={[
          {
            label: "Absensi QR",
            href: "/admin/absensi-qr",
            icon: "solar:qr-code-bold-duotone",
            variant: "secondary",
          },
          {
            label: loading ? "Memuat..." : "Muat Ulang",
            icon: "solar:refresh-bold",
            variant: "primary",
            onClick: () => void load(selectedDate),
            disabled: loading,
          },
        ]}
      />

      {error ? (
        <div className="rounded-2xl border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Catatan"
          value={String(summary?.total_records ?? 0)}
          hint={`${rows.length} kelas terpantau`}
          icon="solar:clipboard-list-bold-duotone"
          tone="ink"
        />
        <StatCard
          label="Hadir"
          value={String(summary?.hadir_count ?? 0)}
          hint={`${fmtPct(summary?.hadir_percent)}% dari catatan`}
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Izin & Sakit"
          value={String((summary?.izin_count ?? 0) + (summary?.sakit_count ?? 0))}
          hint={`Izin ${summary?.izin_count ?? 0} · Sakit ${summary?.sakit_count ?? 0}`}
          icon="solar:document-text-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Alpa"
          value={String(summary?.alpa_count ?? 0)}
          hint={`${fmtPct(summary?.alpa_percent)}% tanpa keterangan`}
          icon="solar:close-circle-bold-duotone"
          tone="sea"
        />
      </div>

      <PaginatedTable
        columns={columns}
        rows={pagedRows}
        rowKey={(r) => r.class_id || r.class_name || ""}
        loading={loading}
        emptyTitle="Belum ada data absensi kelas"
        emptyDescription="Data kehadiran per kelas akan tampil setelah guru atau admin mencatat absensi."
        search={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
          placeholder: "Cari nama kelas atau wali kelas...",
        }}
        toolbarExtra={
          <div className="flex items-center gap-2">
            <label
              htmlFor="admin-att-date"
              className="text-xs font-medium text-muted"
            >
              Tanggal
            </label>
            <input
              id="admin-att-date"
              type="date"
              value={selectedDate || data?.date || ""}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sea"
            />
            {selectedDate ? (
              <button
                type="button"
                onClick={() => {
                  setSelectedDate("");
                  setPage(1);
                }}
                className="rounded-xl border border-line bg-white px-2.5 py-2 text-xs font-medium text-muted hover:bg-foam hover:text-ink"
              >
                Reset
              </button>
            ) : null}
          </div>
        }
        pagination={{
          page: safePage,
          limit,
          total: filtered.length,
          onPageChange: setPage,
          onLimitChange: (next) => {
            setLimit(next);
            setPage(1);
          },
        }}
      />
    </div>
  );
}
