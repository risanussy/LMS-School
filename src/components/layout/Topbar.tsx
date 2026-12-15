"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { API_URL, api, fetchChoices } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { roleLabels } from "@/lib/navigation";
import type { Role } from "@/lib/types";

type Props = {
  role: Role;
  title?: string;
  onMenu: () => void;
};

type AnnouncementItem = {
  id: string;
  title: string;
  body?: string;
  content?: string;
  message?: string;
  image_url?: string;
  display_mode?: "popup" | "inbox" | string;
  target_role?: string;
  audience?: string;
  published_at?: string;
  created_at?: string;
  date?: string;
};

const profileHrefByRole: Record<Role, string> = {
  admin: "/admin/profil",
  guru: "/guru/profil",
  siswa: "/siswa/profil",
  "orang-tua": "/orang-tua/profil",
};

const announcementHrefByRole: Record<Role, string> = {
  admin: "/admin/pengumuman",
  guru: "/guru/pengumuman",
  siswa: "/siswa/pengumuman",
  "orang-tua": "/orang-tua/pengumuman",
};

function resolveMediaUrl(raw?: string): string {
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

function formatAnnouncementDate(raw?: string): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

function audienceLabel(raw?: string): string {
  const s = (raw || "all").toLowerCase();
  if (s === "all" || s === "semua" || s === "public" || s === "publik") return "Semua";
  if (s === "guru") return "Guru";
  if (s === "siswa") return "Siswa";
  if (s === "orang_tua" || s === "orang-tua") return "Orang Tua";
  return raw || "Semua";
}

export function Topbar({ role, title = "Dashboard", onMenu }: Props) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [authLoaded, setAuthLoaded] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [readReady, setReadReady] = useState(false);
  const [dismissedPopupIds, setDismissedPopupIds] = useState<string[]>([]);

  useEffect(() => {
    api<{ id?: string; full_name?: string }>("/auth/me")
      .then((p) => {
        setName(p.full_name || "Akun");
        if (p.id) setUserId(p.id);
      })
      .catch(() => setName("Akun"))
      .finally(() => setAuthLoaded(true));
  }, []);

  const storageKey = useMemo(
    () => `ion_read_announcements_${userId || role}`,
    [userId, role],
  );

  useEffect(() => {
    if (typeof window === "undefined" || !authLoaded) return;
    try {
      const raw = localStorage.getItem(storageKey);
      const parsed = raw ? JSON.parse(raw) : [];
      setReadIds(Array.isArray(parsed) ? parsed.map(String) : []);
    } catch {
      setReadIds([]);
    } finally {
      setReadReady(true);
    }
  }, [storageKey, authLoaded]);

  const persistReadIds = useCallback(
    (next: string[]) => {
      const unique = Array.from(new Set(next));
      setReadIds(unique);
      if (typeof window !== "undefined") {
        try {
          localStorage.setItem(storageKey, JSON.stringify(unique));
        } catch {
          /* Ignore storage quota errors */
        }
      }
    },
    [storageKey],
  );

  const loadAnnouncements = useCallback(async () => {
    let list = await fetchChoices<AnnouncementItem>("/announcements").catch(() => []);
    if (list.length === 0 && role === "admin") {
      list = await fetchChoices<AnnouncementItem>("/admin/announcements").catch(() => []);
    }
    const sorted = [...list].sort((a, b) => {
      const ta = new Date(a.published_at || a.created_at || a.date || 0).getTime();
      const tb = new Date(b.published_at || b.created_at || b.date || 0).getTime();
      return tb - ta;
    });
    setAnnouncements(sorted);
  }, [role]);

  useEffect(() => {
    void loadAnnouncements();
    const timer = window.setInterval(() => {
      void loadAnnouncements();
    }, 30000);
    return () => window.clearInterval(timer);
  }, [loadAnnouncements]);

  const readSet = useMemo(() => new Set(readIds), [readIds]);
  const unreadCount = useMemo(
    () => announcements.filter((a) => a.id && !readSet.has(a.id)).length,
    [announcements, readSet],
  );

  // Pop-up otomatis saat baru login atau membuka web untuk pengumuman mode "popup" yang belum dibaca
  const unreadPopups = useMemo(() => {
    if (!readReady) return [];
    const dismissed = new Set(dismissedPopupIds);
    return announcements.filter(
      (a) =>
        a.id &&
        (a.display_mode || "").toLowerCase() === "popup" &&
        !readSet.has(a.id) &&
        !dismissed.has(a.id),
    );
  }, [announcements, readReady, readSet, dismissedPopupIds]);

  const activePopup = unreadPopups[0] ?? null;
  const targetPageHref = announcementHrefByRole[role];

  function handleBellClick() {
    const allIds = announcements.map((a) => a.id).filter(Boolean);
    if (allIds.length > 0) {
      persistReadIds([...readIds, ...allIds]);
    }
    router.push(targetPageHref);
  }

  function handleClosePopup(item: AnnouncementItem, markAsRead: boolean) {
    if (markAsRead && item.id && !readSet.has(item.id)) {
      persistReadIds([...readIds, item.id]);
    }
    setDismissedPopupIds((prev) => (item.id ? [...prev, item.id] : prev));
  }

  const initials = useMemo(() => {
    const clean = name.trim();
    if (!clean || clean === "Memuat…") return "AK";
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }, [name]);

  return (
    <>
      <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-[#0E55A1] bg-[#126AC8] px-4 text-white md:px-6">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onMenu}
            className="rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 lg:hidden"
            aria-label="Buka menu"
          >
            <Icon icon="solar:hamburger-menu-linear" width={22} height={22} />
          </button>
          <div>
            <p className="text-xs uppercase tracking-[0.18em] text-white/80">
              {roleLabels[role]}
            </p>
            <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <div className="hidden items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-sm text-white/85 md:flex">
            <Icon icon="solar:magnifer-linear" width={18} height={18} />
            <span>Cari cepat...</span>
          </div>

          {/* Tombol Lonceng -> Langsung Buka Halaman Pengumuman */}
          <button
            type="button"
            onClick={handleBellClick}
            title={
              unreadCount > 0
                ? `${unreadCount} pengumuman baru — klik untuk membuka halaman pengumuman`
                : "Buka halaman pengumuman"
            }
            className="relative rounded-xl bg-white/15 p-2.5 text-white transition hover:bg-white/25"
            aria-label="Buka halaman pengumuman"
          >
            <Icon icon="solar:bell-bing-bold-duotone" width={20} height={20} />
            {unreadCount > 0 ? (
              <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[#126AC8]" />
            ) : null}
          </button>

          <Link
            href={profileHrefByRole[role]}
            title="Lihat profil akun"
            className="flex items-center gap-2 rounded-xl bg-white/15 px-2.5 py-1.5 text-white transition hover:bg-white/25"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#126AC8]">
              {initials}
            </span>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-white">{name || "Memuat…"}</p>
              <p className="text-xs text-white/80">{roleLabels[role]}</p>
            </div>
          </Link>
        </div>
      </header>

      {/* Auto Pop-up Pengumuman saat baru selesai login atau baru buka web */}
      {activePopup ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
          onClick={() => handleClosePopup(activePopup, true)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-[#126AC8]/20 bg-white p-6 text-[#0F2942] shadow-2xl text-[#126AC8]"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FC] px-2.5 py-0.5 text-[11px] font-bold text-[#126AC8]">
                    <Icon icon="solar:bell-bing-bold-duotone" width={14} height={14} />
                    Pengumuman Sekolah
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    Untuk: {audienceLabel(activePopup.target_role || activePopup.audience)}
                  </span>
                  {unreadPopups.length > 1 ? (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                      1 dari {unreadPopups.length}
                    </span>
                  ) : null}
                </div>
                <h3 className="font-display text-lg font-bold text-[#0F2942]">
                  {activePopup.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => handleClosePopup(activePopup, true)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Tutup pop-up pengumuman"
              >
                <Icon icon="solar:close-circle-bold-duotone" width={24} height={24} />
              </button>
            </div>

            {activePopup.image_url ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-slate-50">
                <img
                  src={resolveMediaUrl(activePopup.image_url)}
                  alt={activePopup.title}
                  className="max-h-[60vh] w-full object-contain"
                />
              </div>
            ) : null}

            {activePopup.body || activePopup.content || activePopup.message ? (
              <p className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {activePopup.body || activePopup.content || activePopup.message}
              </p>
            ) : null}

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="text-xs text-slate-400">
                {formatAnnouncementDate(
                  activePopup.published_at || activePopup.created_at || activePopup.date,
                )}
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    handleClosePopup(activePopup, true);
                    router.push(targetPageHref);
                  }}
                  className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-[#126AC8] hover:bg-slate-50"
                >
                  Buka Halaman Pengumuman
                </button>
                <button
                  type="button"
                  onClick={() => handleClosePopup(activePopup, true)}
                  className="rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E55A1]"
                >
                  Tutup & Tandai Dibaca
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
