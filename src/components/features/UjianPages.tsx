"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import {
  AdminExamQuestionsModal,
  type AdminExamTarget,
} from "./AdminExamQuestionsModal";
import { CrudDetailPage, CrudFormPage } from "./CrudEntityPages";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

type UjianRow = CrudRow & {
  title?: string;
  class_name?: string;
  subject_name?: string;
  exam_date?: string;
  duration_minutes?: number;
  passing_score?: number;
  status?: string;
};

const BASE_PATH = "/admin/ujian";
const ENDPOINT = "/admin/exams";

const ujianFields: CrudField[] = [
  { name: "title", label: "Judul", required: true, placeholder: "Contoh: UTS Matematika" },
  { name: "class_id", label: "Kelas", source: "/admin/classes", required: true },
  { name: "subject_id", label: "Mata pelajaran", source: "/subjects", required: true },
  { name: "exam_date", label: "Tanggal ujian", type: "date", required: true },
  { name: "duration_minutes", label: "Durasi (menit)", type: "number", required: true, placeholder: "90" },
  { name: "passing_score", label: "Nilai kelulusan", type: "number", placeholder: "75" },
  { name: "status", label: "Status", options: ["draft", "berlangsung", "selesai"], fullWidth: true },
];

const ujianDetailFields: DetailField<UjianRow>[] = [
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
];

export function UjianFormPage({ mode }: { mode: "create" | "edit" }) {
  return (
    <CrudFormPage
      mode={mode}
      title="Data Ujian"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      fields={ujianFields}
      addLabel="Tambah Ujian"
      getItemName={(r) => String(r.title ?? r.id ?? "Ujian")}
    />
  );
}

export function UjianDetailPage() {
  const [questionExam, setQuestionExam] = useState<AdminExamTarget | null>(null);

  return (
    <>
      <CrudDetailPage<UjianRow>
        title="Data Ujian"
        endpoint={ENDPOINT}
        basePath={BASE_PATH}
        detailFields={ujianDetailFields}
        getItemName={(r) => r.title || String(r.id)}
        extraSection={(r) => (
          <div className="soft-panel flex flex-wrap items-center justify-between gap-4 rounded-2xl p-6">
            <div>
              <h2 className="font-display text-base font-semibold text-ink">
                Kelola Soal Ujian
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Tambah, edit, atau impor soal untuk ujian ini.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setQuestionExam({
                  id: String(r.id),
                  title: r.title,
                  subject_name: r.subject_name,
                  class_name: r.class_name,
                  status: r.status,
                })
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#126AC8] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-[#0E56A3]"
            >
              <Icon icon="solar:document-add-bold-duotone" width={16} height={16} />
              Kelola Soal
            </button>
          </div>
        )}
      />

      <AdminExamQuestionsModal
        exam={questionExam}
        onClose={() => setQuestionExam(null)}
      />
    </>
  );
}
