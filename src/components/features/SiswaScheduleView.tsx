"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type ScheduleItem = {
  id?: string;
  day?: string;
  day_of_week?: string | number;
  start_time?: string;
  end_time?: string;
  subject_name?: string;
  teacher_name?: string;
  class_name?: string;
  room?: string;
};

type ScheduleResponse = {
  count?: number;
  schedules?: ScheduleItem[];
};

const DAY_ORDER = [
  "Senin",
  "Selasa",
  "Rabu",
  "Kamis",
  "Jumat",
  "Sabtu",
  "Minggu",
];

function normalizeDay(item: ScheduleItem): string {
  const raw = item.day ?? item.day_of_week;
  if (typeof raw === "number" && raw >= 1 && raw <= 7) {
    return DAY_ORDER[raw - 1];
  }
  const s = String(raw ?? "").trim().toLowerCase();
  if (s === "1" || s === "monday" || s === "senin") return "Senin";
  if (s === "2" || s === "tuesday" || s === "selasa") return "Selasa";
  if (s === "3" || s === "wednesday" || s === "rabu") return "Rabu";
  if (s === "4" || s === "thursday" || s === "kamis") return "Kamis";
  if (s === "5" || s === "friday" || s === "jumat" || s === "jum'at")
    return "Jumat";
  if (s === "6" || s === "saturday" || s === "sabtu") return "Sabtu";
  if (s === "7" || s === "0" || s === "sunday" || s === "minggu")
    return "Minggu";
  return raw ? String(raw) : "-";
}

function dayRank(day: string): number {
  const idx = DAY_ORDER.indexOf(day);
  return idx === -1 ? 99 : idx;
}

function fmtTime(t?: string): string {
  if (!t) return "-";
  return t.length >= 5 ? t.slice(0, 5) : t;
}

export function SiswaScheduleView() {
  const [items, setItems] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [dayFilter, setDayFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<ScheduleResponse | ScheduleItem[]>("/schedules");
      const list = Array.isArray(res) ? res : (res?.schedules ?? []);
      setItems(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat jadwal pelajaran.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(() => {
    return [...items].sort((a, b) => {
      const dr = dayRank(normalizeDay(a)) - dayRank(normalizeDay(b));
      if (dr !== 0) return dr;
      return (a.start_time || "").localeCompare(b.start_time || "");
    });
  }, [items]);

  const availableDays = useMemo(() => {
    const set = new Set(sorted.map(normalizeDay).filter((d) => d !== "-"));
    return Array.from(set).sort((a, b) => dayRank(a) - dayRank(b));
  }, [sorted]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sorted.filter((item) => {
      const day = normalizeDay(item);
      if (dayFilter !== "all" && day !== dayFilter) return false;
      if (!q) return true;
      return (
        day.toLowerCase().includes(q) ||
        (item.subject_name || "").toLowerCase().includes(q) ||
        (item.teacher_name || "").toLowerCase().includes(q) ||
        (item.class_name || "").toLowerCase().includes(q) ||
        (item.room || "").toLowerCase().includes(q)
      );
    });
  }, [sorted, search, dayFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * limit, safePage * limit),
    [filtered, safePage, limit],
  );

  const uniqueSubjects = useMemo(
    () =>
      new Set(
        items.map((i) => (i.subject_name || "").trim()).filter(Boolean),
      ).size,
    [items],
  );

  const columns: Column<ScheduleItem>[] = useMemo(
    () => [
      {
        key: "day",
        header: "Hari",
        render: (r) => <Badge tone="sea">{normalizeDay(r)}</Badge>,
      },
      {
        key: "time",
        header: "Waktu",
        render: (r) => (
          <span className="font-medium text-ink tabular-nums">
            {fmtTime(r.start_time)} – {fmtTime(r.end_time)}
          </span>
        ),
      },
      {
        key: "subject_name",
        header: "Mata Pelajaran",
        render: (r) => (
          <div>
            <p className="font-semibold text-ink">{r.subject_name || "-"}</p>
            {r.class_name ? (
              <p className="text-xs text-muted">{r.class_name}</p>
            ) : null}
          </div>
        ),
      },
      {
        key: "teacher_name",
        header: "Guru",
        render: (r) => (
          <span className="text-sm text-ink">{r.teacher_name || "-"}</span>
        ),
      },
      {
        key: "room",
        header: "Ruangan",
        render: (r) => <Badge tone="muted">{r.room || "-"}</Badge>,
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Jadwal Pelajaran"
        description="Daftar jadwal kelas mingguan lengkap dengan guru pengampu dan ruangan."
        actions={[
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

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Total Sesi"
          value={String(items.length)}
          hint="Jadwal aktif saat ini"
          icon="solar:calendar-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Hari Aktif"
          value={String(availableDays.length)}
          hint="Hari dengan jam belajar"
          icon="solar:clock-circle-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Mata Pelajaran"
          value={String(uniqueSubjects)}
          hint="Mapel terjadwal"
          icon="solar:book-2-bold-duotone"
          tone="success"
        />
      </div>

      <PaginatedTable
        columns={columns}
        rows={pagedRows}
        rowKey={(r) =>
          r.id ||
          `${normalizeDay(r)}-${r.start_time || ""}-${r.subject_name || ""}`
        }
        loading={loading}
        emptyTitle="Belum ada jadwal pelajaran"
        emptyDescription="Jadwal pelajaran akan tampil setelah admin mengatur jadwal untuk kelas Anda."
        search={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
          placeholder: "Cari mata pelajaran, guru, atau ruangan...",
        }}
        toolbarExtra={
          <select
            value={dayFilter}
            onChange={(e) => {
              setDayFilter(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sea"
          >
            <option value="all">Semua Hari</option>
            {(availableDays.length > 0 ? availableDays : DAY_ORDER).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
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
