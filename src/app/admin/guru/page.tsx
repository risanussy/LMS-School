"use client";

import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";
import { AdminPasswordResetBox } from "@/components/features/AdminPasswordResetBox";

type TeacherRow = CrudRow & {
  full_name?: string;
  name?: string;
  email?: string;
  phone?: string;
  nip?: string;
  subject_id?: string;
  subject_name?: string;
  status?: string;
};

export default function AdminGuruPage() {
  return (
    <>
      <CrudPage<TeacherRow>
      title="Data Guru"
      description="Kelola daftar pengajar, NIP, mata pelajaran, dan status keaktifan."
      endpoint="/admin/teachers"
      basePath="/admin/guru"
      addLabel="Tambah Guru"
      searchPlaceholder="Cari nama atau NIP guru..."
      getItemName={(row) => row.full_name || row.name || "Guru"}
      filters={[
        {
          name: "status",
          label: "Status",
          options: [
            { value: "aktif", label: "Aktif" },
            { value: "cuti", label: "Cuti" },
          ],
        },
      ]}
      columns={[
        {
          key: "full_name",
          header: "Guru",
          render: (row) => {
            const name = row.full_name || row.name || "-";
            return (
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent/15 text-sm font-semibold text-accent-deep">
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
          key: "nip",
          header: "NIP",
          render: (row) => (
            <span className="font-mono text-xs font-medium text-ink">
              {row.nip || "—"}
            </span>
          ),
        },
        {
          key: "subject_name",
          header: "Mata Pelajaran",
          render: (row) =>
            row.subject_name ? (
              <Badge tone="sea">{row.subject_name}</Badge>
            ) : (
              <span className="text-muted">—</span>
            ),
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
            const status = row.status || "aktif";
            const active = status.toLowerCase() === "aktif";
            return (
              <Badge tone={active ? "success" : "accent"}>
                {active ? "Aktif" : "Cuti"}
              </Badge>
            );
          },
        },
      ]}
      fields={[
        { name: "full_name", label: "Nama lengkap", required: true, placeholder: "Contoh: Siti Aminah, S.Pd." },
        { name: "email", label: "Email", type: "email", required: true, placeholder: "siti@sekolah.sch.id" },
        { name: "phone", label: "Nomor telepon", type: "tel", inputMode: "numeric", digitsOnly: true, minLength: 10, maxLength: 13, pattern: "[0-9]{10,13}", placeholder: "081234567890", helperText: "Hanya angka, 10–13 digit." },
        { name: "nip", label: "NIP", placeholder: "19850101..." },
        { name: "subject_id", label: "Mata pelajaran", source: "/subjects" },
        { name: "status", label: "Status", options: ["aktif", "cuti"] },
      ]}
      detailFields={[
        { label: "Nama Lengkap", render: (r) => r.full_name || r.name || "—" },
        { label: "NIP", render: (r) => r.nip || "—" },
        { label: "Email", render: (r) => r.email || "—" },
        { label: "Nomor Telepon", render: (r) => r.phone || "—" },
        { label: "Mata Pelajaran", render: (r) => r.subject_name || "—" },
        { label: "Status", render: (r) => r.status || "aktif" },
      ]}
    />
        <AdminPasswordResetBox />
    </>
  );
}
