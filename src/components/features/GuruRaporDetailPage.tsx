"use client";

import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api } from "@/lib/api";

type ReportSubjectItem = {
  subject_id?: string;
  subject_name: string;
  avg_assignment?: number;
  avg_exam?: number;
  final_score?: number;
  letter_grade?: string;
};

type ReportCardSummary = {
  student_id: string;
  student_name: string;
  class_name?: string;
  semester?: string;
  subjects_count?: number;
  average_score?: number;
  letter_grade?: string;
  rank?: number;
  class_size?: number;
  items?: ReportSubjectItem[];
};

export function GuruRaporDetailPage() {
  const params = useParams<{ id?: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();

  const studentId =
    typeof params?.id === "string" ? decodeURIComponent(params.id) : "";
  const semesterParam = searchParams.get("semester") || "Ganjil";

  const [report, setReport] = useState<ReportCardSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    if (!studentId) return;
    setLoading(true);
    setError("");
    try {
      const semQuery = semesterParam
        ? `?semester=${encodeURIComponent(semesterParam)}`
        : "";
      const detail = await api<ReportCardSummary>(
        `/report-cards/${studentId}${semQuery}`,
      );
      setReport(detail);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat detail rapor siswa",
      );
    } finally {
      setLoading(false);
    }
  }, [studentId, semesterParam]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDownload() {
    if (!studentId) return;
    setDownloading(true);
    setError("");
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const sem = report?.semester || semesterParam;
      const semQuery = sem ? `?semester=${encodeURIComponent(sem)}` : "";
      const resp = await fetch(
        `${API_URL}/report-cards/${studentId}/pdf${semQuery}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!resp.ok) throw new Error("Gagal mengunduh dokumen rapor");
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      const safeName = (report?.student_name || "siswa")
        .toLowerCase()
        .replace(/\s+/g, "-");
      a.download = `rapor-${safeName}-${(sem || "semester").toLowerCase()}.html`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mengunduh dokumen rapor",
      );
    } finally {
      setDownloading(false);
    }
  }

  const avg = Number(report?.average_score ?? 0);

  return (
    <section className="space-y-6">
      <PageHeader
        title={
          report
            ? `Rapor ${report.student_name}`
            : "Detail Rapor Siswa"
        }
        description={
          report
            ? `Semester ${report.semester || semesterParam}${report.class_name ? ` · Kelas ${report.class_name}` : ""}`
            : "Rincian nilai tugas, ujian, nilai akhir, dan predikat per mata pelajaran."
        }
        actions={[
          {
            label: downloading ? "Mengunduh..." : "Unduh Rapor",
            icon: "solar:file-download-bold-duotone",
            variant: "primary",
            onClick: () => void handleDownload(),
          },
          {
            label: "Kembali ke Rekap",
            icon: "solar:arrow-left-bold-duotone",
            variant: "secondary",
            onClick: () => router.push("/guru/rapor"),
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
        <div className="soft-panel h-64 animate-pulse rounded-2xl bg-white/70" />
      ) : !report ? null : (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Rata-rata Rapor</p>
              <p className="mt-2 font-display text-3xl font-bold text-[#126AC8]">
                {avg.toFixed(2)}
              </p>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Predikat</p>
              <div className="mt-2">
                <Badge tone={avg >= 75 ? "success" : "accent"}>
                  {report.letter_grade || "-"}
                </Badge>
              </div>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Jumlah Mapel</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {report.subjects_count ?? report.items?.length ?? 0}
              </p>
            </div>
            <div className="soft-panel rounded-2xl p-5">
              <p className="text-xs font-medium text-muted">Peringkat Kelas</p>
              <p className="mt-2 font-display text-3xl font-bold text-ink">
                {report.rank
                  ? `${report.rank}${report.class_size ? ` / ${report.class_size}` : ""}`
                  : "-"}
              </p>
            </div>
          </div>

          <DataTable<ReportSubjectItem>
            rows={report.items ?? []}
            rowKey={(r) => r.subject_id || r.subject_name}
            emptyTitle="Belum ada rincian mata pelajaran"
            columns={[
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
                render: (r) => Number(r.avg_assignment ?? 0).toFixed(1),
              },
              {
                key: "avg_exam",
                header: "Rata-rata Ujian",
                render: (r) => Number(r.avg_exam ?? 0).toFixed(1),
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
            ]}
          />
        </div>
      )}
    </section>
  );
}
