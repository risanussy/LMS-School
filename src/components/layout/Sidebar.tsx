"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { usePathname, useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import type { NavItem, Role } from "@/lib/types";
import { roleLabels } from "@/lib/navigation";

type Props = {
  role: Role;
  items: NavItem[];
  open: boolean;
  onClose: () => void;
};

export function Sidebar({ role, items, open, onClose }: Props) {
  const pathname = usePathname();
  const router = useRouter();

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
          <Link href="/" className="flex items-center gap-3">
            <span className="lms-sidebar-logo flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-[#126AC8]/20 bg-[#F7FAFE] p-1">
              <img
                src="/ion%20edu.png"
                alt="ION EDU"
                className="h-full w-full object-contain"
              />
            </span>
            <div>
              <p className="lms-sidebar-brand font-display text-lg font-bold tracking-tight text-black">
                ION EDU
              </p>
              <p className="lms-sidebar-muted text-xs text-[#5A7188]">
                {roleLabels[role]}
              </p>
            </div>
          </Link>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {items.map((item) => {
            const active =
              pathname === item.href ||
              (item.href !== `/${role}` && pathname.startsWith(`${item.href}/`));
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
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="lms-sidebar-divider space-y-2 border-t border-[#126AC8]/12 p-4">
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
            Keluar
          </Link>
        </div>
      </aside>
    </>
  );
}
