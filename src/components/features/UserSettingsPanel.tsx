"use client";

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { SettingsForm } from "@/components/ui/SettingsForm";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

type TabKey = "profil" | "tema";

export function UserSettingsPanel({ roleLabel }: { roleLabel: string }) {
  const [tab, setTab] = useState<TabKey>("profil");

  const tabs: { key: TabKey; label: string; icon: string }[] = [
    { key: "profil", label: "Profil & Keamanan", icon: "solar:user-id-bold-duotone" },
    { key: "tema", label: "Tema", icon: "solar:sun-2-bold-duotone" },
  ];

  return (
    <div className="space-y-6">
      <div className="soft-panel flex w-full items-center gap-1.5 rounded-2xl p-1.5 sm:gap-2 sm:p-2">
        {tabs.map((t) => {
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setTab(t.key)}
              className={`flex flex-auto cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3 py-2.5 text-xs font-medium transition sm:px-4 sm:text-sm ${
                active
                  ? "bg-sea text-white shadow-sm"
                  : "text-muted hover:bg-foam hover:text-ink"
              }`}
            >
              <span className="inline-flex shrink-0"><Icon icon={t.icon} width={18} height={18} /></span>
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "profil" ? <SettingsForm roleLabel={roleLabel} /> : null}
      {tab === "tema" ? (
        <div className="space-y-6">
          <ThemeToggle variant="panel" />
          <LanguageToggle variant="panel" />
        </div>
      ) : null}
    </div>
  );
}
