"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { API_URL, api } from "@/lib/api";

type ReportSubjectItem = {
  subject_id?: string;
  subject_name: string;
  avg_assignment: number;
  avg_exam: number;
  final_score: number;
  letter_grade: string;
};

type ReportCardData = {
  id?: string;
  student_id?: string;
  student_name?: string;
  semester?: string;
  average_score?: number;
  letter_grade?: string;
  rank?: number;
  class_size?: number;
  items?: ReportSubjectItem[];
};

export function ReportCardView(_props?: { title?: string; description?: string; studentName?: string }) {
  const [report, setReport] = useState<ReportCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<ReportCardData | ReportCardData[]>("/report-cards");
      const current = Array.isArray(res) ? (res[0] ?? null) : res;
      if (current?.id) {
        try {
          const detail = await api<ReportCardData>(`/report-cards/${current.id}`);
          setReport({ ...current, ...detail });
        } catch {
          setReport(current);
        }
      } else {
        setReport(current);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat rapor");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDownloadPdf() {
    if (!report?.id) return;
    setDownloading(true);
    setError("");
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const resp = await fetch(`${API_URL}/report-cards/${report.id}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        throw new Error("Gagal mengunduh rapor");
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rapor-${report.semester || "semester"}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal mengunduh rapor");
    } finally {
      setDownloading(false);
    }
  }

  const items = report?.items ?? [];

  const columns: Column<ReportSubjectItem>[] = [
    {
      key: "subject_name",
      header: "Mata Pelajaran",
      render: (r) => (
        <span className="font-semibold text-ink">{r.subject_name}</span>
      ),
    },
    {
      key: "avg_assignment",
      header: "Rata-rata Tugas",
      render: (r) => (
        <span className="text-muted">
          {Number(r.avg_assignment ?? 0).toFixed(1)}
        </span>
      ),
    },
    {
      key: "avg_exam",
      header: "Rata-rata Ujian",
      render: (r) => (
        <span className="text-muted">{Number(r.avg_exam ?? 0).toFixed(1)}</span>
      ),
    },
    {
      key: "final_score",
      header: "Nilai Akhir",
      render: (r) => (
        <span className="font-semibold text-ink">
          {Number(r.final_score ?? 0).toFixed(1)}
        </span>
      ),
    },
    {
      key: "letter_grade",
      header: "Predikat",
      render: (r) => <Badge tone="sea">{r.letter_grade || "-"}</Badge>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rapor Akademik"
        description={
          report?.semester
            ? `Rekapitulasi nilai semester ${report.semester}`
            : "Tinjau capaian nilai tugas, ujian, rata-rata, dan peringkat kelas Anda."
        }
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          ...(report?.id
            ? [
                {
                  label: downloading ? "Mengunduh..." : "Unduh Rapor",
                  icon: "solar:download-minimalistic-bold-duotone",
                  disabled: downloading,
                  onClick: () => void handleDownloadPdf(),
                },
              ]
            : []),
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

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Rata-rata Keseluruhan"
          value={Number(report?.average_score ?? 0).toFixed(2)}
          icon="solar:medal-ribbons-star-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Huruf Mutu"
          value={report?.letter_grade || "-"}
          icon="solar:award-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Peringkat Kelas"
          value={
            report?.rank
              ? `${report.rank}${report.class_size ? ` / ${report.class_size}` : ""}`
              : "-"
          }
          icon="solar:cup-star-bold-duotone"
          tone="success"
        />
      </div>

      {!loading && items.length === 0 ? (
        <EmptyHint
          title="Rincian nilai rapor belum tersedia"
          description="Nilai mata pelajaran akan tampil setelah rekap nilai semester diproses."
        />
      ) : (
        <DataTable<ReportSubjectItem>
          columns={columns}
          rows={items}
          rowKey={(r) => r.subject_id || r.subject_name}
          loading={loading}
        />
      )}

      {report?.id ? (
        <div className="flex justify-end">
          <Button
            disabled={downloading}
            onClick={() => void handleDownloadPdf()}
          >
            <Icon
              icon="solar:file-download-bold-duotone"
              width={18}
              height={18}
            />
            {downloading ? "Mengunduh Rapor..." : "Unduh Dokumen Rapor"}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
