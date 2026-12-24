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
  variant?: "sidebar" | "panel";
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
    <div className="soft-panel max-w-xl space-y-5 rounded-2xl p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          {dict.theme.title}
        </h2>
        <p className="text-sm text-muted">{dict.theme.desc}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => select("light")}
          className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${
            theme === "light"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <Icon icon="solar:sun-2-bold-duotone" width={20} height={20} />
          {dict.theme.light}
        </button>

        <button
          type="button"
          onClick={() => select("dark")}
          className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${
            theme === "dark"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <Icon icon="solar:moon-bold-duotone" width={20} height={20} />
          {dict.theme.dark}
        </button>
      </div>
    </div>
  );
}
