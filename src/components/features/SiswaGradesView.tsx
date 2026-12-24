"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import type { Column } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type GradeItem = {
  id: string;
  student_id?: string;
  student_name?: string;
  class_name?: string;
  subject_id?: string;
  subject_name?: string;
  semester?: string;
  avg_assignment?: number;
  avg_exam?: number;
  final_score?: number;
  letter_grade?: string;
  updated_at?: string;
};

type GradesResponse = {
  count?: number;
  grades?: GradeItem[];
};

function fmtScore(val?: number): string {
  if (typeof val !== "number" || !Number.isFinite(val)) return "-";
  return Number.isInteger(val) ? String(val) : val.toFixed(1);
}

function fmtDate(raw?: string): string {
  if (!raw) return "-";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(d);
}

function letterTone(
  raw?: string,
): "sea" | "accent" | "success" | "danger" | "muted" {
  const g = (raw || "").trim().toUpperCase();
  if (g.startsWith("A")) return "success";
  if (g.startsWith("B")) return "sea";
  if (g.startsWith("C")) return "accent";
  if (g.startsWith("D") || g.startsWith("E")) return "danger";
  return "muted";
}

export function SiswaGradesView() {
  const [items, setItems] = useState<GradeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [semesterFilter, setSemesterFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<GradesResponse | GradeItem[]>("/grades");
      const list = Array.isArray(res) ? res : (res?.grades ?? []);
      setItems(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar nilai.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const semesters = useMemo(() => {
    const vals = items
      .map((i) => (i.semester || "").trim())
      .filter(Boolean);
    return Array.from(new Set(vals)).sort();
  }, [items]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((item) => {
      if (
        semesterFilter !== "all" &&
        (item.semester || "").trim() !== semesterFilter
      ) {
        return false;
      }
      if (!q) return true;
      return (
        (item.subject_name || "").toLowerCase().includes(q) ||
        (item.semester || "").toLowerCase().includes(q) ||
        (item.letter_grade || "").toLowerCase().includes(q) ||
        (item.class_name || "").toLowerCase().includes(q)
      );
    });
  }, [items, search, semesterFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / limit));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pagedRows = useMemo(
    () => filtered.slice((safePage - 1) * limit, safePage * limit),
    [filtered, safePage, limit],
  );

  const stats = useMemo(() => {
    const scores = filtered
      .map((i) => i.final_score)
      .filter((v): v is number => typeof v === "number" && Number.isFinite(v));
    const avg =
      scores.length > 0
        ? scores.reduce((a, b) => a + b, 0) / scores.length
        : 0;
    const max = scores.length > 0 ? Math.max(...scores) : 0;
    const countA = filtered.filter((i) =>
      (i.letter_grade || "").trim().toUpperCase().startsWith("A"),
    ).length;
    return { avg, max, countA, hasScores: scores.length > 0 };
  }, [filtered]);

  const columns: Column<GradeItem>[] = useMemo(
    () => [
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
        key: "semester",
        header: "Semester",
        render: (r) => <Badge tone="muted">{r.semester || "-"}</Badge>,
      },
      {
        key: "avg_assignment",
        header: "Rata-rata Tugas",
        render: (r) => (
          <span className="text-sm text-ink tabular-nums">
            {fmtScore(r.avg_assignment)}
          </span>
        ),
      },
      {
        key: "avg_exam",
        header: "Rata-rata Ujian",
        render: (r) => (
          <span className="text-sm text-ink tabular-nums">
            {fmtScore(r.avg_exam)}
          </span>
        ),
      },
      {
        key: "final_score",
        header: "Nilai Akhir",
        render: (r) => (
          <span className="font-display text-base font-semibold text-ink tabular-nums">
            {fmtScore(r.final_score)}
          </span>
        ),
      },
      {
        key: "letter_grade",
        header: "Predikat",
        render: (r) => (
          <Badge tone={letterTone(r.letter_grade)}>
            {r.letter_grade || "-"}
          </Badge>
        ),
      },
      {
        key: "updated_at",
        header: "Diperbarui",
        render: (r) => (
          <span className="text-xs text-muted">{fmtDate(r.updated_at)}</span>
        ),
      },
    ],
    [],
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Nilai"
        description="Ringkasan nilai tugas, ujian, nilai akhir, dan predikat per mata pelajaran."
        actions={[
          {
            label: "Lihat Rapor",
            href: "/siswa/rapor",
            icon: "solar:document-text-bold-duotone",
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
          label="Mata Pelajaran"
          value={String(filtered.length)}
          hint="Nilai tercatat"
          icon="solar:book-2-bold-duotone"
          tone="ink"
        />
        <StatCard
          label="Rata-rata Akhir"
          value={stats.hasScores ? fmtScore(stats.avg) : "-"}
          hint="Dari nilai tampil"
          icon="solar:chart-square-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Nilai Tertinggi"
          value={stats.hasScores ? fmtScore(stats.max) : "-"}
          hint="Skor terbaik"
          icon="solar:medal-star-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Predikat A"
          value={String(stats.countA)}
          hint="Mata pelajaran unggul"
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
      </div>

      <PaginatedTable
        columns={columns}
        rows={pagedRows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada nilai tercatat"
        emptyDescription="Nilai tugas dan ujian akan tampil di sini setelah guru memasukkan penilaian."
        search={{
          value: search,
          onChange: (val) => {
            setSearch(val);
            setPage(1);
          },
          placeholder: "Cari mata pelajaran, semester, atau predikat...",
        }}
        toolbarExtra={
          semesters.length > 0 ? (
            <select
              value={semesterFilter}
              onChange={(e) => {
                setSemesterFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-sea"
            >
              <option value="all">Semua Semester</option>
              {semesters.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          ) : undefined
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
