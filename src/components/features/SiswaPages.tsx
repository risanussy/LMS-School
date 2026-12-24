"use client";

import { CrudDetailPage, CrudFormPage } from "./CrudEntityPages";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

type SiswaRow = CrudRow & {
  full_name?: string;
  name?: string;
  nis?: string;
  email?: string;
  phone?: string;
  class_name?: string;
  parent_name?: string;
  status?: string;
};

const BASE_PATH = "/admin/siswa";
const ENDPOINT = "/admin/students";

const siswaFields: CrudField[] = [
  { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Budi Santoso" },
  { name: "email", label: "Email", type: "email", required: true, placeholder: "budi@sekolah.sch.id" },
  { name: "phone", label: "Nomor telepon", placeholder: "0812..." },
  { name: "nis", label: "NIS", required: true, placeholder: "2026001" },
  { name: "class_id", label: "Kelas", source: "/admin/classes", required: true },
  { name: "parent_id", label: "Orang tua", source: "/admin/parents" },
];

const siswaDetailFields: DetailField<SiswaRow>[] = [
  { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
  { label: "NIS", render: (r) => r.nis || "—" },
  { label: "Email", render: (r) => r.email || "—" },
  { label: "Nomor Telepon", render: (r) => r.phone || "—" },
  { label: "Kelas", render: (r) => r.class_name || "—" },
  { label: "Orang Tua", render: (r) => r.parent_name || "—" },
  { label: "Status", render: (r) => r.status || "aktif" },
];

export function SiswaFormPage({ mode }: { mode: "create" | "edit" }) {
  return (
    <CrudFormPage
      mode={mode}
      title="Data Siswa"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      fields={siswaFields}
      addLabel="Tambah Siswa"
      getItemName={(r) => String(r.full_name ?? r.name ?? r.id ?? "Siswa")}
    />
  );
}

export function SiswaDetailPage() {
  return (
    <CrudDetailPage<SiswaRow>
      title="Data Siswa"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      detailFields={siswaDetailFields}
      getItemName={(r) => r.full_name || r.name || String(r.id)}
    />
  );
}
