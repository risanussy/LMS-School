"use client";

import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";

type ClassRow = CrudRow & {
  name?: string;
  grade_level?: string;
  homeroom_teacher_id?: string;
  homeroom_teacher_name?: string;
  students_count?: number;
  schedule_summary?: string;
};

export default function AdminKelasPage() {
  return (
    <CrudPage<ClassRow>
      title="Data Kelas"
      description="Kelola rombongan belajar, tingkat, wali kelas, dan ringkasan jadwal."
      endpoint="/admin/classes"
      basePath="/admin/kelas"
      addLabel="Tambah Kelas"
      searchPlaceholder="Cari nama kelas..."
      getItemName={(row) => row.name || "Kelas"}
      columns={[
        {
          key: "name",
          header: "Nama Kelas",
          render: (row) => (
            <span className="font-semibold text-ink">{row.name || "—"}</span>
          ),
        },
        {
          key: "grade_level",
          header: "Tingkat",
          render: (row) =>
            row.grade_level ? (
              <Badge tone="sea">{row.grade_level}</Badge>
            ) : (
              <span className="text-muted">—</span>
            ),
        },
        {
          key: "homeroom_teacher_name",
          header: "Wali Kelas",
          render: (row) => row.homeroom_teacher_name || "—",
        },
        {
          key: "students_count",
          header: "Jumlah Siswa",
          render: (row) =>
            typeof row.students_count === "number" ? (
              <Badge tone="muted">{row.students_count} siswa</Badge>
            ) : (
              <span className="text-muted">—</span>
            ),
        },
        {
          key: "schedule_summary",
          header: "Ringkasan Jadwal",
          render: (row) => (
            <span className="line-clamp-1 max-w-xs text-muted">
              {row.schedule_summary || "—"}
            </span>
          ),
        },
      ]}
      fields={[
        { name: "name", label: "Nama kelas", required: true, placeholder: "Contoh: XI IPA 1" },
        { name: "grade_level", label: "Tingkat", placeholder: "Contoh: XI" },
        { name: "homeroom_teacher_id", label: "Wali kelas", source: "/admin/teachers" },
        { name: "schedule_summary", label: "Ringkasan jadwal", placeholder: "Senin–Jumat, 07.00–14.30" },
      ]}
      detailFields={[
        { label: "Nama Kelas", render: (r) => r.name || "—" },
        { label: "Tingkat", render: (r) => r.grade_level || "—" },
        { label: "Wali Kelas", render: (r) => r.homeroom_teacher_name || "—" },
        {
          label: "Jumlah Siswa",
          render: (r) =>
            typeof r.students_count === "number" ? `${r.students_count} siswa` : "—",
        },
        { label: "Ringkasan Jadwal", render: (r) => r.schedule_summary || "—" },
      ]}
    />
  );
}
