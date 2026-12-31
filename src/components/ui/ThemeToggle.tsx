"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/components/ui/LanguageProvider";
import {
  applyThemeToDom,
  readStoredTheme,
  saveAndApplyTheme,
  THEME_EVENT,
  type ThemeMode,
} from "@/lib/theme";

type Props = {
  variant?: "sidebar" | "topbar" | "panel";
};

export function ThemeToggle({ variant = "panel" }: Props) {
  const { dict } = useLanguage();
  const [theme, setTheme] = useState<ThemeMode>("light");

  useEffect(() => {
    const initial = readStoredTheme();
    setTheme(initial);
    applyThemeToDom(initial);

    function onThemeChange(event: Event) {
      const next = (event as CustomEvent<ThemeMode>).detail;
      if (next === "dark" || next === "light") {
        setTheme(next);
      } else {
        setTheme(readStoredTheme());
      }
    }

    function onStorage(event: StorageEvent) {
      if (event.key === "lms_theme" || event.key === "lms_admin_theme") {
        const next = readStoredTheme();
        setTheme(next);
        applyThemeToDom(next);
      }
    }

    window.addEventListener(THEME_EVENT, onThemeChange);
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener(THEME_EVENT, onThemeChange);
      window.removeEventListener("storage", onStorage);
    };
  }, []);

  function select(mode: ThemeMode) {
    setTheme(mode);
    saveAndApplyTheme(mode);
  }

  if (variant === "topbar") {
    return (
      <div
        role="group"
        aria-label={dict.theme.title}
        className="lms-topbar-theme-pill inline-flex items-center gap-0.5 rounded-xl border border-white/25 bg-white/15 p-1"
      >
        <button
          type="button"
          onClick={() => select("light")}
          title={dict.theme.light}
          aria-label={dict.theme.light}
          aria-pressed={theme === "light"}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
            theme === "light"
              ? "lms-topbar-theme-btn-active bg-white text-[#126AC8] shadow-sm"
              : "lms-topbar-theme-btn text-white/75 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon icon="solar:sun-2-bold-duotone" width={18} height={18} />
        </button>
        <button
          type="button"
          onClick={() => select("dark")}
          title={dict.theme.dark}
          aria-label={dict.theme.dark}
          aria-pressed={theme === "dark"}
          className={`flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg transition ${
            theme === "dark"
              ? "lms-topbar-theme-btn-active bg-[#2563eb] text-white shadow-sm"
              : "lms-topbar-theme-btn text-white/75 hover:bg-white/10 hover:text-white"
          }`}
        >
          <Icon icon="solar:moon-bold-duotone" width={18} height={18} />
        </button>
      </div>
    );
  }

  if (variant === "sidebar") {
    return (
      <div className="lms-theme-pill grid grid-cols-2 gap-1 rounded-xl border border-[#126AC8]/15 bg-[#F3F8FE] p-1">
        <button
          type="button"
          onClick={() => select("light")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            theme === "light"
              ? "lms-theme-btn-active bg-white text-[#126AC8] shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          <Icon icon="solar:sun-2-bold-duotone" width={15} height={15} />
          {dict.theme.light}
        </button>
        <button
          type="button"
          onClick={() => select("dark")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            theme === "dark"
              ? "lms-theme-btn-active bg-[#2563eb] text-white shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          <Icon icon="solar:moon-bold-duotone" width={15} height={15} />
          {dict.theme.dark}
        </button>
      </div>
    );
  }

  return (
    <div className="soft-panel w-full space-y-5 rounded-2xl p-5 sm:p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          {dict.theme.title}
        </h2>
        <p className="mt-1 text-sm leading-relaxed text-muted">{dict.theme.desc}</p>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => select("light")}
          className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold transition sm:px-5 ${
            theme === "light"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <span className="inline-flex shrink-0"><Icon icon="solar:sun-2-bold-duotone" width={20} height={20} /></span>
          {dict.theme.light}
        </button>

        <button
          type="button"
          onClick={() => select("dark")}
          className={`flex h-11 w-full cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl border px-3 text-sm font-semibold transition sm:px-5 ${
            theme === "dark"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <span className="inline-flex shrink-0"><Icon icon="solar:moon-bold-duotone" width={20} height={20} /></span>
          {dict.theme.dark}
        </button>
      </div>
    </div>
  );
}
