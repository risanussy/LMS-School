"use client";

import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";
import { AdminPasswordResetBox } from "@/components/features/AdminPasswordResetBox";

type ParentRow = CrudRow & {
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  student_id?: string;
  student_name?: string;
  class_name?: string;
};

export default function AdminOrangTuaPage() {
  return (
    <>
      <CrudPage<ParentRow>
      title="Data Orang Tua"
      description="Kelola akun orang tua / wali murid beserta relasi siswa."
      endpoint="/admin/parents"
      basePath="/admin/orang-tua"
      addLabel="Tambah Orang Tua"
      searchPlaceholder="Cari nama atau email orang tua..."
      getItemName={(row) => row.full_name || row.name || "Orang Tua"}
      columns={[
        {
          key: "full_name",
          header: "Orang Tua / Wali",
          render: (row) => {
            const name = row.full_name || row.name || "-";
            return (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-sea/12 text-sm font-semibold text-sea">
                  {name.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate font-semibold text-ink">{name}</p>
                  {row.email ? (
                    <p className="truncate text-xs text-muted">{row.email}</p>
                  ) : null}
                </div>
              </div>
            );
          },
        },
        {
          key: "phone",
          header: "Telepon",
          render: (row) => row.phone || "—",
        },
        {
          key: "student_name",
          header: "Nama Anak",
          render: (row) => row.student_name || "—",
        },
        {
          key: "class_name",
          header: "Kelas Anak",
          render: (row) =>
            row.class_name ? (
              <Badge tone="sea">{row.class_name}</Badge>
            ) : (
              <span className="text-muted">—</span>
            ),
        },
      ]}
      fields={[
        { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Ahmad Fauzi" },
        { name: "email", label: "Email", type: "email", required: true, placeholder: "ahmad@mail.com" },
        { name: "phone", label: "Nomor telepon", type: "tel", inputMode: "numeric", digitsOnly: true, minLength: 10, maxLength: 13, pattern: "[0-9]{10,13}", placeholder: "081234567890", helperText: "Hanya angka, 10–13 digit." },
        { name: "student_id", label: "Anak", source: "/admin/students" },
      ]}
      detailFields={[
        { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
        { label: "Email", render: (r) => r.email || "—" },
        { label: "Nomor Telepon", render: (r) => r.phone || "—" },
        { label: "Nama Anak", render: (r) => r.student_name || "—" },
        { label: "Kelas Anak", render: (r) => r.class_name || "—" },
      ]}
    />
        <AdminPasswordResetBox />
    </>
  );
}
