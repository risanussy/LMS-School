"use client";

import { useCallback, useEffect, useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { EmptyHint } from "@/components/ui/EmptyHint";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { StatCard } from "@/components/ui/StatCard";
import { api } from "@/lib/api";

type EventType = "absensi" | "tugas" | "nilai";
type LiveEvent = {
  id?: string | number;
  type?: string;
  event_type?: string;
  title?: string;
  detail?: string;
  description?: string;
  time?: string;
  created_at?: string;
};

const meta: Record<EventType, { icon: string; label: string; tone: "success" | "accent" | "sea"; box: string }> = {
  absensi: { icon: "solar:checklist-minimalistic-bold-duotone", label: "Absensi", tone: "success", box: "bg-success/10 text-success" },
  tugas: { icon: "solar:clipboard-list-bold-duotone", label: "Tugas", tone: "accent", box: "bg-accent/15 text-accent-deep" },
  nilai: { icon: "solar:chart-bold-duotone", label: "Nilai", tone: "sea", box: "bg-sea/10 text-sea" },
};

function normalizeType(raw?: string): EventType {
  const s = (raw || "").toLowerCase();
  if (s.includes("tugas") || s.includes("assign")) return "tugas";
  if (s.includes("nilai") || s.includes("grade")) return "nilai";
  return "absensi";
}

export default function ParentLivePage() {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [paused, setPaused] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadFeed = useCallback(async () => {
    try {
      const res = await api<{ events?: LiveEvent[]; data?: LiveEvent[] }>("/parents/me/live-feed");
      const list = Array.isArray(res.events) ? res.events : Array.isArray(res.data) ? res.data : [];
      setEvents(list);
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal memuat live feed");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFeed();
    if (paused) return;
    const timer = window.setInterval(loadFeed, 10000);
    return () => window.clearInterval(timer);
  }, [paused, loadFeed]);

  const count = (t: EventType) => events.filter((e) => normalizeType(e.type || e.event_type) === t).length;

  return (
    <div>
      <PageHeader
        title="Live Monitoring"
        description="Pantau aktivitas anak secara real-time: kehadiran, tugas, dan nilai."
        actions={[
          {
            label: paused ? "Lanjutkan" : "Jeda",
            icon: paused ? "solar:play-bold-duotone" : "solar:pause-bold-duotone",
            variant: "secondary",
            onClick: () => setPaused((p) => !p),
          },
        ]}
      />

      {error ? (
        <div className="soft-panel mb-4 rounded-2xl border border-danger/30 bg-danger/5 p-4 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard label="Aktivitas Absensi" value={String(count("absensi"))} icon="solar:checklist-minimalistic-bold-duotone" tone="success" />
        <StatCard label="Aktivitas Tugas" value={String(count("tugas"))} icon="solar:clipboard-list-bold-duotone" tone="accent" />
        <StatCard label="Pembaruan Nilai" value={String(count("nilai"))} icon="solar:chart-bold-duotone" tone="sea" />
      </div>

      <div className="mt-6">
        {loading ? (
          <div className="soft-panel rounded-2xl p-6 text-sm text-muted">Memuat live feed...</div>
        ) : events.length === 0 ? (
          <EmptyHint title="Belum ada aktivitas terbaru" description="Aktivitas kehadiran, tugas, dan nilai anak akan muncul di sini." />
        ) : (
          <ul className="space-y-3">
            {events.map((ev, idx) => {
              const t = normalizeType(ev.type || ev.event_type);
              const m = meta[t];
              return (
                <li key={ev.id ?? idx} className="soft-panel flex items-center gap-4 rounded-2xl p-4">
                  <div className={`rounded-2xl p-3 ${m.box}`}>
                    <Icon icon={m.icon} width={22} height={22} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-semibold text-ink">{ev.title || m.label}</p>
                      <Badge tone={m.tone}>{m.label}</Badge>
                    </div>
                    <p className="text-sm text-muted">{ev.detail || ev.description || "-"}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {ev.time || (ev.created_at ? String(ev.created_at).slice(11, 19) : "")}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
