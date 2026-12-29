"use client";

import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";
import { AdminPasswordResetBox } from "@/components/features/AdminPasswordResetBox";

type StudentRow = CrudRow & {
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  nis?: string;
  class_id?: string;
  class_name?: string;
  parent_id?: string;
  parent_name?: string;
  status?: string;
};

export default function AdminSiswaPage() {
  return (
    <>
      <CrudPage<StudentRow>
      title="Data Siswa"
      description="Kelola data siswa, NIS, penempatan kelas, dan relasi orang tua."
      endpoint="/admin/students"
      basePath="/admin/siswa"
      addLabel="Tambah Siswa"
      searchPlaceholder="Cari nama atau NIS siswa..."
      getItemName={(row) => row.full_name || row.name || "Siswa"}
      filters={[
        { name: "class_id", label: "Kelas", source: "/admin/classes" },
      ]}
      columns={[
        {
          key: "full_name",
          header: "Siswa",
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
          key: "nis",
          header: "NIS",
          render: (row) => (
            <span className="font-mono text-xs font-medium text-ink">
              {row.nis || "—"}
            </span>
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
          key: "parent_name",
          header: "Orang Tua",
          render: (row) => row.parent_name || "—",
        },
        {
          key: "phone",
          header: "Telepon",
          render: (row) => row.phone || "—",
        },
        {
          key: "status",
          header: "Status",
          render: (row) => {
            const status = row.status || "Aktif";
            const active = status.toLowerCase() === "aktif";
            return (
              <Badge tone={active ? "success" : "muted"}>{status}</Badge>
            );
          },
        },
      ]}
      fields={[
        { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Budi Santoso" },
        { name: "email", label: "Email", type: "email", required: true, placeholder: "budi@sekolah.sch.id" },
        { name: "phone", label: "Nomor telepon", type: "tel", inputMode: "numeric", digitsOnly: true, minLength: 10, maxLength: 13, pattern: "[0-9]{10,13}", placeholder: "081234567890", helperText: "Hanya angka, 10–13 digit." },
        { name: "nis", label: "NIS", required: true, inputMode: "numeric", digitsOnly: true, minLength: 4, maxLength: 10, pattern: "[0-9]{4,10}", placeholder: "2026001", helperText: "Hanya angka, 4–10 digit." },
        { name: "class_id", label: "Kelas", source: "/admin/classes", required: true },
        { name: "parent_id", label: "Orang tua", source: "/admin/parents" },
      ]}
      detailFields={[
        { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
        { label: "NIS", render: (r) => r.nis || "—" },
        { label: "Email", render: (r) => r.email || "—" },
        { label: "Nomor Telepon", render: (r) => r.phone || "—" },
        { label: "Kelas", render: (r) => r.class_name || "—" },
        { label: "Orang Tua", render: (r) => r.parent_name || "—" },
      ]}
    />
        <AdminPasswordResetBox />
    </>
  );
}
