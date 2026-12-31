"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { Icon } from "@/components/ui/Icon";
import { api } from "@/lib/api";
import {
  DEFAULT_PAYMENT_SETTINGS,
  safePaymentImageUrl,
  type PaymentEWallet,
  type PaymentSettings,
  type PaymentVAAccount,
} from "@/lib/payment-settings";
import { readStoredTheme, THEME_EVENT, type ThemeMode } from "@/lib/theme";

type TabId = "va" | "qris" | "ewallet";

type Props = {
  open: boolean;
  onClose: () => void;
  onSaved: (message: string) => void;
};

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: "va", label: "Virtual Account", icon: "solar:card-bold-duotone" },
  { id: "qris", label: "QRIS", icon: "solar:qr-code-bold-duotone" },
  { id: "ewallet", label: "E-Wallet", icon: "solar:wallet-bold-duotone" },
];

const MAX_QRIS_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp", "image/gif"]);

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function AdminPaymentSettingsModal({ open, onClose, onSaved }: Props) {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>("light");
  const [tab, setTab] = useState<TabId>("va");
  const [form, setForm] = useState<PaymentSettings>(DEFAULT_PAYMENT_SETTINGS);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  const busyRef = useRef(false);

  onCloseRef.current = onClose;
  busyRef.current = saving || uploading;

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
    setTheme(readStoredTheme());
    setErrorMsg("");
    setTab("va");

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    let cancelled = false;
    setLoading(true);
    api<PaymentSettings>("/admin/payment-settings")
      .then((res) => {
        if (cancelled) return;
        setForm({
          is_configured: Boolean(res?.is_configured),
          qris: {
            enabled: res?.qris?.enabled ?? true,
            merchant_name: res?.qris?.merchant_name ?? "ION EDU",
            nmid: res?.qris?.nmid ?? "",
            image_url: res?.qris?.image_url ?? "",
            payload: res?.qris?.payload ?? "",
          },
          va_accounts: Array.isArray(res?.va_accounts) ? res.va_accounts : [],
          ewallets: Array.isArray(res?.ewallets) ? res.ewallets : [],
          notes: res?.notes ?? "",
          updated_at: res?.updated_at ?? null,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMsg(
          err instanceof Error ? err.message : "Gagal memuat pengaturan pembayaran.",
        );
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busyRef.current) onCloseRef.current();
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      cancelled = true;
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  if (!mounted || !open) return null;

  function updateVA(id: string, patch: Partial<PaymentVAAccount>) {
    setForm((prev) => ({
      ...prev,
      va_accounts: prev.va_accounts.map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      ),
    }));
  }

  function addVA() {
    setForm((prev) => ({
      ...prev,
      va_accounts: [
        ...prev.va_accounts,
        {
          id: makeId("va"),
          bank_name: "",
          account_number: "",
          account_holder: prev.qris.merchant_name || "",
          enabled: true,
        },
      ],
    }));
  }

  function removeVA(id: string) {
    setForm((prev) => ({
      ...prev,
      va_accounts: prev.va_accounts.filter((row) => row.id !== id),
    }));
  }

  function updateEWallet(id: string, patch: Partial<PaymentEWallet>) {
    setForm((prev) => ({
      ...prev,
      ewallets: prev.ewallets.map((row) =>
        row.id === id ? { ...row, ...patch } : row,
      ),
    }));
  }

  function addEWallet() {
    setForm((prev) => ({
      ...prev,
      ewallets: [
        ...prev.ewallets,
        {
          id: makeId("ew"),
          provider_name: "",
          account_number: "",
          account_holder: prev.qris.merchant_name || "",
          enabled: true,
        },
      ],
    }));
  }

  function removeEWallet(id: string) {
    setForm((prev) => ({
      ...prev,
      ewallets: prev.ewallets.filter((row) => row.id !== id),
    }));
  }

  async function handleUploadQRIS(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const extOk = /\.(png|jpe?g|webp|gif)$/i.test(file.name);
    if (!ALLOWED_TYPES.has(file.type) && !extOk) {
      setErrorMsg("Format gambar QRIS harus PNG, JPG, WEBP, atau GIF.");
      return;
    }
    if (file.size > MAX_QRIS_BYTES) {
      setErrorMsg("Ukuran gambar QRIS maksimal 2 MB.");
      return;
    }

    setUploading(true);
    setErrorMsg("");
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === "string") resolve(reader.result);
          else reject(new Error("Gagal membaca file gambar."));
        };
        reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
        reader.readAsDataURL(file);
      });

      const res = await api<{ url?: string; qris_image_url?: string }>(
        "/admin/payment-settings/qris-image",
        {
          method: "POST",
          body: JSON.stringify({ data_url: dataUrl }),
        },
      );
      const uploadedUrl = res?.qris_image_url || res?.url || "";
      if (!uploadedUrl) {
        throw new Error("Server tidak mengembalikan URL gambar QRIS.");
      }
      setForm((prev) => ({
        ...prev,
        qris: { ...prev.qris, image_url: uploadedUrl, enabled: true },
      }));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal mengunggah gambar QRIS.",
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleSave() {
    if (saving || uploading) return;
    setErrorMsg("");

    const badVA = form.va_accounts.find((v) => v.enabled && !v.bank_name.trim());
    if (badVA) {
      setTab("va");
      setErrorMsg("Nama bank pada baris Virtual Account yang aktif wajib diisi.");
      return;
    }
    const badEW = form.ewallets.find((w) => w.enabled && !w.provider_name.trim());
    if (badEW) {
      setTab("ewallet");
      setErrorMsg("Nama provider pada baris E-Wallet yang aktif wajib diisi.");
      return;
    }

    setSaving(true);
    try {
      const saved = await api<PaymentSettings>("/admin/payment-settings", {
        method: "PUT",
        body: JSON.stringify({
          qris: {
            enabled: form.qris.enabled,
            merchant_name: form.qris.merchant_name.trim(),
            nmid: form.qris.nmid.trim(),
            image_url: form.qris.image_url.trim(),
            payload: form.qris.payload.trim(),
          },
          va_accounts: form.va_accounts.map((v) => ({
            ...v,
            bank_name: v.bank_name.trim(),
            account_number: v.account_number.trim(),
            account_holder: v.account_holder.trim(),
          })),
          ewallets: form.ewallets.map((w) => ({
            ...w,
            provider_name: w.provider_name.trim(),
            account_number: w.account_number.trim(),
            account_holder: w.account_holder.trim(),
          })),
          notes: form.notes.trim(),
        }),
      });
      setForm(saved);
      onSaved("Pengaturan QRIS, Virtual Account, dan E-Wallet berhasil disimpan.");
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan pembayaran.",
      );
    } finally {
      setSaving(false);
    }
  }

  const previewQrisUrl = safePaymentImageUrl(form.qris.image_url);
  const previewPayload = form.qris.payload.trim();
  const inputCls =
    "h-9 w-full rounded-xl border border-line bg-surface px-3 text-sm text-ink focus:border-sea focus:outline-none";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Atur Metode Pembayaran"
      onClick={() => {
        if (!saving && !uploading) onClose();
      }}
      className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-xs sm:items-center sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[660px] overflow-hidden rounded-[24px] border border-line bg-surface text-ink shadow-2xl"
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
            <div className="min-w-0">
              <p className="font-display text-lg font-bold tracking-tight">
                Pengaturan Pembayaran Sekolah
              </p>
              <p className="mt-0.5 text-xs text-white/80">
                Ubah nomor Virtual Account, QRIS, dan E-Wallet yang tampil di halaman Orang Tua.
              </p>
            </div>
            <button
              type="button"
              disabled={saving || uploading}
              onClick={onClose}
              aria-label="Tutup pengaturan pembayaran"
              className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-white/15 text-white transition hover:bg-white/25 disabled:opacity-50"
            >
              <Icon icon="solar:close-circle-linear" width={20} height={20} />
            </button>
          </div>
        </div>

        <div className="space-y-4 p-5 sm:p-6">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl border border-line bg-foam/60 p-1">
            {TABS.map((item) => {
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex min-h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold transition ${
                    active
                      ? "bg-sea text-white shadow-xs"
                      : "text-muted hover:bg-surface hover:text-ink"
                  }`}
                >
                  <span className="inline-flex shrink-0">
                    <Icon icon={item.icon} width={15} height={15} />
                  </span>
                  <span>{item.id === "va" ? "VA" : item.label}</span>
                </button>
              );
            })}
          </div>

          {errorMsg ? (
            <div
              role="alert"
              className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger"
            >
              <Icon icon="solar:danger-triangle-bold-duotone" width={16} height={16} />
              <span>{errorMsg}</span>
            </div>
          ) : null}

          {loading ? (
            <div className="rounded-2xl border border-line bg-foam/60 px-4 py-10 text-center text-sm text-muted">
              Memuat pengaturan pembayaran...
            </div>
          ) : (
            <>
              {tab === "va" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      Kosongkan nomor jika masih ingin memakai nomor simulasi (dummy).
                    </p>
                    <button
                      type="button"
                      onClick={addVA}
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-line bg-foam px-2.5 text-xs font-semibold text-sea transition hover:bg-sea hover:text-white"
                    >
                      <Icon icon="solar:add-circle-bold-duotone" width={15} height={15} />
                      Tambah Bank
                    </button>
                  </div>

                  <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                    {form.va_accounts.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                        Belum ada rekening Virtual Account. Klik Tambah Bank.
                      </div>
                    ) : (
                      form.va_accounts.map((row) => (
                        <div
                          key={row.id}
                          className="rounded-2xl border border-line bg-foam/60 p-3"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                              <input
                                type="checkbox"
                                checked={row.enabled}
                                onChange={(e) =>
                                  updateVA(row.id, { enabled: e.target.checked })
                                }
                                className="h-4 w-4 accent-sea"
                              />
                              Aktifkan
                            </label>
                            <button
                              type="button"
                              onClick={() => removeVA(row.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-danger transition hover:bg-danger/10"
                            >
                              <Icon icon="solar:trash-bin-trash-bold-duotone" width={14} height={14} />
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Nama Bank
                              </span>
                              <input
                                value={row.bank_name}
                                onChange={(e) =>
                                  updateVA(row.id, { bank_name: e.target.value })
                                }
                                placeholder="Mis. BCA"
                                className={inputCls}
                              />
                            </div>
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Nomor Virtual Account
                              </span>
                              <input
                                value={row.account_number}
                                onChange={(e) =>
                                  updateVA(row.id, { account_number: e.target.value })
                                }
                                placeholder="Mis. 88010123456789"
                                className={`${inputCls} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Atas Nama (Opsional)
                              </span>
                              <input
                                value={row.account_holder}
                                onChange={(e) =>
                                  updateVA(row.id, { account_holder: e.target.value })
                                }
                                placeholder="Mis. Yayasan ION EDU"
                                className={inputCls}
                              />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}

              {tab === "qris" ? (
                <div className="space-y-3">
                  <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                    <input
                      type="checkbox"
                      checked={form.qris.enabled}
                      onChange={(e) =>
                        setForm((prev) => ({
                          ...prev,
                          qris: { ...prev.qris, enabled: e.target.checked },
                        }))
                      }
                      className="h-4 w-4 accent-sea"
                    />
                    Aktifkan metode pembayaran QRIS
                  </label>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <span className="mb-1 block text-[11px] font-semibold text-muted">
                        Nama Merchant
                      </span>
                      <input
                        value={form.qris.merchant_name}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            qris: { ...prev.qris, merchant_name: e.target.value },
                          }))
                        }
                        placeholder="Mis. SMA ION EDU"
                        className={inputCls}
                      />
                    </div>
                    <div>
                      <span className="mb-1 block text-[11px] font-semibold text-muted">
                        NMID (Opsional)
                      </span>
                      <input
                        value={form.qris.nmid}
                        onChange={(e) =>
                          setForm((prev) => ({
                            ...prev,
                            qris: { ...prev.qris, nmid: e.target.value },
                          }))
                        }
                        placeholder="Mis. ID1020000000000"
                        className={`${inputCls} font-mono`}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 rounded-2xl border border-line bg-foam/60 p-4 sm:grid-cols-[164px_1fr]">
                    <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-2.5">
                      {previewQrisUrl ? (
                        <img
                          src={previewQrisUrl}
                          alt="Preview QRIS"
                          className="h-[140px] w-[140px] object-contain"
                        />
                      ) : previewPayload ? (
                        <QRCodeSVG
                          value={previewPayload}
                          size={140}
                          level="M"
                          bgColor="#ffffff"
                          fgColor="#0f2942"
                        />
                      ) : (
                        <div className="flex h-[140px] w-[140px] flex-col items-center justify-center text-center text-[11px] text-slate-500">
                          <Icon icon="solar:qr-code-bold-duotone" width={36} height={36} />
                          <span className="mt-1">Belum ada QRIS</span>
                        </div>
                      )}
                    </div>

                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          ref={fileRef}
                          type="file"
                          accept="image/png,image/jpeg,image/webp,image/gif"
                          onChange={(e) => void handleUploadQRIS(e)}
                          className="hidden"
                        />
                        <button
                          type="button"
                          disabled={uploading}
                          onClick={() => fileRef.current?.click()}
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl bg-sea px-3 text-xs font-semibold text-white shadow-xs transition hover:brightness-110 disabled:opacity-60"
                        >
                          <Icon icon="solar:upload-minimalistic-bold-duotone" width={15} height={15} />
                          {uploading ? "Mengunggah..." : "Upload Gambar QRIS"}
                        </button>
                        {form.qris.image_url ? (
                          <button
                            type="button"
                            disabled={uploading}
                            onClick={() =>
                              setForm((prev) => ({
                                ...prev,
                                qris: { ...prev.qris, image_url: "" },
                              }))
                            }
                            className="inline-flex h-9 cursor-pointer items-center gap-1 whitespace-nowrap rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-danger transition hover:bg-danger/10"
                          >
                            <Icon icon="solar:trash-bin-trash-bold-duotone" width={14} height={14} />
                            Hapus Gambar
                          </button>
                        ) : null}
                      </div>
                      <p className="text-[11px] leading-relaxed text-muted">
                        PNG/JPG/WEBP/GIF maksimal 2 MB. Jika gambar diunggah, gambar ini yang akan tampil di halaman Orang Tua.
                      </p>

                      <div>
                        <span className="mb-1 block text-[11px] font-semibold text-muted">
                          Teks Payload QRIS (Opsional, dipakai jika gambar kosong)
                        </span>
                        <textarea
                          rows={2}
                          value={form.qris.payload}
                          onChange={(e) =>
                            setForm((prev) => ({
                              ...prev,
                              qris: { ...prev.qris, payload: e.target.value },
                            }))
                          }
                          placeholder="00020101021126..."
                          className="w-full rounded-xl border border-line bg-surface px-3 py-2 font-mono text-xs text-ink focus:border-sea focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </div>
              ) : null}

              {tab === "ewallet" ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs text-muted">
                      Kosongkan nomor jika masih ingin memakai kode simulasi (dummy).
                    </p>
                    <button
                      type="button"
                      onClick={addEWallet}
                      className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-line bg-foam px-2.5 text-xs font-semibold text-sea transition hover:bg-sea hover:text-white"
                    >
                      <Icon icon="solar:add-circle-bold-duotone" width={15} height={15} />
                      Tambah E-Wallet
                    </button>
                  </div>

                  <div className="max-h-[300px] space-y-2.5 overflow-y-auto pr-1">
                    {form.ewallets.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-line p-4 text-center text-xs text-muted">
                        Belum ada akun E-Wallet. Klik Tambah E-Wallet.
                      </div>
                    ) : (
                      form.ewallets.map((row) => (
                        <div
                          key={row.id}
                          className="rounded-2xl border border-line bg-foam/60 p-3"
                        >
                          <div className="mb-2 flex items-center justify-between gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-ink">
                              <input
                                type="checkbox"
                                checked={row.enabled}
                                onChange={(e) =>
                                  updateEWallet(row.id, { enabled: e.target.checked })
                                }
                                className="h-4 w-4 accent-sea"
                              />
                              Aktifkan
                            </label>
                            <button
                              type="button"
                              onClick={() => removeEWallet(row.id)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-danger transition hover:bg-danger/10"
                            >
                              <Icon icon="solar:trash-bin-trash-bold-duotone" width={14} height={14} />
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-2 sm:grid-cols-3">
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Provider
                              </span>
                              <input
                                value={row.provider_name}
                                onChange={(e) =>
                                  updateEWallet(row.id, { provider_name: e.target.value })
                                }
                                placeholder="Mis. GoPay"
                                className={inputCls}
                              />
                            </div>
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Nomor E-Wallet / Kode Bayar
                              </span>
                              <input
                                value={row.account_number}
                                onChange={(e) =>
                                  updateEWallet(row.id, { account_number: e.target.value })
                                }
                                placeholder="Mis. 081234567890"
                                className={`${inputCls} font-mono tabular-nums`}
                              />
                            </div>
                            <div>
                              <span className="mb-1 block text-[11px] font-semibold text-muted">
                                Atas Nama (Opsional)
                              </span>
                              <input
                                value={row.account_holder}
                                onChange={(e) =>
                                  updateEWallet(row.id, { account_holder: e.target.value })
                                }
                                placeholder="Mis. Bendahara Sekolah"
                                className={inputCls}
                              />
                            </div>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : null}

              <div>
                <span className="mb-1 block text-[11px] font-semibold text-muted">
                  Catatan / Instruksi Tambahan (Opsional)
                </span>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, notes: e.target.value }))
                  }
                  placeholder="Mis. Cantumkan nama siswa & kelas pada berita transfer atau kirim bukti ke WhatsApp TU."
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2 text-xs text-ink focus:border-sea focus:outline-none"
                />
              </div>
            </>
          )}

          <div className="flex flex-col gap-2 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-[11px] text-muted">
              {form.updated_at
                ? `Terakhir disimpan: ${new Date(form.updated_at).toLocaleString("id-ID")}`
                : "Belum pernah diubah (memakai pengaturan bawaan)."}
            </p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={saving || uploading}
                onClick={onClose}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center whitespace-nowrap rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition hover:bg-foam disabled:opacity-60"
              >
                Batal
              </button>
              <button
                type="button"
                disabled={loading || saving || uploading}
                onClick={() => void handleSave()}
                className="inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-sea px-4 text-sm font-semibold text-white shadow-xs transition hover:brightness-110 disabled:opacity-60"
              >
                <Icon icon="solar:diskette-bold-duotone" width={16} height={16} />
                {saving ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
