"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { api } from "@/lib/api";

type IntegrationItem = {
  id: string;
  provider?: string;
  name?: string;
  category?: string;
  description?: string;
  connected?: boolean;
  status?: string;
};

function isConnected(item: IntegrationItem): boolean {
  if (typeof item.connected === "boolean") return item.connected;
  const s = (item.status || "").toLowerCase();
  return s === "connected" || s === "active" || s === "terhubung";
}

export default function AdminIntegrasiPage() {
  const [items, setItems] = useState<IntegrationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const res = await api<IntegrationItem[] | { items?: IntegrationItem[]; integrations?: IntegrationItem[] }>(
        "/admin/integrations",
      );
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

  async function handleToggle(item: IntegrationItem) {
    const connected = isConnected(item);
    const action = connected ? "disconnect" : "connect";
    setBusyId(item.id);
    setError("");
    setNotice("");
    try {
      await api(`/admin/integrations/${item.id}/${action}`, {
        method: "POST",
        body: JSON.stringify({}),
      });
      const label = item.name || item.provider || "Integrasi";
      setNotice(
        connected
          ? `Integrasi ${label} berhasil diputuskan.`
          : `Integrasi ${label} berhasil dihubungkan.`,
      );
      await load();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal memperbarui status integrasi",
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrasi Layanan"
        description="Hubungkan atau putuskan integrasi layanan eksternal untuk notifikasi, pembayaran, dan sinkronisasi data."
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
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="soft-panel h-36 animate-pulse rounded-2xl bg-white/60" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyHint
          title="Belum ada integrasi tersedia"
          description="Daftar layanan integrasi akan tampil di sini."
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {items.map((item) => {
            const connected = isConnected(item);
            return (
              <div
                key={item.id}
                className="soft-panel flex flex-col justify-between gap-4 rounded-2xl p-5"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-ink">
                      {item.name || item.provider || item.id}
                    </h2>
                    <Badge tone={connected ? "success" : "muted"}>
                      {connected ? "Terhubung" : "Belum Terhubung"}
                    </Badge>
                  </div>
                  {item.category ? (
                    <p className="text-xs font-medium text-sea">{item.category}</p>
                  ) : null}
                  {item.description ? (
                    <p className="text-sm text-muted">{item.description}</p>
                  ) : null}
                </div>

                <div className="flex justify-end">
                  <Button
                    variant={connected ? "danger" : "primary"}
                    disabled={busyId === item.id}
                    onClick={() => void handleToggle(item)}
                  >
                    {busyId === item.id
                      ? "Memproses..."
                      : connected
                        ? "Putuskan"
                        : "Hubungkan"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
