"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

type ScanResult = {
  message: string;
  full_name: string;
  nis: string;
  class_name: string;
  status: string;
  time: string;
};

export default function ScanQRRedirectPage() {
  const ranRef = useRef(false);
  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (ranRef.current) return;
    ranRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const qr = (params.get("qr") || "").trim();
    if (!qr) {
      setError("Kode QR tidak ditemukan pada tautan.");
      setLoading(false);
      return;
    }

    api<ScanResult>("/qr/scan-student", {
      method: "POST",
      body: JSON.stringify({ qr_value: qr, status: "hadir" }),
    })
      .then((res) => setResult(res))
      .catch((err) => {
        setError(
          err instanceof Error
            ? err.message
            : "Gagal memproses absensi. Pastikan Anda sudah login sebagai Admin atau akun yang diberi izin scan.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center bg-mist p-6">
      <section className="soft-panel w-full max-w-md space-y-5 rounded-3xl bg-white p-7 text-center shadow-sm">
        {loading ? (
          <div className="space-y-3 py-6">
            <Icon icon="solar:qr-code-bold-duotone" width={40} height={40} className="mx-auto animate-pulse text-[#126AC8]" />
            <p className="text-sm font-medium text-muted">Memproses absensi QR siswa...</p>
          </div>
        ) : result ? (
          <div className="space-y-3">
            <Icon icon="solar:check-circle-bold-duotone" width={48} height={48} className="mx-auto text-emerald-600" />
            <h1 className="font-display text-2xl font-semibold text-ink">Absensi Tercatat</h1>
            <p className="text-sm font-medium text-ink">{result.full_name}</p>
            <p className="text-xs text-muted">
              NIS: {result.nis || "-"} • {result.class_name} • Jam {result.time}
            </p>
            <span className="inline-flex rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-700">
              {result.status}
            </span>
          </div>
        ) : (
          <div className="space-y-3">
            <Icon icon="solar:danger-triangle-bold-duotone" width={48} height={48} className="mx-auto text-danger" />
            <h1 className="font-display text-xl font-semibold text-ink">Tidak Dapat Mencatat Absensi</h1>
            <p className="text-sm text-muted">{error}</p>
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-2 pt-2">
          <Button href="/login" variant="secondary">Login</Button>
          <Button href="/admin/absensi-qr">Scanner Admin</Button>
        </div>
      </section>
    </main>
  );
}
