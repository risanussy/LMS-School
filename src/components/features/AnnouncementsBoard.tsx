"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { API_URL, api, fetchChoices } from "@/lib/api";

export type AnnouncementBoardItem = {
  id: string;
  title: string;
  body?: string;
  content?: string;
  message?: string;
  image_url?: string;
  display_mode?: string;
  target_role?: string;
  audience?: string;
  published_at?: string;
  created_at?: string;
  date?: string;
};

const audienceTone: Record<string, "sea" | "accent" | "success" | "muted"> = {
  Semua: "sea",
  all: "sea",
  Guru: "accent",
  guru: "accent",
  Siswa: "success",
  siswa: "success",
  "Orang Tua": "muted",
  orang_tua: "muted",
};

export function resolveAnnouncementImageUrl(raw?: string): string {
  const val = (raw || "").trim();
  if (!val) return "";
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  if (typeof window !== "undefined") {
    try {
      const origin = new URL(API_URL, window.location.origin).origin;
      return `${origin}${val.startsWith("/") ? val : `/${val}`}`;
    } catch {
      return val;
    }
  }
  return val;
}

function formatDate(raw?: string): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

type Props = {
  title?: string;
  description?: string;
};

export function AnnouncementsBoard({
  title = "Pengumuman Sekolah",
  description = "Informasi, edaran, dan poster pengumuman resmi dari Admin Sekolah.",
}: Props) {
  const [items, setItems] = useState<AnnouncementBoardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [zoomItem, setZoomItem] = useState<AnnouncementBoardItem | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      let list = await fetchChoices<AnnouncementBoardItem>("/announcements").catch(() => []);
      if (list.length === 0) {
        list = await fetchChoices<AnnouncementBoardItem>("/admin/announcements").catch(() => []);
      }
      const sorted = [...list].sort((a, b) => {
        const ta = new Date(a.published_at || a.created_at || a.date || 0).getTime();
        const tb = new Date(b.published_at || b.created_at || b.date || 0).getTime();
        return tb - ta;
      });
      setItems(sorted);

      const me = await api<{ id?: string; role?: string }>("/auth/me").catch(() => null);
      if (typeof window !== "undefined") {
        const key = `ion_read_announcements_${me?.id || me?.role || "user"}`;
        const existingRaw = localStorage.getItem(key);
        const existing: string[] = existingRaw ? JSON.parse(existingRaw) : [];
        const merged = Array.from(
          new Set([...existing, ...sorted.map((x) => x.id).filter(Boolean)]),
        );
        localStorage.setItem(key, JSON.stringify(merged));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat pengumuman");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      const text = `${item.title || ""} ${item.content || ""} ${item.body || ""}`.toLowerCase();
      return text.includes(q);
    });
  }, [items, search]);

  return (
    <div className="space-y-6">
      <PageHeader
        title={title}
        description={description}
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
        <div className="soft-panel rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="soft-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Cari judul atau isi pengumuman..."
          className="w-full rounded-xl border border-line bg-surface px-3.5 py-2 text-sm text-ink outline-none ring-sea focus:ring-2 sm:w-80"
        />
        <span className="text-xs font-medium text-muted">
          Menampilkan {filteredItems.length} pengumuman
        </span>
      </div>

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">
          Memuat pengumuman...
        </div>
      ) : filteredItems.length === 0 ? (
        <EmptyHint
          title="Belum ada pengumuman"
          description="Pengumuman teks maupun poster gambar dari Admin akan tampil di halaman ini."
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {filteredItems.map((item) => {
            const audience = item.target_role || item.audience || "Semua";
            const imgSrc = resolveAnnouncementImageUrl(item.image_url);
            const bodyText = item.content || item.body || item.message || "";
            const dateText = formatDate(item.published_at || item.created_at || item.date);

            return (
              <article
                key={item.id}
                className="soft-panel flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-[#126AC8]"
              >
                {imgSrc ? (
                  <button
                    type="button"
                    onClick={() => setZoomItem(item)}
                    className="group relative block w-full overflow-hidden border-b border-line bg-foam"
                    title="Klik untuk memperbesar poster"
                  >
                    <img
                      src={imgSrc}
                      alt={item.title}
                      className="max-h-72 w-full object-contain transition duration-200 group-hover:scale-[1.02]"
                    />
                    <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg bg-[#126AC8] text-white shadow-xs/75 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-xs">
                      <Icon icon="solar:maximize-square-bold-duotone" width={14} height={14} />
                      Perbesar
                    </span>
                  </button>
                ) : null}

                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={audienceTone[audience] ?? "sea"}>{audience}</Badge>
                      {dateText ? (
                        <span className="text-xs text-muted">{dateText}</span>
                      ) : null}
                    </div>

                    <h2 className="mt-2.5 font-display text-lg font-bold text-ink">
                      {item.title}
                    </h2>

                    {bodyText ? (
                      <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-muted">
                        {bodyText}
                      </p>
                    ) : null}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {zoomItem && zoomItem.image_url ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#126AC8] text-white shadow-xs/70 p-4 backdrop-blur-xs"
          onClick={() => setZoomItem(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-3xl space-y-4 overflow-y-auto rounded-2xl border border-line bg-white p-6 shadow-2xl text-[#126AC8]"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-bold text-ink">{zoomItem.title}</h3>
                <p className="text-xs text-muted">
                  Untuk: {zoomItem.target_role || zoomItem.audience || "Semua"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomItem(null)}
                className="rounded-lg p-1 text-muted hover:bg-[#126AC8] hover:text-white"
              >
                <Icon icon="solar:close-circle-bold-duotone" width={24} height={24} />
              </button>
            </div>

            <div className="overflow-hidden rounded-2xl border border-line bg-foam">
              <img
                src={resolveAnnouncementImageUrl(zoomItem.image_url)}
                alt={zoomItem.title}
                className="max-h-[70vh] w-full object-contain"
              />
            </div>

            {zoomItem.content || zoomItem.body ? (
              <p className="whitespace-pre-line text-sm text-ink">
                {zoomItem.content || zoomItem.body}
              </p>
            ) : null}

            <div className="flex justify-end">
              <Button variant="secondary" onClick={() => setZoomItem(null)}>
                Tutup
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
