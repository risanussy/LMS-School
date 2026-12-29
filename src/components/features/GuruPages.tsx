"use client";

import { CrudDetailPage, CrudFormPage } from "./CrudEntityPages";
import type { CrudField, CrudRow, DetailField } from "./CrudPage";

type GuruRow = CrudRow & {
  full_name?: string;
  name?: string;
  nip?: string;
  email?: string;
  phone?: string;
  subject_name?: string;
  status?: string;
};

const BASE_PATH = "/admin/guru";
const ENDPOINT = "/admin/teachers";

const guruFields: CrudField[] = [
  { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Siti Aminah, S.Pd." },
  { name: "email", label: "Email", type: "email", required: true, placeholder: "siti@sekolah.sch.id" },
  { name: "phone", label: "Nomor telepon", type: "tel", inputMode: "numeric", digitsOnly: true, minLength: 10, maxLength: 13, pattern: "[0-9]{10,13}", placeholder: "081234567890", helperText: "Hanya angka, 10–13 digit." },
  { name: "nip", label: "NIP", placeholder: "19850101..." },
  { name: "subject_id", label: "Mata pelajaran", source: "/subjects" },
  { name: "status", label: "Status", options: ["aktif", "cuti"] },
];

const guruDetailFields: DetailField<GuruRow>[] = [
  { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
  { label: "NIP", render: (r) => r.nip || "—" },
  { label: "Email", render: (r) => r.email || "—" },
  { label: "Nomor Telepon", render: (r) => r.phone || "—" },
  { label: "Mata Pelajaran", render: (r) => r.subject_name || "—" },
  { label: "Status", render: (r) => r.status || "aktif" },
];

export function GuruFormPage({ mode }: { mode: "create" | "edit" }) {
  return (
    <CrudFormPage
      mode={mode}
      title="Data Guru"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      fields={guruFields}
      addLabel="Tambah Guru"
      getItemName={(r) => String(r.full_name ?? r.name ?? r.id ?? "Guru")}
    />
  );
}

export function GuruDetailPage() {
  return (
    <CrudDetailPage<GuruRow>
      title="Data Guru"
      endpoint={ENDPOINT}
      basePath={BASE_PATH}
      detailFields={guruDetailFields}
      getItemName={(r) => r.full_name || r.name || String(r.id)}
    />
  );
}
