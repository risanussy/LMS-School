"use client";

import { CrudDetailPage, CrudFormPage } from "./CrudEntityPages";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

type OrangTuaRow = CrudRow & {
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  student_name?: string;
  class_name?: string;
};

const BASE_PATH = "/admin/orang-tua";
const ENDPOINT = "/admin/parents";

const orangTuaFields: CrudField[] = [
  { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Ahmad Fauzi" },
  { name: "email", label: "Email", type: "email", required: true, placeholder: "ahmad@mail.com" },
  { name: "phone", label: "Nomor telepon", type: "tel", inputMode: "numeric", digitsOnly: true, minLength: 10, maxLength: 13, pattern: "[0-9]{10,13}", placeholder: "081234567890", helperText: "Hanya angka, 10–13 digit." },
  { name: "student_id", label: "Anak", source: "/admin/students" },
];

const orangTuaDetailFields: DetailField<OrangTuaRow>[] = [
  { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
  { label: "Email", render: (r) => r.email || "—" },
  { label: "Nomor Telepon", render: (r) => r.phone || "—" },
  { label: "Nama Anak", render: (r) => r.student_name || "—" },
  { label: "Kelas Anak", render: (r) => r.class_name || "—" },
];

export function OrangTuaFormPage({ mode }: { mode: "create" | "edit" }) {
  return (
    <CrudFormPage
      mode={mode}
      title="Data Orang Tua"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      fields={orangTuaFields}
      addLabel="Tambah Orang Tua"
      getItemName={(r) => String(r.full_name ?? r.name ?? r.id ?? "Orang Tua")}
    />
  );
}

export function OrangTuaDetailPage() {
  return (
    <CrudDetailPage<OrangTuaRow>
      title="Data Orang Tua"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      detailFields={orangTuaDetailFields}
      getItemName={(r) => r.full_name || r.name || String(r.id)}
    />
  );
}
