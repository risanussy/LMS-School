"use client";

import { useState } from "react";
import {
  AdminExamQuestionsModal,
  type AdminExamTarget,
} from "@/components/features/AdminExamQuestionsModal";
import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/Icon";

type ExamRow = CrudRow & {
  title?: string;
  class_id?: string;
  class_name?: string;
  subject_id?: string;
  subject_name?: string;
  exam_date?: string;
  duration_minutes?: number;
  passing_score?: number;
  status?: string;
};

const examTone: Record<string, "muted" | "accent" | "success"> = {
  draft: "muted",
  berlangsung: "accent",
  selesai: "success",
};

export default function AdminUjianPage() {
  const [questionExam, setQuestionExam] = useState<AdminExamTarget | null>(null);

  return (
    <>
      <CrudPage<ExamRow>
        title="Data Ujian"
        description="Kelola jadwal ujian, butir soal, durasi, nilai kelulusan (KKM), dan status pelaksanaan."
        endpoint="/admin/exams"
      basePath="/admin/ujian"
        addLabel="Tambah Ujian"
        searchPlaceholder="Cari judul ujian..."
        getItemName={(row) => row.title || "Ujian"}
        filters={[
          { name: "class_id", label: "Kelas", source: "/admin/classes" },
          {
            name: "status",
            label: "Status",
            options: [
              { value: "draft", label: "Draft" },
              { value: "berlangsung", label: "Berlangsung" },
              { value: "selesai", label: "Selesai" },
            ],
          },
        ]}
        columns={[
          {
            key: "title",
            header: "Judul Ujian",
            render: (row) => (
              <div>
                <p className="font-semibold text-ink">{row.title || "—"}</p>
                {row.subject_name ? (
                  <p className="text-xs text-muted">{row.subject_name}</p>
                ) : null}
              </div>
            ),
          },
          {
            key: "class_name",
            header: "Kelas",
            render: (row) =>
              row.class_name ? (
                <Badge tone="sea">{row.class_name}</Badge>
              ) : (
                <span className="text-muted">—</span>
              ),
          },
          {
            key: "exam_date",
            header: "Tanggal",
            render: (row) =>
              row.exam_date ? (
                <span className="whitespace-nowrap text-xs font-medium text-ink">
                  {String(row.exam_date).slice(0, 10)}
                </span>
              ) : (
                "—"
              ),
          },
          {
            key: "duration_minutes",
            header: "Durasi",
            render: (row) =>
              row.duration_minutes ? `${row.duration_minutes} menit` : "—",
          },
          {
            key: "passing_score",
            header: "KKM",
            render: (row) =>
              row.passing_score !== undefined && row.passing_score !== null
                ? String(row.passing_score)
                : "—",
          },
          {
            key: "status",
            header: "Status",
            render: (row) => {
              const st = (row.status || "draft").toLowerCase();
              return (
                <Badge tone={examTone[st] ?? "muted"}>
                  {st.charAt(0).toUpperCase() + st.slice(1)}
                </Badge>
              );
            },
          },
          {
            key: "questions",
            header: "Soal",
            render: (row) => (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setQuestionExam({
                    id: String(row.id),
                    title: row.title,
                    subject_name: row.subject_name,
                    class_name: row.class_name,
                    status: row.status,
                  });
                }}
                className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#EAF3FD] px-2.5 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:document-add-bold-duotone" width={15} height={15} />
                Kelola Soal
              </button>
            ),
          },
        ]}
        fields={[
          { name: "title", label: "Judul", required: true, placeholder: "Contoh: UTS Matematika" },
          { name: "class_id", label: "Kelas", source: "/admin/classes", required: true },
          { name: "subject_id", label: "Mata pelajaran", source: "/subjects", required: true },
          { name: "exam_date", label: "Tanggal ujian", type: "date", required: true },
          { name: "duration_minutes", label: "Durasi (menit)", type: "number", required: true, placeholder: "90" },
          { name: "passing_score", label: "Nilai kelulusan", type: "number", placeholder: "75" },
          { name: "status", label: "Status", options: ["draft", "berlangsung", "selesai"], fullWidth: true },
        ]}
        detailFields={[
          { label: "Judul Ujian", render: (r) => r.title || "—" },
          { label: "Kelas", render: (r) => r.class_name || "—" },
          { label: "Mata Pelajaran", render: (r) => r.subject_name || "—" },
          {
            label: "Tanggal Ujian",
            render: (r) => (r.exam_date ? String(r.exam_date).slice(0, 10) : "—"),
          },
          {
            label: "Durasi",
            render: (r) => (r.duration_minutes ? `${r.duration_minutes} menit` : "—"),
          },
          { label: "Nilai Kelulusan", render: (r) => r.passing_score ?? "—" },
          { label: "Status", render: (r) => r.status || "draft" },
        ]}
      />

      <AdminExamQuestionsModal
        exam={questionExam}
        onClose={() => setQuestionExam(null)}
      />
    </>
  );
}
