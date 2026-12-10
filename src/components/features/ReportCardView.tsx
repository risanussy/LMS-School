"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { DataTable } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { API_URL, api, fetchChoices } from "@/lib/api";

type ReportCardSummary = {
  id: string;
  student_name?: string;
  semester?: string;
  class_name?: string;
  average_score?: number;
  status?: string;
};

type SubjectRow = {
  subject_name?: string;
  subject?: string;
  teacher_name?: string;
  teacher?: string;
  knowledge_score?: number;
  skill_score?: number;
  final_score?: number;
  grade?: string;
};

type Props = {
  title: string;
  description: string;
  studentName: string;
};

export function ReportCardView({ title, description, studentName }: Props) {
  const [cards, setCards] = useState<ReportCardSummary[]>([]);
  const [subjects, setSubjects] = useState<SubjectRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const list = await fetchChoices<ReportCardSummary>("/report-cards");
        if (!active) return;
        setCards(list);
        if (list.length > 0) {
          const detail = await api<{ subjects?: SubjectRow[]; items?: SubjectRow[] }>(`/report-cards/${list[0].id}`).catch(
            (): { subjects?: SubjectRow[]; items?: SubjectRow[] } => ({ subjects: [] }),
          );
          if (!active) return;
          setSubjects(detail.subjects || detail.items || []);
        }
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat rapor");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const current = cards[0];
  const avg =
    current?.average_score !== undefined
      ? String(current.average_score)
      : subjects.length > 0
        ? (subjects.reduce((s, r) => s + Number(r.final_score ?? 0), 0) / subjects.length).toFixed(1)
        : "-";

  async function handleDownloadPdf() {
    if (!current) return;
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const res = await fetch(`${API_URL}/report-cards/${current.id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!res.ok) throw new Error("Gagal mengunduh PDF rapor");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      window.open(url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh PDF rapor");
    }
  }

  return (
    <>
      <PageHeader
        title={title}
        description={description}
        actions={[
          {
            label: "Download PDF",
            icon: "solar:download-minimalistic-bold-duotone",
            variant: "accent",
            onClick: handleDownloadPdf,
            disabled: !current,
          },
          {
            label: "Cetak",
            icon: "solar:printer-bold-duotone",
            variant: "secondary",
            onClick: () => window.print(),
          },
        ]}
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <section className="soft-panel rounded-2xl bg-gradient-to-r from-sea/10 to-accent/10 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="rounded-2xl bg-surface p-3 text-sea">
              <Icon icon="solar:diploma-bold-duotone" width={32} height={32} />
            </div>
            <div>
              <p className="text-xs uppercase tracking-wide text-muted">
                Rapor Digital · {current?.semester || "Semester Berjalan"}
              </p>
              <h2 className="font-display text-2xl font-semibold text-ink">
                {current?.student_name || studentName}
              </h2>
              <p className="text-sm text-muted">{current?.class_name || "Kelas aktif"}</p>
            </div>
          </div>
          <Badge tone={current ? "success" : "muted"}>{current?.status || (current ? "Sudah Terbit" : "Belum Terbit")}</Badge>
        </div>
      </section>

      <section className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <StatCard label="Rata-rata Nilai" value={avg} hint="Semua mata pelajaran" icon="solar:chart-bold-duotone" tone="sea" />
        <StatCard label="Jumlah Rapor" value={String(cards.length)} hint="Tersedia di sistem" icon="solar:diploma-bold-duotone" tone="accent" />
        <StatCard label="Mata Pelajaran" value={String(subjects.length)} hint="Tercatat di rapor" icon="solar:book-2-bold-duotone" tone="ink" />
      </section>

      <h2 className="mb-3 mt-8 font-display text-xl font-semibold text-ink">Nilai Mata Pelajaran</h2>
      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat detail rapor...</div>
      ) : subjects.length === 0 ? (
        <EmptyHint title="Belum ada rapor terbit" description="Detail nilai rapor akan tampil setelah rapor diterbitkan sekolah." />
      ) : (
        <DataTable<SubjectRow>
          rows={subjects}
          rowKey={(r) => `${r.subject_name || r.subject || "mapel"}-${r.teacher_name || r.teacher || ""}`}
          columns={[
            {
              key: "subject",
              header: "Mata Pelajaran",
              render: (r) => (
                <div>
                  <p className="font-medium">{r.subject_name || r.subject || "-"}</p>
                  <p className="text-xs text-muted">{r.teacher_name || r.teacher || "-"}</p>
                </div>
              ),
            },
            { key: "knowledge", header: "Pengetahuan", render: (r) => r.knowledge_score ?? "-" },
            { key: "skill", header: "Keterampilan", render: (r) => r.skill_score ?? "-" },
            { key: "final", header: "Nilai Akhir", render: (r) => <span className="font-semibold">{r.final_score ?? "-"}</span> },
            { key: "grade", header: "Predikat", render: (r) => <Badge tone="sea">{r.grade || "-"}</Badge> },
          ]}
        />
      )}
    </>
  );
}
