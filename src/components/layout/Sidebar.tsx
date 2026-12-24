"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { usePathname, useRouter } from "next/navigation";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Icon } from "@/components/ui/Icon";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/components/ui/LanguageProvider";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { navLabels } from "@/lib/i18n";
import type { NavItem, Role } from "@/lib/types";

type Props = {
  role: Role;
  items: NavItem[];
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ role, items, open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang, dict } = useLanguage();

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-[#0F2942]/40 backdrop-blur-sm transition lg:hidden ${
          open ? "opacity-100" : "pointer-events-none opacity-0"
        }`}
        onClick={onClose}
      />
      <aside
        className={`lms-sidebar fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-[#126AC8]/15 bg-white text-[#0F2942] transition-transform lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="lms-sidebar-divider flex h-20 items-center border-b border-[#126AC8]/12 px-5">
          <BrandLogo href="/" subtitle={dict.roles[role]} />
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== `/${role}` && pathname.startsWith(`${item.href}/`));
            const label = navLabels[item.href]?.[lang] ?? item.label;
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "lms-nav-active bg-[#EAF3FC] text-[#126AC8] ring-1 ring-[#126AC8]/25"
                    : "lms-nav-item text-[#3B556E] hover:bg-[#F3F8FE] hover:text-[#126AC8]"
                }`}
              >
                <Icon icon={item.icon} width={20} height={20} />
                {label}
              </Link>
            );
          })}
        </nav>

        <div className="lms-sidebar-divider space-y-2 border-t border-[#126AC8]/12 p-4">
          <LanguageToggle variant="sidebar" />
          <ThemeToggle variant="sidebar" />
          <Link
            href="/login"
            onClick={async (event) => {
              event.preventDefault();
              try {
                await api("/auth/logout", { method: "POST" });
              } catch {
                /* Local sign-out remains available when the API is offline. */
              } finally {
                localStorage.removeItem("aksara_token");
                localStorage.removeItem("aksara_role");
                router.replace("/login");
              }
            }}
            className="lms-nav-logout flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[#3B556E] transition hover:bg-rose-50 hover:text-rose-600"
          >
            <Icon icon="solar:logout-2-bold-duotone" width={20} height={20} />
            {dict.sidebar.logout}
          </Link>
        </div>
      </aside>
    </>
  );
}
