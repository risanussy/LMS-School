"use client";

import { CrudPage, type CrudRow } from "@/components/features/CrudPage";
import { Badge } from "@/components/ui/Badge";

type AnnouncementRow = CrudRow & {
  title?: string;
  content?: string;
  target_role?: string;
  created_at?: string;
};

const roleTone: Record<string, "sea" | "accent" | "success" | "muted"> = {
  Semua: "sea",
  Guru: "accent",
  Siswa: "success",
  "Orang Tua": "muted",
};

export default function AdminPengumumanPage() {
  return (
    <CrudPage<AnnouncementRow>
      title="Pengumuman"
      description="Buat dan kelola pengumuman resmi untuk guru, siswa, dan orang tua."
      endpoint="/admin/announcements"
      addLabel="Buat Pengumuman"
      searchPlaceholder="Cari judul pengumuman..."
      getItemName={(row) => row.title || "Pengumuman"}
      filters={[
        {
          name: "target_role",
          label: "Penerima",
          options: ["Semua", "Guru", "Siswa", "Orang Tua"],
        },
      ]}
      columns={[
        {
          key: "title",
          header: "Judul & Isi",
          render: (row) => (
            <div className="max-w-md">
              <p className="font-semibold text-ink">{row.title || "—"}</p>
              {row.content ? (
                <p className="mt-0.5 line-clamp-1 text-xs text-muted">
                  {row.content}
                </p>
              ) : null}
            </div>
          ),
        },
        {
          key: "target_role",
          header: "Penerima",
          render: (row) => {
            const target = row.target_role || "Semua";
            return (
              <Badge tone={roleTone[target] ?? "sea"}>{target}</Badge>
            );
          },
        },
        {
          key: "created_at",
          header: "Tanggal",
          render: (row) =>
            row.created_at ? (
              <span className="whitespace-nowrap text-xs text-muted">
                {String(row.created_at).slice(0, 10)}
              </span>
            ) : (
              "—"
            ),
        },
      ]}
      fields={[
        { name: "title", label: "Judul", required: true, placeholder: "Judul pengumuman", fullWidth: true },
        {
          name: "target_role",
          label: "Penerima",
          options: ["Semua", "Guru", "Siswa", "Orang Tua"],
          fullWidth: true,
        },
        {
          name: "content",
          label: "Isi",
          type: "textarea",
          required: true,
          placeholder: "Tulis isi pengumuman di sini...",
          fullWidth: true,
        },
      ]}
      detailFields={[
        { label: "Judul", render: (r) => r.title || "—" },
        { label: "Penerima", render: (r) => r.target_role || "Semua" },
        {
          label: "Tanggal",
          render: (r) => (r.created_at ? String(r.created_at).slice(0, 10) : "—"),
        },
        { label: "Isi Pengumuman", render: (r) => r.content || "—" },
      ]}
    />
  );
}
