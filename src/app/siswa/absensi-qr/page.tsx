"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type ActiveSessionResponse = {
  date_label?: string;
  session?: {
    token: string;
    gate_label: string;
    is_active: boolean;
    expires_in_seconds: number;
    expires_at: string;
  };
};

type ScanResult = {
  id?: string;
  student_name?: string;
  class_name?: string;
  time?: string;
  status?: string;
};

export default function SiswaAbsensiQrPage() {
  const [sessionInfo, setSessionInfo] = useState<ActiveSessionResponse>({});
  const [loadingSession, setLoadingSession] = useState(true);
  const [tokenInput, setTokenInput] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [receipt, setReceipt] = useState<ScanResult | null>(null);

  const loadSession = useCallback(async () => {
    setLoadingSession(true);
    try {
      const res = await api<ActiveSessionResponse>(
        "/attendances/qr/sessions/active",
      );
      setSessionInfo(res);
    } catch {
      setSessionInfo({});
    } finally {
      setLoadingSession(false);
    }
  }, []);

  useEffect(() => {
    void loadSession();
  }, [loadSession]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanToken = tokenInput.trim();
    if (!cleanToken) return;
    setBusy(true);
    setError("");
    setReceipt(null);
    try {
      const res = await api<ScanResult>("/attendances/qr/scan", {
        method: "POST",
        body: JSON.stringify({
          token: cleanToken,
          qr_token: cleanToken,
        }),
      });
      setReceipt(res);
      setTokenInput("");
      await loadSession();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal mencatat kehadiran QR",
      );
    } finally {
      setBusy(false);
    }
  }

  const active = sessionInfo.session;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Absensi QR"
        description="Periksa status sesi absensi QR hari ini dan masukkan token sesi yang ditampilkan oleh guru atau layar gerbang."
        actions={[
          {
            label: "Cek Status Sesi",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void loadSession(),
          },
        ]}
      />

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="soft-panel space-y-4 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-ink">
              Status Sesi QR Hari Ini
            </h2>
            {loadingSession ? (
              <Badge tone="muted">Memeriksa...</Badge>
            ) : active?.is_active ? (
              <Badge tone="success">Sesi Aktif</Badge>
            ) : (
              <Badge tone="muted">Belum Dibuka</Badge>
            )}
          </div>

          <div className="rounded-xl border border-line bg-foam/70 p-4 text-sm">
            {loadingSession ? (
              <p className="text-muted">Memuat status sesi absensi sekolah...</p>
            ) : active?.is_active ? (
              <div className="space-y-2">
                <p className="font-medium text-ink">
                  Lokasi / Gerbang:{" "}
                  <span className="font-semibold">
                    {active.gate_label || "Gerbang Utama"}
                  </span>
                </p>
                {sessionInfo.date_label ? (
                  <p className="text-xs text-muted">
                    Tanggal: {sessionInfo.date_label}
                  </p>
                ) : null}
                {active.expires_at ? (
                  <p className="text-xs text-muted">
                    Berlaku hingga pukul{" "}
                    {new Date(active.expires_at).toLocaleTimeString("id-ID", {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </p>
                ) : null}
                {active.token ? (
                  <div className="pt-2">
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={() => setTokenInput(active.token)}
                    >
                      <Icon icon="solar:qr-code-bold-duotone" width={16} height={16} />
                      Gunakan Token Sesi Aktif ({active.token})
                    </Button>
                  </div>
                ) : null}
              </div>
            ) : (
              <p className="text-muted">
                Belum ada sesi QR aktif yang terdeteksi. Anda tetap dapat memasukkan
                token absensi secara manual jika diberikan oleh guru.
              </p>
            )}
          </div>
        </section>

        <section className="soft-panel space-y-4 rounded-2xl p-6">
          <h2 className="font-display text-lg font-semibold text-ink">
            Catat Kehadiran
          </h2>
          <p className="text-sm text-muted">
            Masukkan kode token sesi absensi QR untuk mencatat kehadiran Anda hari ini.
          </p>

          <form className="grid gap-4" onSubmit={(e) => void handleSubmit(e)}>
            <label className="block text-sm font-medium text-ink">
              Token sesi absensi
              <input
                name="token"
                required
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Contoh: QR-2026-XXXX"
                className="mt-1.5 block w-full rounded-xl border border-line bg-white px-3.5 py-3 font-mono text-sm text-[#126AC8] focus:border-sea focus:outline-none"
              />
            </label>

            <Button type="submit" disabled={busy || !tokenInput.trim()}>
              <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
              {busy ? "Memproses..." : "Catat Kehadiran"}
            </Button>
          </form>

          {error ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-3.5 text-sm font-medium text-danger"
            >
              <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
              <span>{error}</span>
            </div>
          ) : null}

          {receipt ? (
            <div
              role="status"
              className="space-y-1.5 rounded-xl border border-success/30 bg-success/10 p-4 text-sm text-success"
            >
              <p className="flex items-center gap-2 font-semibold">
                <Icon icon="solar:verified-check-bold-duotone" width={18} height={18} />
                Absensi berhasil dicatat!
              </p>
              <p className="text-xs text-ink">
                Siswa: <strong>{receipt.student_name || "Anda"}</strong>
                {receipt.class_name ? ` (${receipt.class_name})` : ""} · Pukul{" "}
                <strong>{receipt.time || "Hari ini"}</strong> · Status:{" "}
                <strong>{receipt.status || "Hadir"}</strong>
              </p>
            </div>
          ) : null}
        </section>
      </div>
    </div>
  );
}
