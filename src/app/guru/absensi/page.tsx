"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { DataTable } from "@/components/ui/DataTable";
import { PageHeader } from "@/components/ui/PageHeader";
import { api, fetchChoices } from "@/lib/api";

type ClassItem = { id: string; name: string };
type AttendanceRow = {
  student_id: string;
  nis: string;
  full_name: string;
  status: string;
  method: string;
  time: string;
  notes: string;
};

function getTodayLocal(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function statusPillClass(status: string): string {
  const s = status.trim().toLowerCase();
  if (s === "hadir") return "bg-emerald-100 text-emerald-700";
  if (s === "terlambat") return "bg-amber-100 text-amber-800";
  if (s === "izin") return "bg-sky-100 text-sky-700";
  if (s === "sakit") return "bg-indigo-100 text-indigo-700";
  if (s === "alpa" || s === "alpha") return "bg-rose-100 text-rose-700";
  return "bg-slate-100 text-slate-600";
}

export default function GuruAbsensiPage() {
  const router = useRouter();
  const [classes, setClasses] = useState<ClassItem[]>([]);
  const [classId, setClassId] = useState("");
  const [rows, setRows] = useState<AttendanceRow[]>([]);
  const [date, setDate] = useState("");
  const [canScan, setCanScan] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setDate(getTodayLocal());
  }, []);

  useEffect(() => {
    let active = true;
    const checkAccess = () => {
      api<{ can_scan: boolean }>("/qr/access")
        .then((res) => {
          if (active) setCanScan(Boolean(res.can_scan));
        })
        .catch(() => {
          if (active) setCanScan(false);
        });
    };
    checkAccess();
    window.addEventListener("focus", checkAccess);
    return () => {
      active = false;
      window.removeEventListener("focus", checkAccess);
    };
  }, []);

  useEffect(() => {
    let active = true;
    async function loadClasses() {
      setLoading(true);
      try {
        const list = await fetchChoices<ClassItem>("/classes");
        if (!active) return;
        setClasses(list);
        if (list.length > 0) setClassId(list[0].id);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat daftar kelas");
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadClasses();
    return () => {
      active = false;
    };
  }, []);

  const loadAttendance = useCallback(async () => {
    if (!classId || !date) return;
    setLoading(true);
    setError("");
    try {
      const res = await api<{ items: AttendanceRow[] }>(
        `/qr/class-attendance?class_id=${encodeURIComponent(classId)}&date=${encodeURIComponent(date)}`,
      );
      setRows(res.items || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat kehadiran siswa");
      setRows([]);
    } finally {
      setLoading(false);
    }
  }, [classId, date]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  const summary = useMemo(() => {
    const counts = {
      hadir: 0,
      terlambat: 0,
      izin: 0,
      sakit: 0,
      alpa: 0,
      belum: 0,
    };
    for (const r of rows) {
      const s = r.status.trim().toLowerCase();
      if (s === "hadir") counts.hadir += 1;
      else if (s === "terlambat") counts.terlambat += 1;
      else if (s === "izin") counts.izin += 1;
      else if (s === "sakit") counts.sakit += 1;
      else if (s === "alpa" || s === "alpha") counts.alpa += 1;
      else counts.belum += 1;
    }
    return counts;
  }, [rows]);

  const headerActions = [
    ...(canScan
      ? [
          {
            label: "Scan QR Siswa",
            icon: "solar:qr-code-bold-duotone",
            onClick: () => router.push("/guru/absensi-qr"),
          },
        ]
      : []),
    {
      label: "Muat Ulang",
      icon: "solar:refresh-bold-duotone",
      onClick: () => void loadAttendance(),
      disabled: loading || !classId,
    },
  ];

  return (
    <div>
      <PageHeader
        title="Absensi"
        description={
          canScan
            ? "Pantau kehadiran siswa secara langsung. Akun Anda memiliki izin Scan QR siswa dari Admin."
            : "Pantau kehadiran siswa untuk kelas dan tanggal yang dipilih (mode lihat saja)."
        }
        actions={headerActions}
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl bg-danger/10 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="soft-panel mb-6 flex flex-col gap-4 rounded-2xl p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-wrap items-center gap-4">
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink">Kelas</span>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none ring-sea focus:ring-2"
            >
              {classes.length === 0 ? <option value="">Memuat kelas...</option> : null}
              {classes.map((k) => (
                <option key={k.id} value={k.id}>
                  {k.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-3">
            <span className="text-sm font-medium text-ink">Tanggal</span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="rounded-xl border border-line bg-surface px-3 py-2 text-sm outline-none ring-sea focus:ring-2"
            />
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
            Hadir: {summary.hadir}
          </span>
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
            Terlambat: {summary.terlambat}
          </span>
          <span className="rounded-full bg-sky-100 px-3 py-1 text-xs font-semibold text-sky-700">
            Izin: {summary.izin}
          </span>
          <span className="rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700">
            Sakit: {summary.sakit}
          </span>
          <span className="rounded-full bg-rose-100 px-3 py-1 text-xs font-semibold text-rose-700">
            Alpa: {summary.alpa}
          </span>
          <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
            Belum Absen: {summary.belum}
          </span>
        </div>
      </div>

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat kehadiran siswa...</div>
      ) : rows.length === 0 ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Belum ada data siswa untuk kelas yang dipilih.
        </div>
      ) : (
        <DataTable
          rows={rows}
          rowKey={(row) => row.student_id}
          columns={[
            { key: "nis", header: "NIS", render: (row) => row.nis || "-" },
            {
              key: "name",
              header: "Nama",
              render: (row) => <span className="font-medium">{row.full_name || "Siswa"}</span>,
            },
            {
              key: "status",
              header: "Status Kehadiran",
              render: (row) => (
                <span
                  className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusPillClass(row.status)}`}
                >
                  {row.status}
                </span>
              ),
            },
            {
              key: "time",
              header: "Jam",
              render: (row) => <span className="text-sm text-muted">{row.time || "-"}</span>,
            },
            {
              key: "method",
              header: "Metode",
              render: (row) =>
                row.method && row.method !== "-" ? (
                  <span className="inline-flex rounded-full bg-[#EAF3FD] px-2.5 py-0.5 text-xs font-semibold text-[#126AC8]">
                    {row.method}
                  </span>
                ) : (
                  <span className="text-sm text-muted">-</span>
                ),
            },
          ]}
        />
      )}
    </div>
  );
}
