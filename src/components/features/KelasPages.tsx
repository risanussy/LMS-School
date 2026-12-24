"use client";

import { CrudDetailPage, CrudFormPage } from "./CrudEntityPages";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

type KelasRow = CrudRow & {
  name?: string;
  grade_level?: string;
  homeroom_teacher_name?: string;
  students_count?: number;
  schedule_summary?: string;
};

const BASE_PATH = "/admin/kelas";
const ENDPOINT = "/admin/classes";

const kelasFields: CrudField[] = [
  { name: "name", label: "Nama kelas", required: true, placeholder: "Contoh: XI IPA 1" },
  { name: "grade_level", label: "Tingkat", placeholder: "Contoh: XI" },
  { name: "homeroom_teacher_id", label: "Wali kelas", source: "/admin/teachers" },
  { name: "schedule_summary", label: "Ringkasan jadwal", placeholder: "Senin–Jumat, 07.00–14.30" },
];

const kelasDetailFields: DetailField<KelasRow>[] = [
  { label: "Nama Kelas", render: (r) => r.name || "—" },
  { label: "Tingkat", render: (r) => r.grade_level || "—" },
  { label: "Wali Kelas", render: (r) => r.homeroom_teacher_name || "—" },
  {
    label: "Jumlah Siswa",
    render: (r) =>
      r.students_count !== undefined && r.students_count !== null
        ? `${r.students_count} siswa`
        : "—",
  },
  { label: "Ringkasan Jadwal", render: (r) => r.schedule_summary || "—" },
];

export function KelasFormPage({ mode }: { mode: "create" | "edit" }) {
  return (
    <CrudFormPage
      mode={mode}
      title="Data Kelas"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      fields={kelasFields}
      addLabel="Tambah Kelas"
      getItemName={(r) => String(r.name ?? r.id ?? "Kelas")}
    />
  );
}

export function KelasDetailPage() {
  return (
    <CrudDetailPage<KelasRow>
      title="Data Kelas"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      detailFields={kelasDetailFields}
      getItemName={(r) => r.name || String(r.id)}
    />
  );
}
