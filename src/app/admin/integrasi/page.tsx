"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { Modal } from "@/components/ui/Modal";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type IntegrationItem = {
  id?: string;
  provider?: string;
  name?: string;
  category?: string;
  description?: string;
  connected?: boolean;
  is_connected?: boolean;
  enabled?: boolean;
  is_active?: boolean;
  active?: boolean;
  status?: string;
  state?: string;
  config?: Record<string, unknown>;
  updated_at?: string;
};

type ProviderField = {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  required?: boolean;
};

const PROVIDER_FIELDS: Record<
  string,
  {
    title: string;
    helper: string;
    fields: ProviderField[];
  }
> = {
  midtrans: {
    title: "Konfigurasi Midtrans Payment Gateway",
    helper:
      "Salin kredensial dari Midtrans Dashboard → Settings → Access Keys untuk mengaktifkan pembayaran VA, QRIS, dan e-wallet.",
    fields: [
      {
        key: "merchant_id",
        label: "Merchant ID",
        placeholder: "Contoh: G123456789",
        required: true,
      },
      {
        key: "client_key",
        label: "Client Key",
        placeholder: "SB-Mid-client-xxxxxxxxxxxx",
        required: true,
      },
      {
        key: "server_key",
        label: "Server Key",
        placeholder: "SB-Mid-server-xxxxxxxxxxxx",
        secret: true,
        required: true,
      },
    ],
  },
  xendit: {
    title: "Konfigurasi Xendit Payment Gateway",
    helper:
      "Masukkan Secret API Key dan Callback Verification Token dari Xendit Dashboard → Settings → Developers.",
    fields: [
      {
        key: "secret_api_key",
        label: "Secret API Key",
        placeholder: "xnd_development_xxxxxxxxxxxx",
        secret: true,
        required: true,
      },
      {
        key: "webhook_token",
        label: "Webhook Verification Token",
        placeholder: "Token verifikasi callback Xendit",
        secret: true,
        required: true,
      },
    ],
  },
  whatsapp: {
    title: "Konfigurasi WhatsApp Business API",
    helper:
      "Masukkan kredensial WhatsApp Cloud API (Meta for Developers) atau gateway WhatsApp resmi sekolah untuk pengiriman notifikasi otomatis.",
    fields: [
      {
        key: "phone_number_id",
        label: "Phone Number ID",
        placeholder: "Contoh: 109876543210123",
        required: true,
      },
      {
        key: "business_account_id",
        label: "WhatsApp Business Account ID",
        placeholder: "Contoh: 987654321098765",
        required: true,
      },
      {
        key: "access_token",
        label: "Permanent Access Token / API Key",
        placeholder: "EAABsbCS1iHgBO...",
        secret: true,
        required: true,
      },
    ],
  },
  google_classroom: {
    title: "Konfigurasi Google Classroom OAuth",
    helper:
      "Masukkan OAuth 2.0 Client ID dan Client Secret dari Google Cloud Console untuk sinkronisasi kelas, tugas, dan nilai.",
    fields: [
      {
        key: "client_id",
        label: "Google OAuth Client ID",
        placeholder: "123456789-xxxx.apps.googleusercontent.com",
        required: true,
      },
      {
        key: "client_secret",
        label: "Google OAuth Client Secret",
        placeholder: "GOCSPX-xxxxxxxxxxxx",
        secret: true,
        required: true,
      },
      {
        key: "workspace_domain",
        label: "Domain Google Workspace Sekolah (Opsional)",
        placeholder: "Contoh: sekolah.sch.id",
      },
    ],
  },
};

function normalizeProviderKey(item: IntegrationItem): string {
  const raw = (item.provider || item.id || item.name || "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "_");
  if (raw.includes("whatsapp")) return "whatsapp";
  if (raw.includes("classroom") || raw.includes("google")) return "google_classroom";
  if (raw.includes("midtrans")) return "midtrans";
  if (raw.includes("xendit")) return "xendit";
  return raw;
}

function isConnected(item: IntegrationItem): boolean {
  if (typeof item.connected === "boolean") return item.connected;
  if (typeof item.is_connected === "boolean") return item.is_connected;
  if (typeof item.enabled === "boolean") return item.enabled;
  if (typeof item.is_active === "boolean") return item.is_active;
  if (typeof item.active === "boolean") return item.active;
  const s = (item.status || item.state || "").toLowerCase();
  return s === "connected" || s === "active" || s === "enabled" || s === "terhubung";
}

function maskSecret(val: string): string {
  if (!val) return "";
  if (val.length <= 8) return "••••••••";
  return `${val.slice(0, 4)}••••••••${val.slice(-4)}`;
}

export default function AdminIntegrasiPage() {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  // State modal kredensial
  const [activeModalItem, setActiveModalItem] = useState<IntegrationItem | null>(null);
  const [envMode, setEnvMode] = useState<"sandbox" | "production">("sandbox");
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [modalError, setModalError] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);

  // Simpan state koneksi & config lokal per provider sebagai fallback sinkronisasi UI
  const [localState, setLocalState] = useState<
    Record<string, { connected: boolean; mode: string; config: Record<string, string> }>
  >({});

  useEffect(() => {
    try {
      const saved = localStorage.getItem("ion_edu_integrations_state");
      if (saved) {
        setLocalState(JSON.parse(saved));
      }
    } catch {
      // abaikan jika storage tidak tersedia
    }
  }, []);

  const persistLocal = useCallback(
    (
      next: Record<
        string,
        { connected: boolean; mode: string; config: Record<string, string> }
      >,
    ) => {
      setLocalState(next);
      try {
        localStorage.setItem("ion_edu_integrations_state", JSON.stringify(next));
      } catch {
        // abaikan
      }
    },
    [],
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<
        IntegrationItem[] | { items?: IntegrationItem[]; integrations?: IntegrationItem[] }
      >("/admin/integrations");
      const list = Array.isArray(res)
        ? res
        : (res.items ?? res.integrations ?? []);
      setItems(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memuat daftar integrasi",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  function openConnectModal(item: IntegrationItem) {
    const pKey = normalizeProviderKey(item);
    const existingLocal = localState[pKey];
    const existingCfg = (item.config || existingLocal?.config || {}) as Record<
      string,
      string
    >;

    const spec = PROVIDER_FIELDS[pKey] || {
      title: `Konfigurasi ${item.name || item.provider || "Integrasi"}`,
      helper: "Masukkan kredensial API dari penyedia layanan untuk menghubungkan sistem.",
      fields: [
        {
          key: "api_key",
          label: "API Key / Access Token",
          placeholder: "Masukkan API Key",
          secret: true,
          required: true,
        },
      ],
    };

    const initial: Record<string, string> = {};
    for (const f of spec.fields) {
      initial[f.key] = typeof existingCfg[f.key] === "string" ? existingCfg[f.key] : "";
    }

    setFormValues(initial);
    setEnvMode(
      (existingCfg.mode === "production" || existingLocal?.mode === "production"
        ? "production"
        : "sandbox"),
    );
    setModalError("");
    setActiveModalItem(item);
  }

  async function handleSaveConnection(e: React.FormEvent) {
    e.preventDefault();
    if (!activeModalItem) return;

    const providerKey = (
      activeModalItem.provider ||
      activeModalItem.id ||
      normalizeProviderKey(activeModalItem)
    ).trim();
    const normKey = normalizeProviderKey(activeModalItem);
    const spec = PROVIDER_FIELDS[normKey];

    if (spec) {
      for (const f of spec.fields) {
        if (f.required && !(formValues[f.key] || "").trim()) {
          setModalError(`Field "${f.label}" wajib diisi sebelum menghubungkan.`);
          return;
        }
      }
    }

    setSavingConfig(true);
    setModalError("");
    setError("");
    setNotice("");

    const payloadConfig: Record<string, string> = {
      mode: envMode,
      ...Object.fromEntries(
        Object.entries(formValues).map(([k, v]) => [k, v.trim()]),
      ),
    };

    try {
      await api(`/admin/integrations/${encodeURIComponent(providerKey)}/connect`, {
        method: "PUT",
        body: JSON.stringify({
          enabled: true,
          connected: true,
          mode: envMode,
          config: payloadConfig,
        }),
      });

      const nextLocal = {
        ...localState,
        [normKey]: {
          connected: true,
          mode: envMode,
          config: payloadConfig,
        },
      };
      persistLocal(nextLocal);

      const label = activeModalItem.name || activeModalItem.provider || "Integrasi";
      setNotice(
        `Integrasi ${label} (${envMode === "production" ? "Production" : "Sandbox"}) berhasil dikonfigurasi dan dihubungkan.`,
      );
      setActiveModalItem(null);
      await load();
    } catch (err) {
      setModalError(
        err instanceof Error ? err.message : "Gagal menyimpan kredensial integrasi",
      );
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleDisconnect(item: IntegrationItem) {
    const providerKey = (
      item.provider ||
      item.id ||
      normalizeProviderKey(item)
    ).trim();
    const normKey = normalizeProviderKey(item);
    setBusyId(providerKey);
    setError("");
    setNotice("");
    try {
      await api(`/admin/integrations/${encodeURIComponent(providerKey)}/disconnect`, {
        method: "POST",
        body: JSON.stringify({}),
      });

      const nextLocal = {
        ...localState,
        [normKey]: {
          connected: false,
          mode: localState[normKey]?.mode || "sandbox",
          config: localState[normKey]?.config || {},
        },
      };
      persistLocal(nextLocal);

      const label = item.name || item.provider || "Integrasi";
      setNotice(`Integrasi ${label} berhasil diputuskan.`);
      await load();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memutuskan integrasi",
      );
    } finally {
      setBusyId("");
    }
  }

  const activeSpec = activeModalItem
    ? PROVIDER_FIELDS[normalizeProviderKey(activeModalItem)] || {
        title: `Konfigurasi ${activeModalItem.name || activeModalItem.provider || "Integrasi"}`,
        helper: "Masukkan kredensial API layanan eksternal.",
        fields: [
          {
            key: "api_key",
            label: "API Key / Token",
            placeholder: "Masukkan kredensial",
            secret: true,
            required: true,
          },
        ],
      }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrasi Layanan"
        description="Hubungkan kredensial API layanan eksternal untuk otomatisasi pembayaran SPP, notifikasi WhatsApp, dan sinkronisasi kelas."
        actions={[
          {
            label: "Muat Ulang",
            icon: "solar:refresh-bold-duotone",
            variant: "secondary",
            onClick: () => void load(),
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

      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-44 animate-pulse rounded-2xl border border-line bg-surface"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyHint
          icon="solar:link-circle-bold-duotone"
          title="Belum ada katalog integrasi"
          description="Daftar layanan eksternal belum tersedia."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const normKey = normalizeProviderKey(item);
            const providerKey = item.provider || item.id || normKey;
            const localInfo = localState[normKey];
            const connected =
              typeof localInfo?.connected === "boolean"
                ? localInfo.connected
                : isConnected(item);
            const isBusy = busyId === providerKey;
            const savedCfg = (item.config || localInfo?.config || {}) as Record<
              string,
              string
            >;
            const modeLabel =
              (savedCfg.mode || localInfo?.mode) === "production"
                ? "Production"
                : "Sandbox";

            return (
              <div
                key={providerKey}
                className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-6 shadow-xs transition hover:border-sea/30"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-display text-lg font-bold text-ink">
                        {item.name || item.provider || "Integrasi"}
                      </h2>
                      {item.category ? (
                        <p className="mt-0.5 text-xs font-semibold text-sea">
                          {item.category}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      {connected ? (
                        <Badge tone="muted">{modeLabel}</Badge>
                      ) : null}
                      <Badge tone={connected ? "success" : "muted"}>
                        {connected ? "Terhubung" : "Belum Terhubung"}
                      </Badge>
                    </div>
                  </div>

                  {item.description ? (
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {item.description}
                    </p>
                  ) : null}

                  {connected && Object.keys(savedCfg).length > 0 ? (
                    <div className="mt-4 rounded-xl border border-line bg-foam/70 px-3.5 py-2.5 text-xs text-muted">
                      <p className="font-semibold text-ink">Kredensial Aktif:</p>
                      <div className="mt-1 space-y-0.5 font-mono text-[11px]">
                        {Object.entries(savedCfg)
                          .filter(([k, v]) => k !== "mode" && Boolean(v))
                          .slice(0, 2)
                          .map(([k, v]) => (
                            <p key={k} className="truncate">
                              {k}:{" "}
                              <span className="text-ink">
                                {k.includes("secret") ||
                                k.includes("token") ||
                                k.includes("key")
                                  ? maskSecret(String(v))
                                  : String(v)}
                              </span>
                            </p>
                          ))}
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="mt-5 flex flex-wrap items-center justify-end gap-2 border-t border-line/70 pt-4">
                  {connected ? (
                    <>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => openConnectModal(item)}
                      >
                        <Icon icon="solar:settings-bold-duotone" width={16} height={16} />
                        Atur Kredensial
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        disabled={isBusy}
                        onClick={() => void handleDisconnect(item)}
                      >
                        {isBusy ? "Memproses..." : "Putuskan"}
                      </Button>
                    </>
                  ) : (
                    <Button
                      variant="primary"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => openConnectModal(item)}
                    >
                      <Icon icon="solar:link-bold-duotone" width={16} height={16} />
                      Hubungkan
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={Boolean(activeModalItem)}
        onClose={() => !savingConfig && setActiveModalItem(null)}
        title={activeSpec?.title || "Konfigurasi Integrasi"}
      >
        {activeSpec ? (
          <form onSubmit={handleSaveConnection} className="space-y-4">
            <p className="text-xs leading-relaxed text-muted">
              {activeSpec.helper}
            </p>

            {modalError ? (
              <div className="rounded-xl border border-danger/25 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger">
                {modalError}
              </div>
            ) : null}

            <div>
              <label className="block text-xs font-semibold text-ink">
                Lingkungan (Environment)
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setEnvMode("sandbox")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    envMode === "sandbox"
                      ? "border-[#126AC8] bg-[#126AC8] text-white"
                      : "border-line bg-foam text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                  }`}
                >
                  Sandbox / Uji Coba
                </button>
                <button
                  type="button"
                  onClick={() => setEnvMode("production")}
                  className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                    envMode === "production"
                      ? "border-[#126AC8] bg-[#126AC8] text-white"
                      : "border-line bg-foam text-[#126AC8] hover:bg-[#126AC8] hover:text-white"
                  }`}
                >
                  Production / Live
                </button>
              </div>
            </div>

            {activeSpec.fields.map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-semibold text-ink">
                  {field.label}{" "}
                  {field.required ? <span className="text-danger">*</span> : null}
                </label>
                <input
                  type={field.secret ? "password" : "text"}
                  value={formValues[field.key] || ""}
                  onChange={(e) =>
                    setFormValues((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  placeholder={field.placeholder}
                  className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 font-mono text-xs text-ink outline-none transition focus:border-[#126AC8]"
                />
              </div>
            ))}

            <div className="flex justify-end gap-2 border-t border-line pt-4">
              <Button
                type="button"
                variant="secondary"
                disabled={savingConfig}
                onClick={() => setActiveModalItem(null)}
              >
                Batal
              </Button>
              <Button type="submit" variant="primary" disabled={savingConfig}>
                {savingConfig ? "Menyimpan..." : "Simpan & Hubungkan"}
              </Button>
            </div>
          </form>
        ) : null}
      </Modal>
    </div>
  );
}
