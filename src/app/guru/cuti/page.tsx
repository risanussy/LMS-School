"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type LeaveRow = {
  id: string;
  user_id?: string;
  leave_type: string;
  start_date: string;
  end_date: string;
  reason?: string;
  status: string;
  created_at?: string;
};

function normalizeLeaveStatus(raw: string): "Menunggu" | "Disetujui" | "Ditolak" {
  const s = (raw || "").toLowerCase();
  if (s === "disetujui" || s === "approved") return "Disetujui";
  if (s === "ditolak" || s === "rejected") return "Ditolak";
  return "Menunggu";
}

function formatDate(raw?: string): string {
  if (!raw) return "-";
  const datePart = raw.slice(0, 10);
  const parsed = new Date(`${datePart}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return datePart;
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(parsed);
}

function calcDays(startRaw?: string, endRaw?: string): number {
  if (!startRaw || !endRaw) return 0;
  const s = new Date(`${startRaw.slice(0, 10)}T00:00:00`);
  const e = new Date(`${endRaw.slice(0, 10)}T00:00:00`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime()) || e < s) return 0;
  return Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
}

export default function GuruCutiPage() {
  const [today, setToday] = useState("");
  useEffect(() => { setToday(new Date().toISOString().slice(0, 10)); }, []);

  const [rows, setRows] = useState<LeaveRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showForm, setShowForm] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");

  const [leaveType, setLeaveType] = useState("cuti");
  const [startDate, setStartDate] = useState("");
  useEffect(() => { if (today) setStartDate((prev) => prev || today); }, [today]);
  const [endDate, setEndDate] = useState("");
  useEffect(() => { if (today) setEndDate((prev) => prev || today); }, [today]);
  const [reason, setReason] = useState("");

  const [feedback, setFeedback] = useState<{
    type: "ok" | "err";
    text: string;
  } | null>(null);

  const loadLeaves = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api<
        LeaveRow[] | { items?: LeaveRow[]; leaves?: LeaveRow[]; data?: LeaveRow[] }
      >("/leaves/me");
      if (Array.isArray(res)) {
        setRows(res);
      } else if (Array.isArray(res?.items)) {
        setRows(res.items);
      } else if (Array.isArray(res?.leaves)) {
        setRows(res.leaves);
      } else if (Array.isArray(res?.data)) {
        setRows(res.data);
      } else {
        setRows([]);
      }
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal memuat riwayat cuti",
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadLeaves();
  }, [loadLeaves]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!startDate || !endDate) {
      setFeedback({ type: "err", text: "Tanggal mulai dan tanggal selesai wajib diisi." });
      return;
    }
    if (endDate < startDate) {
      setFeedback({
        type: "err",
        text: "Tanggal selesai tidak boleh lebih awal dari tanggal mulai.",
      });
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      await api("/leaves", {
        method: "POST",
        body: JSON.stringify({
          leave_type: leaveType,
          start_date: startDate,
          end_date: endDate,
          reason: reason.trim() || undefined,
        }),
      });
      setReason("");
      setFeedback({
        type: "ok",
        text: "Pengajuan cuti berhasil dikirim dan menunggu persetujuan Admin Sekolah.",
      });
      await loadLeaves();
    } catch (err) {
      setFeedback({
        type: "err",
        text: err instanceof Error ? err.message : "Gagal mengajukan cuti",
      });
    } finally {
      setSubmitting(false);
    }
  }

  const stats = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of rows) {
      const st = normalizeLeaveStatus(r.status);
      if (st === "Disetujui") approved++;
      else if (st === "Ditolak") rejected++;
      else pending++;
    }
    return { total: rows.length, pending, approved, rejected };
  }, [rows]);

  const filteredRows = useMemo(() => {
    if (statusFilter === "all") return rows;
    return rows.filter((r) => normalizeLeaveStatus(r.status) === statusFilter);
  }, [rows, statusFilter]);

  const durationPreview = calcDays(startDate, endDate);

  const columns: Column<LeaveRow>[] = [
    {
      key: "leave_type",
      header: "Jenis Cuti / Izin",
      render: (r) => (
        <span className="font-semibold capitalize text-ink">
          {r.leave_type.replace(/_/g, " ")}
        </span>
      ),
    },
    {
      key: "dates",
      header: "Tanggal",
      render: (r) => (
        <span className="text-sm text-ink">
          {formatDate(r.start_date)} — {formatDate(r.end_date)}
        </span>
      ),
    },
    {
      key: "days",
      header: "Durasi",
      render: (r) => {
        const d = calcDays(r.start_date, r.end_date);
        return <Badge tone="muted">{d > 0 ? `${d} hari` : "-"}</Badge>;
      },
    },
    {
      key: "reason",
      header: "Keterangan",
      render: (r) => (
        <span className="text-sm text-muted">{r.reason || "-"}</span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (r) => {
        const st = normalizeLeaveStatus(r.status);
        const tone =
          st === "Disetujui" ? "success" : st === "Ditolak" ? "danger" : "accent";
        return <Badge tone={tone}>{st}</Badge>;
      },
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Pengajuan Cuti & Izin"
        description="Ajukan permohonan cuti atau izin mengajar dan pantau status persetujuannya dari Admin Sekolah."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void loadLeaves(),
          },
          {
            label: showForm ? "Tutup Form" : "Ajukan Cuti",
            icon: "solar:calendar-add-bold-duotone",
            variant: "accent",
            onClick: () => setShowForm((v) => !v),
          },
        ]}
      />

      {feedback ? (
        <div
          role="alert"
          className={`soft-panel rounded-2xl p-4 text-sm font-medium ${
            feedback.type === "ok"
              ? "bg-success/10 text-success"
              : "bg-danger/10 text-danger"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Pengajuan"
          value={String(stats.total)}
          icon="solar:calendar-mark-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Menunggu Persetujuan"
          value={String(stats.pending)}
          icon="solar:clock-circle-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Disetujui"
          value={String(stats.approved)}
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Ditolak"
          value={String(stats.rejected)}
          icon="solar:close-circle-bold-duotone"
          tone="ink"
        />
      </div>

      {showForm ? (
        <form
          onSubmit={(e) => void handleSubmit(e)}
          className="soft-panel space-y-4 rounded-2xl p-5"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-ink">Form Pengajuan Cuti Baru</h2>
            {durationPreview > 0 ? (
              <Badge tone="sea">Durasi: {durationPreview} hari</Badge>
            ) : null}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <label className="space-y-1.5 text-xs font-medium text-muted">
              <span>Jenis Cuti / Izin</span>
              <select
                value={leaveType}
                onChange={(e) => setLeaveType(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
              >
                <option value="cuti">Cuti Tahunan</option>
                <option value="sakit">Izin Sakit</option>
                <option value="izin">Izin Keperluan Pribadi</option>
                <option value="dinas luar">Dinas Luar / Pelatihan</option>
              </select>
            </label>

            <label className="space-y-1.5 text-xs font-medium text-muted">
              <span>Tanggal Mulai</span>
              <input
                type="date"
                required
                value={startDate}
                onChange={(e) => {
                  setStartDate(e.target.value);
                  if (endDate < e.target.value) setEndDate(e.target.value);
                }}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
              />
            </label>

            <label className="space-y-1.5 text-xs font-medium text-muted">
              <span>Tanggal Selesai</span>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
              />
            </label>
          </div>

          <label className="block space-y-1.5 text-xs font-medium text-muted">
            <span>Alasan / Keterangan Pengajuan</span>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Tuliskan alasan cuti/izin serta catatan pengganti kelas bila ada..."
              className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-sm text-ink outline-none ring-sea focus:ring-2"
            />
          </label>

          <div className="flex justify-end">
            <Button type="submit" disabled={submitting}>
              <Icon icon="solar:plain-bold-duotone" width={18} height={18} />
              {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Cuti"}
            </Button>
          </div>
        </form>
      ) : null}

      <div className="flex flex-wrap gap-2">
        {[
          { id: "all", label: `Semua (${rows.length})` },
          { id: "Menunggu", label: `Menunggu (${stats.pending})` },
          { id: "Disetujui", label: `Disetujui (${stats.approved})` },
          { id: "Ditolak", label: `Ditolak (${stats.rejected})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setStatusFilter(tab.id)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
              statusFilter === tab.id
                ? "bg-[#126AC8] text-white shadow-xs" : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <DataTable<LeaveRow>
        columns={columns}
        rows={filteredRows}
        rowKey={(r) => r.id}
        loading={loading}
        emptyTitle="Belum ada riwayat pengajuan cuti"
        emptyDescription="Gunakan form di atas untuk mengajukan cuti atau izin baru."
      />
    </div>
  );
}
