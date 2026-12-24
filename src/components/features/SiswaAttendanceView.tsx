"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type SummaryBucket = {
  count?: number;
  percentage?: number;
};

type AttendanceRecord = {
  id: string;
  date?: string;
  status?: string;
  notes?: string;
  note?: string;
  check_in_time?: string;
};

type SiswaAttendanceResponse = {
  semester?: string;
  total_effective_days?: number;
  summary?: {
    hadir?: SummaryBucket;
    terlambat?: SummaryBucket;
    izin?: SummaryBucket;
    sakit?: SummaryBucket;
    alpa?: SummaryBucket;
  };
  records?: AttendanceRecord[];
};

function fmtPct(val?: number): string {
  const num = Number(val ?? 0);
  if (!Number.isFinite(num)) return "0";
  return Number.isInteger(num) ? String(num) : num.toFixed(1);
}

function fmtDate(raw?: string): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(d);
}

function statusMeta(raw?: string): {
  label: string;
  tone: "sea" | "accent" | "success" | "danger" | "muted";
} {
  const s = (raw || "").toLowerCase();
  if (s === "hadir") return { label: "Hadir", tone: "success" };
  if (s === "terlambat") return { label: "Terlambat", tone: "accent" };
  if (s === "izin") return { label: "Izin", tone: "sea" };
  if (s === "sakit") return { label: "Sakit", tone: "sea" };
  if (s === "alpa" || s === "alpha") return { label: "Alpa", tone: "danger" };
  return { label: raw || "-", tone: "muted" };
}

export function SiswaAttendanceView() {
  const [data, setData] = useState<SiswaAttendanceResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<SiswaAttendanceResponse>("/siswa/absensi");
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat rekap absensi.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sortedRecords = useMemo(() => {
    const list = [...(data?.records ?? [])];
    list.sort((a, b) => {
      const ta = new Date(a.date || 0).getTime();
      const tb = new Date(b.date || 0).getTime();
      return tb - ta;
    });
    return list;
  }, [data]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sortedRecords.filter((r) => {
      const st = (r.status || "").toLowerCase();
      if (statusFilter !== "all" && st !== statusFilter) return false;
      if (!q) return true;
      return (
        fmtDate(r.date).toLowerCase().includes(q) ||
        (r.date || "").toLowerCase().includes(q) ||
        st.includes(q) ||
        (r.notes || r.note || "").toLowerCase().includes(q)
      );
    });
  }, [sortedRecords, search, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * limit, safePage * limit),
    [filtered, safePage, limit],
  );

  const columns: Column<AttendanceRecord>[] = useMemo(
    () => [
      {
        key: "date",
        header: "Tanggal",
        render: (r) => (
          <div>
            <p className="font-medium text-ink">{fmtDate(r.date)}</p>
            {r.check_in_time ? (
              <p className="text-xs text-muted">Masuk: {r.check_in_time}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (r) => {
          const meta = statusMeta(r.status);
          return <Badge tone={meta.tone}>{meta.label}</Badge>;
        },
      },
      {
        key: "note",
        header: "Keterangan",
        render: (r) => (
          <span className="text-sm text-muted">
            {r.notes || r.note || "-"}
          </span>
        ),
      },
    ],
    [],
  );

  const summary = data?.summary;
  const absenCount =
    (summary?.izin?.count ?? 0) +
    (summary?.sakit?.count ?? 0) +
    (summary?.alpa?.count ?? 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rekap Absensi"
        description={`Riwayat kehadiran pribadi${data?.semester ? ` · ${data.semester}` : ""}.`}
        actions={[
          {
            label: "Absensi QR",
            href: "/siswa/absensi-qr",
            icon: "solar:qr-code-bold-duotone",
            variant: "secondary",
          },
          {
            label: loading ? "Memuat..." : "Muat Ulang",
            icon: "solar:refresh-bold",
            variant: "primary",
            onClick: () => void load(),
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
          label="Hari Efektif"
          value={String(data?.total_effective_days ?? 0)}
          hint={data?.semester || "Semester berjalan"}
          icon="solar:calendar-bold-duotone"
          tone="ink"
        />
        <StatCard
          label="Hadir"
          value={String(summary?.hadir?.count ?? 0)}
          hint={`${fmtPct(summary?.hadir?.percentage)}% tepat waktu`}
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Terlambat"
          value={String(summary?.terlambat?.count ?? 0)}
          hint={`${fmtPct(summary?.terlambat?.percentage)}% dari hari efektif`}
          icon="solar:clock-circle-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Izin / Sakit / Alpa"
          value={String(absenCount)}
          hint={`Izin ${summary?.izin?.count ?? 0} · Sakit ${summary?.sakit?.count ?? 0} · Alpa ${summary?.alpa?.count ?? 0}`}
          icon="solar:info-circle-bold-duotone"
          tone="sea"
        />
      </div>

      <PaginatedTable
        columns={columns}
        rows={pagedRows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada catatan absensi"
        emptyDescription="Riwayat kehadiran akan muncul otomatis setelah presensi dicatat."
        search={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
          placeholder: "Cari tanggal, status, atau keterangan...",
        }}
        toolbarExtra={
          <select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sea"
          >
            <option value="all">Semua Status</option>
            <option value="hadir">Hadir</option>
            <option value="terlambat">Terlambat</option>
            <option value="izin">Izin</option>
            <option value="sakit">Sakit</option>
            <option value="alpa">Alpa</option>
          </select>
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
