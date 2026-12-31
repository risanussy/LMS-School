"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { MockQr } from "@/components/features/MockQr";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { DataTable, type Column } from "@/components/ui/DataTable";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { API_URL, api } from "@/lib/api";

type QRKPIs = {
  scanned_count: number;
  total_students: number;
  on_time_count: number;
  late_count: number;
  absent_unconfirmed_count: number;
};

type QRSession = {
  token: string;
  gate_label: string;
  is_active: boolean;
  expires_in_seconds: number;
  expires_at: string;
};

type QRScanLog = {
  id: string;
  student_id: string;
  student_name: string;
  class_name: string;
  time: string;
  method: string;
  status: string;
};

type QRAttendanceResponse = {
  date_label?: string;
  kpis?: QRKPIs;
  session?: QRSession;
  logs?: QRScanLog[];
};

function tokenSeed(token?: string): number {
  if (!token) return 7;
  let h = 0;
  for (let i = 0; i < token.length; i++) {
    h = (h * 31 + token.charCodeAt(i)) | 0;
  }
  return Math.abs(h) || 7;
}

export function AdminQrAttendance() {
  const [data, setData] = useState<QRAttendanceResponse>({});
  const [loading, setLoading] = useState(true);
  const [refreshingToken, setRefreshingToken] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError("");
    try {
      const res = await api<QRAttendanceResponse>("/admin/qr-attendance");
      setData(res);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat data absensi QR",
      );
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
    const interval = window.setInterval(() => {
      void load(true);
    }, 10000);
    return () => window.clearInterval(interval);
  }, [load]);

  async function handleRefreshToken() {
    setRefreshingToken(true);
    setError("");
    setNotice("");
    try {
      const res = await api<QRAttendanceResponse>("/admin/qr-attendance/token", {
        method: "POST",
        body: JSON.stringify({}),
      });
      if (res.session) {
        setData(res);
      } else {
        await load(true);
      }
      setNotice("Token sesi QR baru berhasil dibuat dan diaktifkan.");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memperbarui token sesi QR",
      );
    } finally {
      setRefreshingToken(false);
    }
  }

  async function handleExportCsv() {
    setExporting(true);
    setError("");
    try {
      const token =
        typeof window !== "undefined" ? localStorage.getItem("aksara_token") : null;
      const resp = await fetch(`${API_URL}/admin/qr-attendance/export`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (!resp.ok) {
        throw new Error("Gagal mengekspor log absensi QR");
      }
      const blob = await resp.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `log-absensi-qr-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal ekspor CSV");
    } finally {
      setExporting(false);
    }
  }

  const columns: Column<QRScanLog>[] = useMemo(
    () => [
      {
        key: "student_name",
        header: "Nama Siswa",
        render: (row) => (
          <div>
            <p className="font-semibold text-ink">{row.student_name}</p>
            <p className="text-xs text-muted">{row.class_name || "-"}</p>
          </div>
        ),
      },
      {
        key: "time",
        header: "Waktu Scan",
        render: (row) => (
          <span className="font-mono text-xs text-ink">{row.time || "-"}</span>
        ),
      },
      {
        key: "method",
        header: "Metode",
        render: (row) => (
          <Badge tone="muted">{(row.method || "QR").toUpperCase()}</Badge>
        ),
      },
      {
        key: "status",
        header: "Status",
        render: (row) => {
          const s = (row.status || "").toLowerCase();
          const tone =
            s.includes("telat") || s.includes("terlambat") || s === "late"
              ? "accent"
              : s.includes("hadir") || s.includes("tepat") || s === "on_time"
                ? "success"
                : "sea";
          return <Badge tone={tone}>{row.status}</Badge>;
        },
      },
    ],
    [],
  );

  const session = data.session;
  const kpis = data.kpis;
  const logs = data.logs ?? [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi QR"
        description={
          data.date_label
            ? `Pemantauan sesi absensi QR harian · ${data.date_label}`
            : "Buat sesi token QR harian dan pantau log kehadiran siswa secara realtime."
        }
        actions={[
          {
            label: exporting ? "Mengekspor..." : "Ekspor CSV",
            icon: "solar:download-minimalistic-bold-duotone",
            variant: "secondary",
            disabled: exporting,
            onClick: () => void handleExportCsv(),
          },
          {
            label: refreshingToken ? "Membuat Token..." : "Buat / Refresh Sesi QR",
            icon: "solar:qr-code-bold-duotone",
            disabled: refreshingToken,
            onClick: () => void handleRefreshToken(),
          },
        ]}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{error}</span>
        </div>
      ) : null}

      {notice ? (
        <div className="flex items-center gap-2 rounded-xl border border-success/25 bg-success/10 p-4 text-sm font-medium text-success">
          <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
          <span>{notice}</span>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total Scan Hari Ini"
          value={`${kpis?.scanned_count ?? 0} / ${kpis?.total_students ?? 0}`}
          icon="solar:qr-code-bold-duotone"
          tone="sea"
        />
        <StatCard
          label="Tepat Waktu"
          value={String(kpis?.on_time_count ?? 0)}
          icon="solar:check-circle-bold-duotone"
          tone="success"
        />
        <StatCard
          label="Terlambat"
          value={String(kpis?.late_count ?? 0)}
          icon="solar:clock-circle-bold-duotone"
          tone="accent"
        />
        <StatCard
          label="Belum Absen"
          value={String(kpis?.absent_unconfirmed_count ?? 0)}
          icon="solar:user-cross-bold-duotone"
          tone="ink"
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="soft-panel flex flex-col items-center justify-between gap-4 rounded-2xl p-6 text-center">
          <div className="flex w-full items-center justify-between">
            <Badge tone={session?.is_active ? "success" : "muted"}>
              {session?.is_active ? "Sesi Aktif" : "Belum Aktif"}
            </Badge>
            <span className="text-xs font-medium text-muted">
              {session?.gate_label || "Gerbang Utama"}
            </span>
          </div>

          <div className="rounded-2xl border border-line bg-white p-4 shadow-2xs text-[#126AC8]">
            <MockQr seed={tokenSeed(session?.token)} className="h-44 w-44" />
          </div>

          <div className="w-full space-y-2">
            <p className="text-xs uppercase tracking-wider text-muted">
              Token Sesi Aktif
            </p>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-line bg-foam px-3.5 py-2.5">
              <code className="truncate font-mono text-sm font-bold text-ink">
                {session?.token || "Belum ada token"}
              </code>
              {session?.token ? (
                <button
                  type="button"
                  onClick={() => {
                    void navigator.clipboard?.writeText(session.token);
                    setCopied(true);
                    window.setTimeout(() => setCopied(false), 2000);
                  }}
                  className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-xs font-semibold text-sea shadow-2xs hover:bg-mist text-[#126AC8]"
                >
                  {copied ? "Tersalin" : "Salin"}
                </button>
              ) : null}
            </div>
            {session?.expires_at ? (
              <p className="text-xs text-muted">
                Berlaku hingga{" "}
                {new Date(session.expires_at).toLocaleTimeString("id-ID", {
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            ) : null}
          </div>

          <Button
            className="w-full"
            disabled={refreshingToken}
            onClick={() => void handleRefreshToken()}
          >
            <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
            {refreshingToken ? "Memproses..." : "Perbarui Token QR"}
          </Button>
        </div>

        <div className="min-w-0 space-y-3 lg:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">
                Log Scan Realtime
              </h2>
              <p className="text-xs text-muted">
                Diperbarui otomatis setiap 10 detik ({logs.length} entri tercatat)
              </p>
            </div>
            <Button
              variant="secondary"
              disabled={loading}
              onClick={() => void load(false)}
            >
              <Icon icon="solar:refresh-bold-duotone" width={16} height={16} />
              Segarkan
            </Button>
          </div>

          <DataTable<QRScanLog>
            columns={columns}
            rows={logs}
            rowKey={(r) => r.id}
            loading={loading}
            emptyTitle="Belum ada log scan QR hari ini"
            emptyDescription="Saat siswa melakukan scan atau memasukkan token sesi QR, log kehadiran akan muncul di sini."
          />
        </div>
      </div>
    </div>
  );
}
