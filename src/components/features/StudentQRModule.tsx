"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Column } from "@/components/ui/DataTable";
import { PaginatedTable } from "@/components/ui/PaginatedTable";
import { QRCodeSVG } from "qrcode.react";
import { Html5Qrcode } from "html5-qrcode";
import { api } from "@/lib/api";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

type Mode = "admin" | "guru" | "siswa";

type StudentQRCard = {
  student_id: string;
  full_name: string;
  nis: string;
  class_name: string;
  qr_value: string;
  today_status: string;
  today_time: string;
};

type ScanPermissionItem = {
  user_id: string;
  full_name: string;
  email: string;
  role: "guru" | "siswa" | string;
  extra_info: string;
  can_scan: boolean;
};

type ScanResult = {
  message: string;
  student_id: string;
  full_name: string;
  nis: string;
  class_name: string;
  status: string;
  method: string;
  time: string;
};

export function StudentQRModule({ mode }: { mode: Mode }) {
  const [canScan, setCanScan] = useState(mode === "admin");
  const [accessChecked, setAccessChecked] = useState(mode === "admin");

  const [myCard, setMyCard] = useState<StudentQRCard | null>(null);
  const [allCards, setAllCards] = useState<StudentQRCard[]>([]);
  const [searchCard, setSearchCard] = useState("");
  const [permissions, setPermissions] = useState<ScanPermissionItem[]>([]);
  const [permFilter, setPermFilter] = useState<"all" | "guru" | "siswa">("all");
  const [savingUserId, setSavingUserId] = useState<string>("");
  const [permSearch, setPermSearch] = useState("");
  const [permPage, setPermPage] = useState(1);
  const [permLimit, setPermLimit] = useState(10);

  const [scanning, setScanning] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [manualValue, setManualValue] = useState("");
  const [scanStatus, setScanStatus] = useState<"hadir" | "terlambat">("hadir");
  const [submittingScan, setSubmittingScan] = useState(false);
  const [lastResult, setLastResult] = useState<ScanResult | null>(null);
  const [feedbackErr, setFeedbackErr] = useState("");

  const scannerRef = useRef<Html5Qrcode | null>(null);
  const lastScannedRef = useRef<{ val: string; at: number }>({ val: "", at: 0 });
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const scannerDivId = `qr-reader-${mode}`;
  const [origin, setOrigin] = useState("");
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const toQRPayload = (raw: string) =>
    origin ? `${origin}/scan-qr?qr=${encodeURIComponent(raw)}` : raw;

  const stopCamera = useCallback(async () => {
    const inst = scannerRef.current;
    scannerRef.current = null;
    if (inst) {
      try {
        if (inst.isScanning) {
          await inst.stop();
        }
        await inst.clear();
      } catch {
        /* ignore cleanup errors */
      }
    }
    setScanning(false);
  }, []);

  useEffect(() => {
    return () => {
      void stopCamera();
    };
  }, [stopCamera]);

  const processQRValue = useCallback(
    async (rawVal: string) => {
      const clean = rawVal.trim();
      if (!clean || submittingScan) return;
      const now = Date.now();
      if (lastScannedRef.current.val === clean && now - lastScannedRef.current.at < 2500) {
        return;
      }
      lastScannedRef.current = { val: clean, at: now };

      setSubmittingScan(true);
      setFeedbackErr("");
      try {
        const res = await api<ScanResult>("/qr/scan-student", {
          method: "POST",
          body: JSON.stringify({ qr_value: clean, status: scanStatus }),
        });
        setLastResult(res);
        setManualValue("");
        if (mode === "admin") {
          const cardsRes = await api<{ items: StudentQRCard[] }>(
            `/admin/qr/students?search=${encodeURIComponent(searchCard)}`,
          ).catch(() => ({ items: [] }));
          setAllCards(cardsRes.items || []);
        } else if (mode === "siswa") {
          const cardRes = await api<StudentQRCard>("/qr/my-card").catch(() => null);
          if (cardRes) setMyCard(cardRes);
        }
      } catch (err) {
        setFeedbackErr(err instanceof Error ? err.message : "Gagal memproses QR siswa");
      } finally {
        setSubmittingScan(false);
      }
    },
    [submittingScan, scanStatus, mode, searchCard],
  );

  const startCamera = useCallback(async () => {
    if (!canScan) {
      setFeedbackErr("Anda belum memiliki izin scan QR dari Admin.");
      return;
    }
    setCameraError("");
    setFeedbackErr("");
    await stopCamera();

    const el = document.getElementById(scannerDivId);
    if (el) el.style.display = "block";
    setScanning(true);

    try {
      const html5Qr = new Html5Qrcode(scannerDivId);
      scannerRef.current = html5Qr;
      await html5Qr.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: (vw, vh) => {
            const side = Math.max(180, Math.floor(Math.min(vw, vh) * 0.72));
            return { width: side, height: side };
          },
        },
        (decodedText) => {
          void processQRValue(decodedText);
        },
        () => {},
      );
    } catch (err) {
      if (el) el.style.display = "none";
      setScanning(false);
      setCameraError(
        err instanceof Error
          ? `Kamera tidak dapat dibuka: ${err.message}. Pastikan halaman dibuka di Safari/Chrome (bukan browser dalam WhatsApp) dan izinkan akses kamera.`
          : "Kamera tidak dapat dibuka. Pastikan dibuka di Safari/Chrome dan izinkan akses kamera.",
      );
    }
  }, [canScan, stopCamera, scannerDivId, processQRValue]);

  async function handleImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!canScan) {
      setFeedbackErr("Anda belum memiliki izin scan QR dari Admin.");
      return;
    }
    setFeedbackErr("");
    setCameraError("");
    try {
      const tempScanner = new Html5Qrcode("qr-file-probe", false);
      const decoded = await tempScanner.scanFile(file, true);
      await tempScanner.clear();
      await processQRValue(decoded);
    } catch {
      setFeedbackErr("Tidak ditemukan kode QR yang jelas pada gambar tersebut.");
    }
  }

  const loadData = useCallback(async () => {
    setFeedbackErr("");
    if (mode === "admin") {
      setCanScan(true);
      setAccessChecked(true);
      const [cardsRes, permsRes] = await Promise.all([
        api<{ items: StudentQRCard[] }>(`/admin/qr/students?search=${encodeURIComponent(searchCard)}`).catch(
          () => ({ items: [] }),
        ),
        api<{ items: ScanPermissionItem[] }>("/admin/qr/permissions").catch(() => ({ items: [] })),
      ]);
      setAllCards(cardsRes.items || []);
      setPermissions(permsRes.items || []);
      return;
    }

    try {
      const acc = await api<{ can_scan: boolean }>("/qr/access");
      setCanScan(Boolean(acc.can_scan));
    } catch {
      setCanScan(false);
    } finally {
      setAccessChecked(true);
    }

    if (mode === "siswa") {
      try {
        const card = await api<StudentQRCard>("/qr/my-card");
        setMyCard(card);
      } catch (err) {
        setFeedbackErr(err instanceof Error ? err.message : "Gagal memuat kartu QR siswa");
      }
    }
  }, [mode, searchCard]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  async function togglePermission(item: ScanPermissionItem) {
    setSavingUserId(item.user_id);
    setFeedbackErr("");
    try {
      const nextCanScan = !item.can_scan;
      await api("/admin/qr/permissions", {
        method: "PUT",
        body: JSON.stringify({ user_id: item.user_id, can_scan: nextCanScan }),
      });
      setPermissions((prev) =>
        prev.map((p) => (p.user_id === item.user_id ? { ...p, can_scan: nextCanScan } : p)),
      );
    } catch (err) {
      setFeedbackErr(err instanceof Error ? err.message : "Gagal mengubah izin scan");
    } finally {
      setSavingUserId("");
    }
  }

  const filteredPermissions = useMemo(() => {
    const q = permSearch.trim().toLowerCase();
    return permissions.filter((p) => {
      if (permFilter !== "all" && p.role !== permFilter) return false;
      if (!q) return true;
      return (
        p.full_name.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q) ||
        p.extra_info.toLowerCase().includes(q) ||
        p.role.toLowerCase().includes(q)
      );
    });
  }, [permissions, permFilter, permSearch]);

  const permTotalPages = Math.max(1, Math.ceil(filteredPermissions.length / permLimit));
  const permSafePage = Math.min(Math.max(1, permPage), permTotalPages);

  const permColumns: Column<ScanPermissionItem>[] = [
    {
      key: "full_name",
      header: "Nama",
      render: (item) => (
        <div>
          <p className="font-medium text-ink">{item.full_name}</p>
          <p className="text-xs text-muted">{item.email}</p>
        </div>
      ),
    },
    {
      key: "role",
      header: "Peran",
      render: (item) => <span className="capitalize text-ink">{item.role}</span>,
    },
    {
      key: "extra_info",
      header: "Info",
      render: (item) => <span className="text-xs text-muted">{item.extra_info}</span>,
    },
    {
      key: "can_scan",
      header: "Status Akses Scan",
      render: (item) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            item.can_scan
              ? "bg-emerald-100 text-emerald-700"
              : "bg-slate-100 text-slate-600"
          }`}
        >
          {item.can_scan ? "Diizinkan Scan" : "Terkunci"}
        </span>
      ),
    },
    {
      key: "action",
      header: "Aksi",
      className: "text-right",
      render: (item) => (
        <div className="flex justify-end">
          <Button
            size="sm"
            variant={item.can_scan ? "danger" : "primary"}
            disabled={savingUserId === item.user_id}
            onClick={() => void togglePermission(item)}
          >
            {savingUserId === item.user_id
              ? "Menyimpan..."
              : item.can_scan
                ? "Cabut Akses"
                : "Beri Akses Scan"}
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div id="qr-file-probe" className="hidden" />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
            {mode === "admin"
              ? "Absensi QR, QR Semua Siswa & Hak Akses Scan"
              : mode === "siswa"
                ? "Kartu QR Siswa & Scan QR"
                : "Scan QR Absensi Siswa"}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {mode === "admin"
              ? "Hanya siswa yang memiliki QR. Admin dapat melihat seluruh QR siswa, memindai QR siswa, dan mengatur akses scan Guru serta Siswa."
              : mode === "siswa"
                ? "Tunjukkan QR ini untuk di-scan oleh petugas/Admin, atau gunakan scanner bila sudah diberi akses oleh Admin."
                : "Akses scan QR siswa diatur langsung oleh Admin."}
          </p>
        </div>
        <Button variant="secondary" onClick={() => void loadData()}>
          <Icon icon="solar:refresh-bold-duotone" width={18} height={18} />
          Muat ulang
        </Button>
      </div>

      {feedbackErr ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/25 bg-danger/10 p-4 text-sm font-medium text-danger"
        >
          <Icon icon="solar:danger-triangle-bold-duotone" width={18} height={18} />
          <span>{feedbackErr}</span>
        </div>
      ) : null}

      {lastResult ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-50 p-4 text-emerald-950">
          <div className="flex items-center gap-3">
            <Icon icon="solar:check-circle-bold-duotone" width={24} height={24} className="text-emerald-600" />
            <div>
              <p className="text-sm font-semibold">{lastResult.message}</p>
              <p className="text-xs text-emerald-800">
                NIS: {lastResult.nis || "-"} • Kelas: {lastResult.class_name} • Jam: {lastResult.time} • Metode: {lastResult.method}
              </p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-semibold text-white">
            {lastResult.status}
          </span>
        </div>
      ) : null}

      {/* Kartu QR Pribadi Khusus Siswa */}
      {mode === "siswa" && myCard ? (
        <section className="soft-panel rounded-3xl p-6">
          <div className="flex flex-col items-center gap-6 sm:flex-row">
            <div className="rounded-2xl border border-line bg-white p-4 shadow-xs">
              <QRCodeSVG value={toQRPayload(myCard.qr_value)} size={196} level="M" fgColor="#000000" bgColor="#FFFFFF" />
            </div>
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAF3FD] px-3 py-1 text-xs font-semibold text-[#126AC8]">
                <Icon icon="solar:qr-code-bold-duotone" width={15} height={15} />
                Kartu QR Absensi Siswa
              </span>
              <h2 className="font-display text-2xl font-semibold text-ink">{myCard.full_name}</h2>
              <p className="text-sm text-muted">
                NIS: <span className="font-medium text-ink">{myCard.nis || "-"}</span> • Kelas:{" "}
                <span className="font-medium text-ink">{myCard.class_name}</span>
              </p>
              <p className="text-xs text-muted">
                Status hari ini:{" "}
                <span className="font-semibold text-ink">
                  {myCard.today_status ? `${myCard.today_status} (${myCard.today_time || "-"})` : "Belum di-scan"}
                </span>
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Bagian Scanner QR: Aktif penuh untuk Admin, atau aktif untuk Guru/Siswa jika diberi izin Admin */}
      {accessChecked && canScan ? (
        <section className="soft-panel space-y-4 rounded-3xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">Scanner QR Siswa</h2>
              <p className="text-xs text-muted">
                Arahkan kamera ke QR siswa, unggah foto QR, atau masukkan kode QR siswa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={scanStatus}
                onChange={(e) => setScanStatus(e.target.value as "hadir" | "terlambat")}
                className="rounded-xl border border-line bg-white px-3 py-2 text-xs font-semibold text-ink"
              >
                <option value="hadir">Status: Otomatis / Hadir</option>
                <option value="terlambat">Status: Terlambat</option>
              </select>
              {!scanning ? (
                <Button onClick={() => void startCamera()}>
                  <Icon icon="solar:camera-bold-duotone" width={18} height={18} />
                  Buka Kamera Scan
                </Button>
              ) : (
                <Button variant="danger" onClick={() => void stopCamera()}>
                  <Icon icon="solar:stop-circle-bold-duotone" width={18} height={18} />
                  Matikan Kamera
                </Button>
              )}
              <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
                <Icon icon="solar:gallery-bold-duotone" width={18} height={18} />
                Scan dari Gambar
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => void handleImageFile(e)}
              />
            </div>
          </div>

          <div
            id={scannerDivId}
            style={{ display: scanning ? "block" : "none" }}
            className="mx-auto w-full max-w-sm overflow-hidden rounded-2xl border border-line bg-black"
          />

          {cameraError ? (
            <p className="rounded-xl bg-amber-50 p-3 text-xs font-medium text-amber-800">{cameraError}</p>
          ) : null}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void processQRValue(manualValue);
            }}
            className="flex flex-col gap-2 sm:flex-row"
          >
            <input
              type="text"
              value={manualValue}
              onChange={(e) => setManualValue(e.target.value)}
              placeholder="Tempel atau ketik kode QR siswa (IONEDU-STUDENT:...)"
              className="flex-1 rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink outline-none focus:border-[#126AC8]"
            />
            <Button type="submit" disabled={submittingScan || !manualValue.trim()}>
              {submittingScan ? "Memproses..." : "Catat Absensi QR"}
            </Button>
          </form>
        </section>
      ) : accessChecked && mode !== "admin" ? (
        <section className="soft-panel rounded-3xl p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-2xl bg-amber-100 p-3 text-amber-700">
              <Icon icon="solar:lock-keyhole-bold-duotone" width={24} height={24} />
            </div>
            <div>
              <h2 className="font-display text-lg font-semibold text-ink">Akses Scan QR Belum Diaktifkan</h2>
              <p className="mt-1 text-sm text-muted">
                Secara bawaan hanya Admin yang dapat memindai QR siswa. Hubungi Admin Sekolah agar akun Anda diberi izin scan QR.
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {/* Panel Admin: Kontrol Hak Akses Scan (Guru & Siswa) + Daftar QR Seluruh Siswa */}
      {mode === "admin" ? (
        <>
          <section className="soft-panel space-y-4 rounded-3xl p-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                Hak Akses Scan QR (Guru & Siswa)
              </h2>
              <p className="text-xs text-muted">
                Aktifkan atau cabut izin scan QR siswa untuk Guru maupun Siswa tertentu.
              </p>
            </div>

            <PaginatedTable<ScanPermissionItem>
              columns={permColumns}
              rows={filteredPermissions}
              rowKey={(item) => item.user_id}
              emptyTitle={
                permSearch
                  ? "Pengguna tidak ditemukan"
                  : "Belum ada data pengguna Guru atau Siswa"
              }
              emptyDescription={
                permSearch
                  ? "Coba ubah kata kunci pencarian atau tab peran."
                  : "Tambahkan akun guru atau siswa terlebih dahulu untuk mengatur izin scan QR."
              }
              search={{
                value: permSearch,
                onChange: (val) => {
                  setPermSearch(val);
                  setPermPage(1);
                },
                placeholder: "Cari nama, email, NIS, atau NIP...",
              }}
              toolbarExtra={
                <div className="flex flex-wrap gap-1.5">
                  {(["all", "guru", "siswa"] as const).map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      onClick={() => {
                        setPermFilter(tab);
                        setPermPage(1);
                      }}
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold capitalize transition ${
                        permFilter === tab
                          ? "bg-[#126AC8] text-white"
                          : "bg-[#EAF3FD] text-[#126AC8] hover:bg-[#126AC8]/15"
                      }`}
                    >
                      {tab === "all" ? "Semua" : tab === "guru" ? "Guru" : "Siswa"}
                    </button>
                  ))}
                </div>
              }
              pagination={{
                page: permSafePage,
                limit: permLimit,
                total: filteredPermissions.length,
                onPageChange: setPermPage,
                onLimitChange: (next) => {
                  setPermLimit(next);
                  setPermPage(1);
                },
              }}
            />
          </section>

          <section className="soft-panel space-y-4 rounded-3xl p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-display text-xl font-semibold text-ink">
                  QR Seluruh Siswa ({allCards.length})
                </h2>
                <p className="text-xs text-muted">
                  Hanya siswa yang memiliki QR. Klik &ldquo;Scan QR Ini&rdquo; untuk langsung mengabsenkan siswa.
                </p>
              </div>
              <input
                type="text"
                value={searchCard}
                onChange={(e) => setSearchCard(e.target.value)}
                placeholder="Cari nama, NIS, atau kelas siswa..."
                className="w-full rounded-xl border border-line bg-white px-3.5 py-2 text-sm text-ink outline-none focus:border-[#126AC8] sm:w-72"
              />
            </div>

            {allCards.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">Belum ada data QR siswa.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {allCards.map((card) => (
                  <article
                    key={card.student_id}
                    className="flex flex-col items-center rounded-2xl border border-line bg-white p-5 text-center shadow-2xs"
                  >
                    <div className="rounded-xl border border-line/80 bg-white p-3">
                      <QRCodeSVG value={toQRPayload(card.qr_value)} size={156} level="M" fgColor="#000000" bgColor="#FFFFFF" />
                    </div>
                    <h3 className="mt-3 font-display text-base font-semibold text-ink">
                      {card.full_name}
                    </h3>
                    <p className="text-xs text-muted">
                      NIS: {card.nis || "-"} • {card.class_name}
                    </p>
                    <p className="mt-1 text-xs font-medium text-[#126AC8]">
                      {card.today_status
                        ? `Hari ini: ${card.today_status} (${card.today_time || "-"})`
                        : "Belum absen hari ini"}
                    </p>
                    <div className="mt-3 flex w-full gap-2">
                      <Button
                        size="sm"
                        className="flex-1"
                        onClick={() => void processQRValue(card.qr_value)}
                      >
                        Scan QR Ini
                      </Button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
