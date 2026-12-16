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
  class_name?: string;
  semester?: string;
  average_score?: number;
  letter_grade?: string;
  rank?: number;
  class_size?: number;
  items?: ReportSubjectItem[];
};

export function ReportCardView(_props?: {
  title?: string;
  description?: string;
  studentName?: string;
}) {
  const [cards, setCards] = useState<ReportCardData[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [report, setReport] = useState<ReportCardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<
        { report_cards?: ReportCardData[] } | ReportCardData[] | ReportCardData
      >("/report-cards");

      let list: ReportCardData[] = [];
      if (Array.isArray(res)) {
        list = res;
      } else if (res && typeof res === "object" && "report_cards" in res) {
        list = Array.isArray(res.report_cards) ? res.report_cards : [];
      } else if (res && typeof res === "object") {
        list = [res as ReportCardData];
      }

      setCards(list);
      const current = list[selectedIdx] ?? list[0] ?? null;
      const targetId = current?.id || current?.student_id;

      if (current && targetId) {
        try {
          const semQuery = current.semester
            ? `?semester=${encodeURIComponent(current.semester)}`
            : "";
          const detail = await api<ReportCardData>(
            `/report-cards/${targetId}${semQuery}`,
          );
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
  }, [selectedIdx]);

  useEffect(() => {
    void load();
  }, [load]);

  const reportTargetId = report?.id || report?.student_id;

  async function handleDownloadPdf() {
    if (!reportTargetId) return;
    setDownloading(true);
    setError("");
    try {
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("aksara_token")
          : null;
      const semQuery = report?.semester
        ? `?semester=${encodeURIComponent(report.semester)}`
        : "";
      const resp = await fetch(
        `${API_URL}/report-cards/${reportTargetId}/pdf${semQuery}`,
        {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        },
      );
      if (!resp.ok) {
        throw new Error("Gagal mengunduh rapor");
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `rapor-${(report?.semester || "semester").toLowerCase()}.html`;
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
            ? `Rekapitulasi nilai semester ${report.semester}${report.class_name ? ` · Kelas ${report.class_name}` : ""}`
            : "Tinjau capaian nilai tugas, ujian, rata-rata, dan peringkat kelas Anda."
        }
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
          },
          ...(reportTargetId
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

      {cards.length > 1 ? (
        <div className="flex flex-wrap gap-2">
          {cards.map((c, idx) => (
            <button
              key={`${c.student_id || idx}-${c.semester || idx}`}
              type="button"
              onClick={() => setSelectedIdx(idx)}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                selectedIdx === idx
                  ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
              }`}
            >
              Semester {c.semester || idx + 1}
            </button>
          ))}
        </div>
      ) : null}

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon
            icon="solar:danger-triangle-bold-duotone"
            width={18}
            height={18}
          />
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
          description="Nilai mata pelajaran akan tampil setelah guru menginput dan menyimpan nilai di menu Nilai."
        />
      ) : (
        <DataTable<ReportSubjectItem>
          columns={columns}
          rows={items}
          rowKey={(r) => r.subject_id || r.subject_name}
          loading={loading}
        />
      )}

      {reportTargetId ? (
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
