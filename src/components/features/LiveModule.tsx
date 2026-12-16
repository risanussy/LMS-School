"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";

type Value =
  | string
  | number
  | boolean
  | null
  | Value[]
  | { [key: string]: Value };

const labels: Record<string, string> = {
  new_students_this_month: "Siswa baru bulan ini",
  active_subjects: "Mata pelajaran aktif",
  attendance_summary: "Ringkasan kehadiran",
  total_records: "Jumlah catatan",
  hadir_count: "Jumlah hadir",
  hadir_percent: "Hadir (%)",
  izin_count: "Jumlah izin",
  izin_percent: "Izin (%)",
  sakit_count: "Jumlah sakit",
  sakit_percent: "Sakit (%)",
  alpa_count: "Jumlah alpa",
  alpa_percent: "Alpa (%)",
  agendas: "Agenda",
  recent_activities: "Aktivitas terbaru",
  income: "Pemasukan",
  period_label: "Periode",
  current_month_total: "Pemasukan bulan ini",
  paid_invoices_count: "Tagihan lunas",
  total_invoices_count: "Jumlah tagihan",
  monthly_trend: "Tren bulanan",
  month_label: "Bulan",
  month_num: "Nomor bulan",
  year: "Tahun",
  total: "Total",
  type: "Jenis",
  full_name: "Nama lengkap",
  student_name: "Nama siswa",
  teacher_name: "Nama guru",
  class_name: "Kelas",
  subject_name: "Mata pelajaran",
  title: "Judul",
  status: "Status",
  phone: "Telepon",
  email: "Email",
  nis: "NIS",
  nip: "NIP",
  amount: "Jumlah",
  due_date: "Jatuh tempo",
  created_at: "Dibuat",
  updated_at: "Diperbarui",
  stats: "Ringkasan",
  kpis: "Ringkasan",
  items: "Daftar",
  summary: "Ringkasan",
  records: "Riwayat",
  today_schedules: "Jadwal hari ini",
  upcoming_assignments: "Tugas mendatang",
  recent_materials: "Materi terbaru",
  semester: "Semester",
  subjects: "Mata pelajaran",
  final_score: "Nilai akhir",
  semester_average: "Rata-rata semester",
  total_students: "Jumlah siswa",
  total_teachers: "Jumlah guru",
  total_parents: "Jumlah orang tua",
  total_classes: "Jumlah kelas",
  attendance_percent: "Kehadiran (%)",
  average_grade: "Rata-rata nilai",
  completed_tasks: "Tugas selesai",
  total_tasks: "Jumlah tugas",
  file_url: "Berkas",
  invoices: "Tagihan",
  schools: "Sekolah",
  integrations: "Integrasi",
  description: "Keterangan",
  is_connected: "Terhubung",
  name: "Nama",
  room: "Ruangan",
  start_time: "Mulai",
  end_time: "Selesai",
  date: "Tanggal",
  target_role: "Penerima",
  content: "Isi",
  employee_name: "Nama pegawai",
  leave_type: "Jenis cuti",
  start_date: "Tanggal mulai",
  end_date: "Tanggal selesai",
};

function label(key: string) {
  return (
    labels[key] ||
    key.replaceAll("_", " ").replace(/^./, (s) => s.toUpperCase())
  );
}

function hidden(key: string) {
  return (
    key === "id" ||
    key.endsWith("_id") ||
    key === "config" ||
    key === "qr_token"
  );
}

function Render({ value }: { value: Value }) {
  if (value === null || value === undefined) return <span className="text-muted">—</span>;

  if (Array.isArray(value)) {
    if (!value.length) {
      return <p className="py-4 text-sm text-muted">Belum ada data.</p>;
    }

    if (
      value.every(
        (v) => v && typeof v === "object" && !Array.isArray(v),
      )
    ) {
      const rows = value as Record<string, Value>[];
      const keys = Array.from(new Set(rows.flatMap((r) => Object.keys(r)))).filter(
        (k) => !hidden(k) && rows.some((r) => typeof r[k] !== "object"),
      );

      return (
        <div className="soft-panel overflow-hidden rounded-2xl">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-foam/80 text-xs uppercase tracking-wider text-muted">
                <tr>
                  {keys.map((k) => (
                    <th className="whitespace-nowrap px-4 py-3 font-semibold" key={k}>
                      {label(k)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-line/70 bg-white/60">
                {rows.map((r, i) => (
                  <tr
                    key={String(r.id ?? i)}
                    className="transition-colors hover:bg-[#EAF3FD]/60/45"
                  >
                    {keys.map((k) => (
                      <td className="px-4 py-3 text-ink" key={k}>
                        <Render value={r[k]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );
    }

    return (
      <div className="space-y-3">
        {value.map((v, i) => (
          <Render value={v} key={i} />
        ))}
      </div>
    );
  }

  if (typeof value === "object") {
    return (
      <div className="grid gap-4 md:grid-cols-2">
        {Object.entries(value)
          .filter(([k]) => !hidden(k))
          .map(([k, v]) => (
            <section
              key={k}
              className={`${
                typeof v === "object" && v !== null ? "md:col-span-2 " : ""
              }soft-panel rounded-2xl p-5`}
            >
              <h2 className="mb-2.5 text-sm font-semibold text-muted">
                {label(k)}
              </h2>
              <div className="text-ink">
                <Render value={v} />
              </div>
            </section>
          ))}
      </div>
    );
  }

  if (typeof value === "boolean") {
    return (
      <span
        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
          value ? "bg-success/10 text-success" : "bg-sand text-muted"
        }`}
      >
        {value ? "Ya" : "Tidak"}
      </span>
    );
  }

  if (typeof value === "string" && /^(https?:\/\/|\/uploads\/)/.test(value.trim())) {
    const cleanUrl = value.trim();
    const fileName = decodeURIComponent(cleanUrl.split("/").pop() || "berkas");
    return (
      <div className="flex flex-wrap items-center gap-2">
        <a
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#126AC8] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#0E56A3]"
          href={cleanUrl}
          target="_blank"
          rel="noreferrer"
        >
          <Icon icon="solar:eye-bold-duotone" width={15} height={15} />
          Buka Berkas
        </a>
        <a
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#126AC8]/25 bg-[#EAF3FD] px-3 py-1.5 text-xs font-semibold text-[#126AC8] transition hover:bg-[#126AC8] hover:text-white"
          href={cleanUrl}
          download={fileName}
        >
          <Icon icon="solar:download-minimalistic-bold-duotone" width={15} height={15} />
          Unduh
        </a>
      </div>
    );
  }

  return <span>{String(value)}</span>;
}

export function LiveModule({
  title,
  endpoint,
}: {
  title: string;
  endpoint: string;
}) {
  const [data, setData] = useState<Value>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let active = true;
    api<Value>(endpoint)
      .then((v) => {
        if (active) {
          setData(v);
          setError("");
        }
      })
      .catch((e) => {
        if (active) setError(e instanceof Error ? e.message : "Gagal memuat data");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [endpoint, version]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          {title}
        </h1>
        <Button
          variant="secondary"
          onClick={() => {
            setLoading(true);
            setVersion((v) => v + 1);
          }}
        >
          <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
          Muat ulang
        </Button>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="soft-panel h-24 animate-pulse rounded-2xl bg-white/60"
            />
          ))}
        </div>
      ) : (
        <Render value={data} />
      )}
    </div>
  );
}
