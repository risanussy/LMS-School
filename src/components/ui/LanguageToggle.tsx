"use client";

import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/components/ui/LanguageProvider";
import type { Language } from "@/lib/i18n";

type Props = {
  variant?: "sidebar" | "nav" | "panel";
  className?: string;
};

export function LanguageToggle({ variant = "panel", className = "" }: Props) {
  const { lang, setLang, dict } = useLanguage();

  function select(next: Language) {
    setLang(next);
  }

  if (variant === "nav") {
    return (
      <div
        role="group"
        aria-label={dict.language.ariaLabel}
        className={`lms-theme-pill inline-flex items-center gap-0.5 rounded-xl border border-[#126AC8]/15 bg-[#F3F8FE] p-1 ${className}`.trim()}
      >
        <button
          type="button"
          onClick={() => select("id")}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            lang === "id"
              ? "lms-theme-btn-active bg-white text-[#126AC8] shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          ID
        </button>
        <button
          type="button"
          onClick={() => select("en")}
          className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
            lang === "en"
              ? "lms-theme-btn-active bg-[#2563eb] text-white shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          EN
        </button>
      </div>
    );
  }

  if (variant === "sidebar") {
    return (
      <div
        role="group"
        aria-label={dict.language.ariaLabel}
        className={`lms-theme-pill grid grid-cols-2 gap-1 rounded-xl border border-[#126AC8]/15 bg-[#F3F8FE] p-1 ${className}`.trim()}
      >
        <button
          type="button"
          onClick={() => select("id")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            lang === "id"
              ? "lms-theme-btn-active bg-white text-[#126AC8] shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          <Icon icon="solar:globus-bold-duotone" width={15} height={15} />
          ID
        </button>
        <button
          type="button"
          onClick={() => select("en")}
          className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-semibold transition ${
            lang === "en"
              ? "lms-theme-btn-active bg-[#2563eb] text-white shadow-sm"
              : "lms-theme-btn text-[#5A7188] hover:text-[#0F2942]"
          }`}
        >
          <Icon icon="solar:translation-bold-duotone" width={15} height={15} />
          EN
        </button>
      </div>
    );
  }

  return (
    <div className="soft-panel max-w-xl space-y-5 rounded-2xl p-6">
      <div>
        <h2 className="font-display text-lg font-semibold text-ink">
          {dict.language.title}
        </h2>
        <p className="text-sm text-muted">{dict.language.desc}</p>
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => select("id")}
          className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${
            lang === "id"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <Icon icon="solar:globus-bold-duotone" width={20} height={20} />
          {dict.language.idLabel}
        </button>

        <button
          type="button"
          onClick={() => select("en")}
          className={`flex min-w-[140px] flex-1 items-center justify-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${
            lang === "en"
              ? "border-sea bg-sea text-white shadow-sm"
              : "border-line bg-surface text-ink hover:bg-foam"
          }`}
        >
          <Icon icon="solar:translation-bold-duotone" width={20} height={20} />
          {dict.language.enLabel}
        </button>
      </div>
    </div>
  );
}
