"use client";

import { useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { fetchChoices } from "@/lib/api";

type AnnouncementRow = {
  id: string;
  title: string;
  content?: string;
  target_role?: string;
  audience?: string;
  created_at?: string;
  date?: string;
};

const audienceTone = {
  Semua: "sea",
  all: "sea",
  "Orang Tua": "accent",
  orang_tua: "accent",
  Guru: "muted",
  guru: "muted",
} as const;

export default function ParentAnnouncementsPage() {
  const [items, setItems] = useState<AnnouncementRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError("");
      try {
        const list = await fetchChoices<AnnouncementRow>("/announcements");
        if (!active) return;
        setItems(list);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Gagal memuat pengumuman");
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <PageHeader
        title="Pengumuman Sekolah"
        description="Informasi resmi dari sekolah untuk orang tua dan wali murid."
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      {loading ? (
        <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat pengumuman...</div>
      ) : items.length === 0 ? (
        <EmptyHint title="Belum ada pengumuman" description="Pengumuman resmi dari sekolah akan tampil di sini." />
      ) : (
        <ul className="space-y-4">
          {items.map((item) => {
            const audience = item.target_role || item.audience || "Semua";
            return (
              <li key={item.id} className="soft-panel flex items-start gap-4 rounded-2xl p-5">
                <div className="rounded-2xl bg-accent/15 p-3 text-accent-deep">
                  <Icon icon="solar:bell-bing-bold-duotone" width={24} height={24} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-lg font-semibold text-ink">{item.title}</h2>
                    <Badge tone={audienceTone[audience as keyof typeof audienceTone] ?? "muted"}>
                      {audience}
                    </Badge>
                  </div>
                  {item.content ? <p className="mt-1 text-sm text-muted">{item.content}</p> : null}
                  <p className="mt-2 flex items-center gap-1.5 text-xs text-muted">
                    <Icon icon="solar:calendar-bold-duotone" width={14} height={14} />
                    {(item.created_at || item.date || "-").slice(0, 10)}
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
