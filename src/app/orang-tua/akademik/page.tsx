"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api, fetchChoices } from "@/lib/api";

type GradeRow = {
  id?: string;
  subject_name?: string;
  subject?: string;
  final_score?: number;
  score?: number;
  grade?: string;
};

type ParentDashboard = {
  stats?: {
    rata_rata_nilai?: number;
    rata_rata_kehadiran?: number;
  };
  children?: { full_name?: string; class_name?: string }[];
};

function scoreTone(score: number) {
  if (score >= 90) return "success" as const;
  if (score >= 80) return "sea" as const;
  if (score >= 70) return "accent" as const;
  return "danger" as const;
}

function letterGrade(score: number) {
  if (score >= 90) return "A";
  if (score >= 80) return "B";
  if (score >= 70) return "C";
  if (score >= 60) return "D";
  return "E";
}

export default function ParentAcademicPage() {
  const [grades, setGrades] = useState<GradeRow[]>([]);
  const [dash, setDash] = useState<ParentDashboard>({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const [gradeList, dashRes] = await Promise.all([
          fetchChoices<GradeRow>("/grades").catch(() => []),
          api<ParentDashboard>("/dashboard/orang-tua").catch(() => ({})),
        ]);
        if (!active) return;
        setGrades(gradeList);
        setDash(dashRes);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat informasi akademik");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const child = dash.children?.[0];
  const normalized = grades.map((g, i) => {
    const score = Number(g.final_score ?? g.score ?? 0);
    return {
      key: g.id || `${g.subject_name || g.subject || "mapel"}-${i}`,
      subject: g.subject_name || g.subject || `Mata Pelajaran ${i + 1}`,
      score,
      grade: g.grade || letterGrade(score),
    };
  });

  const best = normalized.length > 0
    ? normalized.reduce((a, b) => (b.score > a.score ? b : a), normalized[0])
    : null;
  const avgVal = dash.stats?.rata_rata_nilai ?? (
    normalized.length > 0
      ? Math.round((normalized.reduce((s, r) => s + r.score, 0) / normalized.length) * 10) / 10
      : 0
  );

  return (
    <div>
      <PageHeader
        title="Informasi Akademik"
        description={
          child?.full_name
            ? `Nilai dan perkembangan akademik ${child.full_name}${child.class_name ? ` (${child.class_name})` : ""}.`
            : "Nilai dan perkembangan akademik anak pada semester berjalan."
        }
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Kehadiran"
          value={`${dash.stats?.rata_rata_kehadiran ?? 0}%`}
          hint="Rata-rata semester"
          icon="solar:checklist-minimalistic-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Rata-rata Nilai"
          value={String(avgVal)}
          hint="Semua mata pelajaran"
          icon="solar:chart-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Nilai Tertinggi"
          value={best ? String(best.score) : "-"}
          hint={best ? best.subject : "Belum ada nilai"}
          icon="solar:medal-ribbons-star-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Mata Pelajaran"
          value={String(normalized.length)}
          hint="Semester berjalan"
          icon="solar:notebook-bookmark-bold-duotone"
          tone="ink"
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 lg:col-span-2">
          {loading ? (
            <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat nilai akademik...</div>
          ) : normalized.length === 0 ? (
            <EmptyHint title="Belum ada nilai" description="Nilai mata pelajaran akan tampil setelah diinput oleh guru." />
          ) : (
            <DataTable
              rowKey={(row) => row.key}
              columns={[
                { key: "subject", header: "Mata Pelajaran", render: (row) => <span className="inline-block min-w-[160px] font-medium">{row.subject}</span> },
                {
                  key: "score",
                  header: "Nilai",
                  render: (row) => (
                    <div className="flex min-w-40 items-center gap-3">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-sand">
                        <div className="h-full rounded-full bg-[#126AC8]" style={{ width: `${row.score}%` }} />
                      </div>
                      <span className="w-8 text-right font-semibold">{row.score}</span>
                    </div>
                  ),
                },
                {
                  key: "grade",
                  header: "Predikat",
                  render: (row) => <Badge tone={scoreTone(row.score)}>{row.grade}</Badge>,
                },
              ]}
              rows={normalized}
            />
          )}
        </div>

        <section className="soft-panel min-w-0 rounded-2xl p-6">
          <div className="flex items-center gap-3">
            <div className="rounded-2xl bg-accent/15 p-3 text-accent-deep">
              <Icon icon="solar:cup-star-bold-duotone" width={24} height={24} />
            </div>
            <div>
              <p className="text-sm text-muted">Rata-rata nilai</p>
              <p className="font-display text-2xl font-semibold text-ink">{avgVal}</p>
            </div>
          </div>
          <p className="mt-4 text-sm leading-relaxed text-muted">
            {best
              ? `Nilai terbaik saat ini pada mata pelajaran ${best.subject} (${best.score}).`
              : "Ringkasan akademik akan diperbarui otomatis seiring nilai masuk."}
          </p>
        </section>
      </div>
    </div>
  );
}
