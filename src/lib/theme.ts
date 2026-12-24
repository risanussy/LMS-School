export type ThemeMode = "light" | "dark";

export const STORAGE_THEME = "lms_theme";
export const LEGACY_STORAGE_THEME = "lms_admin_theme";
export const THEME_EVENT = "lms-theme-change";

const DASHBOARD_PREFIXES = ["/admin", "/guru", "/siswa", "/orang-tua"];

const INLINE_VARS = [
  "--mist",
  "--surface",
  "--foam",
  "--sand",
  "--ink",
  "--ink-soft",
  "--muted",
  "--line",
  "--sea",
  "--sea-bright",
  "--accent",
  "--accent-deep",
  "--success",
  "--danger",
  "--warning",
];

export function isDashboardRoute(pathname?: string | null): boolean {
  if (!pathname) return false;
  return DASHBOARD_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}

export function readStoredTheme(): ThemeMode {
  if (typeof window === "undefined") return "light";
  try {
    const raw =
      localStorage.getItem(STORAGE_THEME) ||
      localStorage.getItem(LEGACY_STORAGE_THEME);
    return raw === "dark" ? "dark" : "light";
  } catch {
    return "light";
  }
}

export function applyThemeToDom(mode: ThemeMode) {
  if (typeof document === "undefined") return;
  const root = document.documentElement;
  for (const key of INLINE_VARS) {
    root.style.removeProperty(key);
  }
  root.dataset.theme = mode;
}

export function saveAndApplyTheme(mode: ThemeMode) {
  applyThemeToDom(mode);
  try {
    localStorage.setItem(STORAGE_THEME, mode);
    localStorage.setItem(LEGACY_STORAGE_THEME, mode);
    window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_EVENT, { detail: mode }));
  } catch {
    // ignore storage errors
  }
}
