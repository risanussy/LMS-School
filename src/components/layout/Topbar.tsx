"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { API_URL, api, fetchChoices } from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/components/ui/LanguageProvider";
import { navLabels, type Language } from "@/lib/i18n";
import { navByRole } from "@/lib/navigation";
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

type SearchCategory = "Menu" | "Siswa" | "Guru" | "Kelas" | "Mapel" | "Pengumuman";

type QuickSearchEntry = {
  id: string;
  category: SearchCategory;
  title: string;
  subtitle: string;
  href: string;
  icon: string;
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

function formatAnnouncementDate(raw: string | undefined, lang: Language): string {
  if (!raw) return "";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return raw.slice(0, 10);
  return new Intl.DateTimeFormat(lang === "en" ? "en-US" : "id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(d);
}

export function Topbar({ role, onMenu }: Props) {
  const router = useRouter();
  const { lang, dict } = useLanguage();
  const [name, setName] = useState("");
  const [userId, setUserId] = useState("");
  const [canScanQR, setCanScanQR] = useState(role !== "guru");

  useEffect(() => {
    if (role !== "guru") return;
    let active = true;
    const checkAccess = () => {
      api<{ can_scan: boolean }>("/qr/access")
        .then((res) => {
          if (active) setCanScanQR(Boolean(res.can_scan));
        })
        .catch(() => {
          if (active) setCanScanQR(false);
        });
    };
    checkAccess();
    window.addEventListener("focus", checkAccess);
    return () => {
      active = false;
      window.removeEventListener("focus", checkAccess);
    };
  }, [role]);

  const [authLoaded, setAuthLoaded] = useState(false);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [readReady, setReadReady] = useState(false);
  const [dismissedPopupIds, setDismissedPopupIds] = useState<string[]>([]);

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [dynamicEntries, setDynamicEntries] = useState<QuickSearchEntry[]>([]);
  const [loadingSearchData, setLoadingSearchData] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const audienceLabel = useCallback(
    (raw?: string): string => {
      const s = (raw || "all").toLowerCase();
      if (s === "all" || s === "semua" || s === "public" || s === "publik") {
        return dict.topbar.audienceAll;
      }
      if (s === "guru") return dict.roles.guru;
      if (s === "siswa") return dict.roles.siswa;
      if (s === "orang_tua" || s === "orang-tua") return dict.roles["orang-tua"];
      return raw || dict.topbar.audienceAll;
    },
    [dict],
  );

  useEffect(() => {
    api<{ id?: string; full_name?: string }>("/auth/me")
      .then((p) => {
        setName(p.full_name || "");
        if (p.id) setUserId(p.id);
      })
      .catch(() => setName(""))
      .finally(() => setAuthLoaded(true));
  }, []);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setSearchOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    if (!searchOpen) return;
    setSelectedIndex(0);
    window.setTimeout(() => searchInputRef.current?.focus(), 30);

    let cancelled = false;
    async function loadQuickEntities() {
      setLoadingSearchData(true);
      try {
        const items: QuickSearchEntry[] = [];
        if (role === "admin" || role === "guru") {
          const [students, teachers, classes, subjects] = await Promise.all([
            fetchChoices<{ id: string; full_name?: string; name?: string; nis?: string; class_name?: string }>("/students").catch(() => []),
            fetchChoices<{ id: string; full_name?: string; name?: string; nip?: string; subject_name?: string }>("/teachers").catch(() => []),
            fetchChoices<{ id: string; name?: string; grade_level?: string }>("/classes").catch(() => []),
            fetchChoices<{ id: string; name?: string; code?: string }>("/subjects").catch(() => []),
          ]);

          const basePrefix = role === "admin" ? "/admin" : "/guru";
          for (const s of students) {
            const label = s.full_name || s.name || "";
            if (!label) continue;
            items.push({
              id: `student-${s.id}`,
              category: "Siswa",
              title: label,
              subtitle:
                [s.nis ? `NIS ${s.nis}` : "", s.class_name || ""]
                  .filter(Boolean)
                  .join(" • ") || dict.topbar.studentData,
              href: `${basePrefix}/siswa`,
              icon: "solar:user-rounded-bold-duotone",
            });
          }
          if (role === "admin") {
            for (const t of teachers) {
              const label = t.full_name || t.name || "";
              if (!label) continue;
              items.push({
                id: `teacher-${t.id}`,
                category: "Guru",
                title: label,
                subtitle:
                  [t.nip ? `NIP ${t.nip}` : "", t.subject_name || ""]
                    .filter(Boolean)
                    .join(" • ") || dict.topbar.teacherData,
                href: "/admin/guru",
                icon: "solar:user-speak-bold-duotone",
              });
              for (const c of classes) {
                if (!c.name) continue;
                items.push({
                  id: `class-${c.id}`,
                  category: "Kelas",
                  title: c.name,
                  subtitle: c.grade_level
                    ? `${dict.topbar.gradePrefix} ${c.grade_level}`
                    : dict.topbar.classGroup,
                  href: "/admin/kelas",
                  icon: "solar:buildings-2-bold-duotone",
                });
              }
              for (const sub of subjects) {
                if (!sub.name) continue;
                items.push({
                  id: `subject-${sub.id}`,
                  category: "Mapel",
                  title: sub.name,
                  subtitle: sub.code
                    ? `${dict.topbar.codePrefix} ${sub.code}`
                    : dict.topbar.subjectFallback,
                  href: "/admin/mapel",
                  icon: "solar:book-2-bold-duotone",
                });
              }
            }
          }
        }
        if (!cancelled) {
          const uniqueMap = new Map<string, QuickSearchEntry>();
          for (const it of items) uniqueMap.set(it.id, it);
          setDynamicEntries(Array.from(uniqueMap.values()));
        }
      } finally {
        if (!cancelled) setLoadingSearchData(false);
      }
    }

    void loadQuickEntities();
    return () => {
      cancelled = true;
    };
  }, [searchOpen, role, dict]);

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

  const allSearchEntries = useMemo<QuickSearchEntry[]>(() => {
    const navItems = (navByRole[role] || [])
      .filter((item) => role !== "guru" || canScanQR || item.href !== "/guru/absensi-qr")
      .map((item) => ({
        id: `nav-${item.href}`,
        category: "Menu" as const,
        title: navLabels[item.href]?.[lang] ?? item.label,
        subtitle: `${dict.topbar.pagePrefix} ${dict.roles[role]} • ${item.href}`,
        href: item.href,
        icon: item.icon || "solar:compass-bold-duotone",
      }));

    const annItems = announcements.slice(0, 15).map((a) => ({
      id: `ann-${a.id}`,
      category: "Pengumuman" as const,
      title: a.title,
      subtitle:
        formatAnnouncementDate(a.published_at || a.created_at || a.date, lang) ||
        dict.topbar.schoolAnnouncement,
      href: announcementHrefByRole[role],
      icon: "solar:bell-bing-bold-duotone",
    }));

    return [...navItems, ...annItems, ...dynamicEntries];
  }, [role, canScanQR, announcements, dynamicEntries, lang, dict]);

  const filteredSearchEntries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return allSearchEntries.slice(0, 12);
    return allSearchEntries
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.category.toLowerCase().includes(q) ||
          dict.topbar.categories[item.category].toLowerCase().includes(q),
      )
      .slice(0, 20);
  }, [allSearchEntries, searchTerm, dict]);

  function handleSelectSearchItem(entry: QuickSearchEntry) {
    setSearchOpen(false);
    setSearchTerm("");
    router.push(entry.href);
  }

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
    if (!clean) return "AK";
    const parts = clean.split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[1][0]).toUpperCase();
  }, [name]);

  return (
    <>
      <header className="lms-topbar sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-[#0E55A1] bg-[#126AC8] px-4 text-white md:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onMenu}
            className="rounded-xl bg-white/15 p-2 text-white hover:bg-white/25 lg:hidden"
            aria-label={dict.topbar.openMenu}
          >
            <Icon icon="solar:hamburger-menu-linear" width={22} height={22} />
          </button>
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-white/95">
              {dict.roles[role]}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-sm text-white/90 transition hover:bg-white/25"
            aria-label={dict.topbar.quickSearchAria}
          >
            <Icon icon="solar:magnifer-linear" width={18} height={18} />
            <span className="hidden md:inline">{dict.topbar.quickSearch}</span>
            <kbd className="hidden rounded bg-white/15 px-1.5 py-0.5 text-[10px] font-semibold text-white/90 lg:inline">
              Ctrl K
            </kbd>
          </button>

          <button
            type="button"
            onClick={handleBellClick}
            title={
              unreadCount > 0
                ? `${unreadCount} ${dict.topbar.newAnnouncementsSuffix}`
                : dict.topbar.openAnnouncements
            }
            className="relative rounded-xl bg-white/15 p-2.5 text-white transition hover:bg-white/25"
            aria-label={dict.topbar.openAnnouncements}
          >
            <Icon icon="solar:bell-bing-bold-duotone" width={20} height={20} />
            {unreadCount > 0 ? (
              <span className="absolute right-2 top-2 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-[#126AC8]" />
            ) : null}
          </button>

          <Link
            href={profileHrefByRole[role]}
            title={dict.topbar.viewProfile}
            className="flex items-center gap-2 rounded-xl bg-white/15 px-2.5 py-1.5 text-white transition hover:bg-white/25"
          >
            <span className="lms-topbar-avatar flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#126AC8]">
              {initials}
            </span>
            <div className="hidden sm:block">
              <p className="text-sm font-medium text-white">
                {authLoaded ? name || dict.topbar.account : dict.topbar.loading}
              </p>
              <p className="text-xs text-white/80">{dict.roles[role]}</p>
            </div>
          </Link>
        </div>
      </header>

      {searchOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center bg-slate-900/55 p-4 pt-20 backdrop-blur-xs"
          onClick={() => setSearchOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#126AC8]/20 bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 border-b border-slate-200 px-4 py-3.5">
              <Icon
                icon="solar:magnifer-bold-duotone"
                width={20}
                height={20}
                className="text-[#126AC8]"
              />
              <input
                ref={searchInputRef}
                type="text"
                value={searchTerm}
                onChange={(e) => {
                  setSearchTerm(e.target.value);
                  setSelectedIndex(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                      filteredSearchEntries.length > 0
                        ? (prev + 1) % filteredSearchEntries.length
                        : 0,
                    );
                  } else if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setSelectedIndex((prev) =>
                      filteredSearchEntries.length > 0
                        ? (prev - 1 + filteredSearchEntries.length) %
                          filteredSearchEntries.length
                        : 0,
                    );
                  } else if (e.key === "Enter" && filteredSearchEntries[selectedIndex]) {
                    e.preventDefault();
                    handleSelectSearchItem(filteredSearchEntries[selectedIndex]);
                  }
                }}
                placeholder={dict.topbar.searchPlaceholder}
                className="flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              />
              {searchTerm ? (
                <button
                  type="button"
                  onClick={() => setSearchTerm("")}
                  className="rounded-lg px-2 py-1 text-xs font-medium text-slate-500 hover:bg-slate-100"
                >
                  {dict.topbar.clear}
                </button>
              ) : null}
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                className="rounded-lg border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100"
              >
                ESC
              </button>
            </div>

            <div className="max-h-96 overflow-y-auto p-2">
              {loadingSearchData && dynamicEntries.length === 0 ? (
                <p className="px-3 py-2 text-xs text-slate-400">
                  {dict.topbar.loadingIndex}
                </p>
              ) : null}

              {filteredSearchEntries.length === 0 ? (
                <div className="py-10 text-center">
                  <p className="text-sm font-semibold text-slate-700">
                    {dict.topbar.noResultsPrefix} &ldquo;{searchTerm}&rdquo;
                  </p>
                  <p className="mt-1 text-xs text-slate-400">
                    {dict.topbar.noResultsHint}
                  </p>
                </div>
              ) : (
                <div className="space-y-1">
                  {filteredSearchEntries.map((item, idx) => {
                    const active = idx === selectedIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(idx)}
                        onClick={() => handleSelectSearchItem(item)}
                        className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition ${
                          active
                            ? "bg-[#126AC8] text-white"
                            : "text-slate-700 hover:bg-[#EAF3FD]"
                        }`}
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <div
                            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                              active
                                ? "bg-white/20 text-white"
                                : "bg-[#EAF3FD] text-[#126AC8]"
                            }`}
                          >
                            <Icon icon={item.icon} width={18} height={18} />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold">
                              {item.title}
                            </p>
                            <p
                              className={`truncate text-xs ${
                                active ? "text-white/85" : "text-slate-400"
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            active
                              ? "bg-white/20 text-white"
                              : "bg-[#EAF3FD] text-[#126AC8]"
                          }`}
                        >
                          {dict.topbar.categories[item.category]}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      ) : null}

      {activePopup ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/65 p-4 backdrop-blur-xs"
          onClick={() => handleClosePopup(activePopup, true)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-[#126AC8]/20 bg-white p-6 text-[#0F2942] shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#EAF3FC] px-2.5 py-0.5 text-[11px] font-bold text-[#126AC8]">
                    <Icon icon="solar:bell-bing-bold-duotone" width={14} height={14} />
                    {dict.topbar.schoolAnnouncement}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600">
                    {dict.topbar.forLabel}{" "}
                    {audienceLabel(activePopup.target_role || activePopup.audience)}
                  </span>
                  {unreadPopups.length > 1 ? (
                    <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-semibold text-white">
                      1 {dict.topbar.ofLabel} {unreadPopups.length}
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
                aria-label={dict.topbar.closePopupAria}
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
                  lang,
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
                  {dict.topbar.openAnnouncementsPage}
                </button>
                <button
                  type="button"
                  onClick={() => handleClosePopup(activePopup, true)}
                  className="rounded-xl bg-[#126AC8] px-4 py-2 text-xs font-semibold text-white hover:bg-[#0E55A1]"
                >
                  {dict.topbar.closeAndMarkRead}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
