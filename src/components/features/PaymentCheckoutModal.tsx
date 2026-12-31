"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";
import {
  DEFAULT_PAYMENT_SETTINGS,
  deterministicDigits,
  formatSpacedDigits,
  safePaymentImageUrl,
  type PaymentSettings,
} from "@/lib/payment-settings";
import { readStoredTheme, THEME_EVENT, type ThemeMode } from "@/lib/theme";

export type CheckoutMethod = "va" | "qris" | "ewallet";

export type CheckoutInvoice = {
  id: string;
  title: string;
  amount: number;
  studentName?: string;
  className?: string;
  dueDate?: string;
};

type Props = {
  open: boolean;
  onClose: () => void;
  invoice: CheckoutInvoice | null;
  initialMethod: CheckoutMethod;
  onConfirmPay: (invoiceId: string, paymentMethodLabel: string) => Promise<void>;
};

function formatRupiah(amount: number): string {
  return `Rp ${Math.round(Number(amount) || 0).toLocaleString("id-ID")}`;
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function PaymentCheckoutModal({
  open,
  onClose,
  invoice,
  initialMethod,
  onConfirmPay,
}: Props) {
  const activeMethod = initialMethod;
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [settings, setSettings] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loadingSettings, setLoadingSettings] = useState(false);
  const [bankId, setBankId] = useState("bca");
  const [walletId, setWalletId] = useState("gopay");
  const [imgFailed, setImgFailed] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const onCloseRef = useRef(onClose);
  const submittingRef = useRef(false);

  onCloseRef.current = onClose;
  submittingRef.current = submitting;

  useEffect(() => {
    setMounted(true);
    setTheme(readStoredTheme());

    const onThemeChange = (e: Event) => {
      const next = (e as CustomEvent<ThemeMode>).detail;
      if (next === "dark" || next === "light") setTheme(next);
      else setTheme(readStoredTheme());
    };
    window.addEventListener(THEME_EVENT, onThemeChange);
    return () => window.removeEventListener(THEME_EVENT, onThemeChange);
  }, []);

  useEffect(() => {
    if (!open) return;
    setCopiedKey(null);
    setErrorMsg("");
    setImgFailed(false);
    setSubmitting(false);
    setSecondsLeft(15 * 60);
    setTheme(readStoredTheme());

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let cancelled = false;
    setLoadingSettings(true);
    api<PaymentSettings>("/payment-settings")
      .then((res) => {
        if (cancelled || !res) return;
        const next: PaymentSettings = {
          is_configured: Boolean(res.is_configured),
          qris: {
            enabled: res.qris?.enabled ?? true,
            merchant_name: res.qris?.merchant_name ?? "ION EDU",
            nmid: res.qris?.nmid ?? "",
            image_url: res.qris?.image_url ?? "",
            payload: res.qris?.payload ?? "",
          },
          va_accounts: Array.isArray(res.va_accounts) ? res.va_accounts : [],
          ewallets: Array.isArray(res.ewallets) ? res.ewallets : [],
          notes: res.notes ?? "",
          updated_at: res.updated_at ?? null,
        };
        setSettings(next);

        const activeVAs = next.va_accounts.filter((v) => v.enabled);
        const activeEWs = next.ewallets.filter((w) => w.enabled);
        if (activeVAs.length > 0) {
          setBankId((prev) =>
            activeVAs.some((v) => v.id === prev) ? prev : activeVAs[0].id,
          );
        }
        if (activeEWs.length > 0) {
          setWalletId((prev) =>
            activeEWs.some((w) => w.id === prev) ? prev : activeEWs[0].id,
          );
        }
      })
      .catch(() => {
        if (!cancelled) setSettings(DEFAULT_PAYMENT_SETTINGS);
      })
      .finally(() => {
        if (!cancelled) setLoadingSettings(false);
      });

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !submittingRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, initialMethod]);

  const enabledVAs = useMemo(
    () => settings.va_accounts.filter((v) => v.enabled),
    [settings.va_accounts],
  );
  const enabledEWallets = useMemo(
    () => settings.ewallets.filter((w) => w.enabled),
    [settings.ewallets],
  );

  const isCurrentMethodAvailable =
    activeMethod === "va"
      ? enabledVAs.length > 0
      : activeMethod === "qris"
        ? settings.qris.enabled
        : enabledEWallets.length > 0;

  const methodCategoryLabel =
    activeMethod === "va"
      ? "Virtual Account"
      : activeMethod === "qris"
        ? "QRIS"
        : "E-Wallet";

  const selectedVA = enabledVAs.find((b) => b.id === bankId) ?? enabledVAs[0];
  const selectedWallet =
    enabledEWallets.find((w) => w.id === walletId) ?? enabledEWallets[0];

  const isVADummy = !selectedVA?.account_number?.trim();
  const displayVANumber = useMemo(() => {
    if (!invoice || !selectedVA) return "";
    if (selectedVA.account_number.trim()) return selectedVA.account_number.trim();
    return `99001${deterministicDigits(`${invoice.id}:${selectedVA.id}`, 10)}`;
  }, [invoice, selectedVA]);

  const isWalletDummy = !selectedWallet?.account_number?.trim();
  const displayWalletCode = useMemo(() => {
    if (!invoice || !selectedWallet) return "";
    if (selectedWallet.account_number.trim()) {
      return selectedWallet.account_number.trim();
    }
    return `99101${deterministicDigits(`${invoice.id}:${selectedWallet.id}`, 7)}`;
  }, [invoice, selectedWallet]);

  const customQrisImage = safePaymentImageUrl(settings.qris.image_url);
  const customQrisPayload = settings.qris.payload.trim();
  const dummyQrPayload = useMemo(() => {
    if (!invoice) return "";
    return `IONEDU-DUMMY-QRIS|INV=${invoice.id}|AMT=${Math.round(invoice.amount)}|MODE=SIMULASI`;
  }, [invoice]);

  const isCurrentMethodDummy =
    activeMethod === "va"
      ? isVADummy
      : activeMethod === "ewallet"
        ? isWalletDummy
        : !customQrisImage && !customQrisPayload;

  if (!mounted || !open || !invoice) return null;

  const paymentMethodLabel =
    activeMethod === "va"
      ? `Virtual Account (${selectedVA?.bank_name || "Bank"})`
      : activeMethod === "qris"
        ? "QRIS"
        : `E-Wallet (${selectedWallet?.provider_name || "E-Wallet"})`;

  async function copyText(key: string, value: string) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement("textarea");
        ta.value = value;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        ta.remove();
      }
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } catch {
      setErrorMsg("Gagal menyalin ke clipboard.");
    }
  }

  async function handleConfirm() {
    if (!invoice || submitting || !isCurrentMethodAvailable) return;
    setSubmitting(true);
    setErrorMsg("");
    try {
      await onConfirmPay(invoice.id, paymentMethodLabel);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengonfirmasi pembayaran.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Pembayaran Tagihan"
      onClick={() => {
        if (!submitting) onClose();
      }}
      className="fixed inset-0 z-[65] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[490px] overflow-hidden rounded-[24px] border border-line bg-surface text-ink shadow-2xl"
      >
        <div
          className="relative overflow-hidden px-5 py-4 text-white sm:px-6"
          style={{
            background:
              theme === "dark"
                ? "linear-gradient(135deg, #0a1428 0%, #1d4ed8 100%)"
                : "linear-gradient(135deg, #0f2942 0%, #126ac8 100%)",
          }}
        >
          <div className="pointer-events-none absolute -right-8 -top-10 h-28 w-28 rounded-full bg-white/10" />
          <div className="relative flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 shadow-xs">
                <img
                  src="/ion%20edu.png"
                  alt="ION EDU"
                  className="h-full w-full object-contain"
                />
              </span>
              <div className="min-w-0 leading-tight">
                <p className="font-display text-lg font-bold tracking-tight">
                  Instruksi Pembayaran
                </p>
                <p className="truncate text-[11px] font-medium text-white/80">
                  {invoice.title}
                </p>
              </div>
            </div>
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              aria-label="Tutup pembayaran"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 disabled:opacity-50"
            >
              <Icon icon="solar:close-circle-linear" width={20} height={20} />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          {isCurrentMethodAvailable ? (
            <div className="flex items-start gap-2.5 rounded-xl border border-sea/25 bg-sea/10 px-3.5 py-2.5 text-xs leading-relaxed text-ink">
              <span className="mt-0.5 inline-flex shrink-0 text-sea">
                <Icon icon="solar:info-circle-bold-duotone" width={16} height={16} />
              </span>
              <div>
                {isCurrentMethodDummy ? (
                  <>
                    <span className="font-bold text-sea">Mode Simulasi (Dummy).</span>{" "}
                    Nomor/QR untuk metode ini belum diatur admin, sehingga masih menampilkan data contoh sementara.
                  </>
                ) : (
                  <>
                    <span className="font-bold text-sea">Rekening Sekolah.</span>{" "}
                    Setelah transfer/scan, klik tombol konfirmasi di bawah. Verifikasi otomatis bank belum aktif.
                  </>
                )}
              </div>
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-foam/80 px-4 py-3">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                Total Pembayaran
              </p>
              <p className="mt-0.5 text-2xl font-bold tracking-tight text-ink tabular-nums">
                {formatRupiah(invoice.amount)}
              </p>
              {invoice.studentName ? (
                <p className="mt-0.5 truncate text-xs text-muted">
                  {invoice.studentName}
                  {invoice.className ? ` · ${invoice.className}` : ""}
                </p>
              ) : null}
            </div>
            <div className="flex shrink-0 flex-col items-end gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-danger/15 px-2.5 py-1 text-[11px] font-bold text-danger tabular-nums">
                <Icon icon="solar:clock-circle-bold" width={13} height={13} />
                {formatCountdown(secondsLeft)}
              </span>
              <button
                type="button"
                onClick={() => copyText("amount", String(Math.round(invoice.amount)))}
                className="inline-flex cursor-pointer items-center gap-1 text-[11px] font-semibold text-sea hover:underline"
              >
                <Icon
                  icon={copiedKey === "amount" ? "solar:check-circle-bold" : "solar:copy-bold-duotone"}
                  width={13}
                  height={13}
                />
                {copiedKey === "amount" ? "Tersalin" : "Salin nominal"}
              </button>
            </div>
          </div>

          {loadingSettings ? (
            <p className="text-center text-xs text-muted">
              Memuat pengaturan pembayaran terbaru...
            </p>
          ) : !isCurrentMethodAvailable ? (
            <div className="rounded-2xl border border-danger/25 bg-danger/10 p-5 text-center text-xs leading-relaxed text-danger">
              Metode pembayaran <span className="font-bold">{methodCategoryLabel}</span> saat ini sedang dinonaktifkan oleh admin sekolah. Tutup jendela ini lalu pilih metode lain di halaman Keuangan.
            </div>
          ) : (
            <>
              {activeMethod === "va" && selectedVA ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {enabledVAs.map((bank) => {
                      const active = bank.id === selectedVA.id;
                      return (
                        <button
                          key={bank.id}
                          type="button"
                          onClick={() => setBankId(bank.id)}
                          className={`h-9 min-w-[74px] flex-1 cursor-pointer whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition ${
                            active
                              ? "border-sea bg-sea text-white shadow-xs"
                              : "border-line bg-surface text-ink hover:bg-foam"
                          }`}
                        >
                          {bank.bank_name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-line bg-foam/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        No. Virtual Account {selectedVA.bank_name}
                        {isVADummy ? " (Dummy)" : ""}
                      </p>
                      <span className="rounded-full bg-sea/15 px-2 py-0.5 text-[10px] font-bold text-sea">
                        {isVADummy ? "SIMULASI" : "AKTIF"}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="break-all font-mono text-lg font-bold tracking-wider text-ink tabular-nums sm:text-xl">
                        {formatSpacedDigits(displayVANumber)}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyText("va", displayVANumber)}
                        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-sea transition hover:bg-sea hover:text-white"
                      >
                        <Icon
                          icon={copiedKey === "va" ? "solar:check-circle-bold" : "solar:copy-bold-duotone"}
                          width={15}
                          height={15}
                        />
                        {copiedKey === "va" ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                    {selectedVA.account_holder ? (
                      <p className="mt-2 text-xs font-medium text-ink">
                        a.n. {selectedVA.account_holder}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {isVADummy
                        ? `Nomor ini masih contoh simulasi untuk pengujian. Transfer live melalui m-Banking atau ATM ${selectedVA.bank_name} akan aktif setelah admin mengisi nomor resmi.`
                        : `Silakan transfer tepat sebesar ${formatRupiah(invoice.amount)} melalui m-Banking atau ATM ${selectedVA.bank_name} ke nomor di atas.`}
                    </p>
                  </div>
                </div>
              ) : null}

              {activeMethod === "qris" && settings.qris.enabled ? (
                <div className="flex flex-col items-center rounded-2xl border border-line bg-foam/60 px-4 py-5 text-center">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="rounded-md bg-ink px-2 py-0.5 text-[11px] font-extrabold tracking-widest text-surface">
                      QRIS
                    </span>
                    <span className="rounded-full bg-sea/15 px-2 py-0.5 text-[10px] font-bold text-sea">
                      {customQrisImage || customQrisPayload ? "RESMI SEKOLAH" : "QR DUMMY"}
                    </span>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
                    {customQrisImage && !imgFailed ? (
                      <img
                        src={customQrisImage}
                        alt="QRIS Pembayaran Sekolah"
                        onError={() => setImgFailed(true)}
                        className="h-[208px] w-[208px] object-contain"
                      />
                    ) : customQrisImage && imgFailed ? (
                      <div className="flex h-[184px] w-[184px] flex-col items-center justify-center p-3 text-center text-xs text-slate-600">
                        <Icon icon="solar:danger-triangle-bold-duotone" width={28} height={28} />
                        <span className="mt-2">
                          Gambar QRIS gagal dimuat. Hubungi admin sekolah.
                        </span>
                      </div>
                    ) : (
                      <QRCodeSVG
                        value={customQrisPayload || dummyQrPayload}
                        size={184}
                        level="M"
                        bgColor="#ffffff"
                        fgColor="#0f2942"
                      />
                    )}
                  </div>

                  {customQrisImage && !imgFailed ? (
                    <a
                      href={customQrisImage}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-sea hover:underline"
                    >
                      <Icon icon="solar:maximize-square-bold-duotone" width={13} height={13} />
                      Buka gambar penuh
                    </a>
                  ) : null}

                  <p className="mt-3 text-sm font-bold text-ink">
                    {settings.qris.merchant_name || "ION EDU"}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">
                    {settings.qris.nmid
                      ? `NMID: ${settings.qris.nmid}`
                      : customQrisImage || customQrisPayload
                        ? ""
                        : "NMID: ID1020000000000 (Contoh)"}
                  </p>
                  <p className="mt-2 max-w-xs text-xs leading-relaxed text-muted">
                    {customQrisImage || customQrisPayload
                      ? `Scan QRIS di atas melalui aplikasi bank atau e-wallet dan bayar sesuai nominal ${formatRupiah(invoice.amount)}.`
                      : "QR ini berisi data simulasi pengujian dan tidak akan menarik saldo dari aplikasi bank atau e-wallet."}
                  </p>
                </div>
              ) : null}

              {activeMethod === "ewallet" && selectedWallet ? (
                <div className="space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {enabledEWallets.map((wallet) => {
                      const active = wallet.id === selectedWallet.id;
                      return (
                        <button
                          key={wallet.id}
                          type="button"
                          onClick={() => setWalletId(wallet.id)}
                          className={`h-9 min-w-[78px] flex-1 cursor-pointer whitespace-nowrap rounded-xl border px-3 text-xs font-bold transition ${
                            active
                              ? "border-sea bg-sea text-white shadow-xs"
                              : "border-line bg-surface text-ink hover:bg-foam"
                          }`}
                        >
                          {wallet.provider_name}
                        </button>
                      );
                    })}
                  </div>

                  <div className="rounded-2xl border border-line bg-foam/60 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                        Nomor / Kode {selectedWallet.provider_name}
                        {isWalletDummy ? " (Dummy)" : ""}
                      </p>
                      <span className="rounded-full bg-sea/15 px-2 py-0.5 text-[10px] font-bold text-sea">
                        {isWalletDummy ? "SIMULASI" : "AKTIF"}
                      </span>
                    </div>
                    <div className="mt-2 flex items-center justify-between gap-3">
                      <p className="break-all font-mono text-lg font-bold tracking-wider text-ink tabular-nums sm:text-xl">
                        {formatSpacedDigits(displayWalletCode)}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyText("wallet", displayWalletCode)}
                        className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-sea transition hover:bg-sea hover:text-white"
                      >
                        <Icon
                          icon={copiedKey === "wallet" ? "solar:check-circle-bold" : "solar:copy-bold-duotone"}
                          width={15}
                          height={15}
                        />
                        {copiedKey === "wallet" ? "Tersalin" : "Salin"}
                      </button>
                    </div>
                    {selectedWallet.account_holder ? (
                      <p className="mt-2 text-xs font-medium text-ink">
                        a.n. {selectedWallet.account_holder}
                      </p>
                    ) : null}
                    <p className="mt-2 text-xs leading-relaxed text-muted">
                      {isWalletDummy
                        ? `Nomor ${selectedWallet.provider_name} ini masih contoh simulasi pengujian.`
                        : `Kirim sebesar ${formatRupiah(invoice.amount)} ke akun ${selectedWallet.provider_name} di atas.`}
                    </p>
                  </div>
                </div>
              ) : null}

              {settings.notes ? (
                <div className="rounded-xl border border-line bg-foam/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted">
                  <span className="font-semibold text-ink">Catatan Sekolah: </span>
                  {settings.notes}
                </div>
              ) : null}
            </>
          )}

          {errorMsg ? (
            <div className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger">
              {errorMsg}
            </div>
          ) : null}

          <div className="grid grid-cols-1 gap-2 pt-1 sm:grid-cols-2">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-foam disabled:cursor-not-allowed disabled:opacity-60"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={submitting || loadingSettings || !isCurrentMethodAvailable}
              onClick={() => void handleConfirm()}
              className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-sea px-4 text-sm font-semibold text-white shadow-xs transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <span className="inline-flex shrink-0">
                <Icon icon="solar:check-circle-bold-duotone" width={18} height={18} />
              </span>
              {submitting
                ? "Memproses..."
                : !isCurrentMethodAvailable
                  ? "Metode Nonaktif"
                  : isCurrentMethodDummy
                    ? "Sudah Bayar (Simulasi)"
                    : "Konfirmasi Sudah Bayar"}
            </button>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
