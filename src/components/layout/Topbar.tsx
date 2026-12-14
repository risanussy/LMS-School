"use client";

import {useEffect,useState} from "react";
import {api} from "@/lib/api";
import { Icon } from "@/components/ui/Icon";
import { roleLabels } from "@/lib/navigation";
import type { Role } from "@/lib/types";

type Props = {
  role: Role;
  title?: string;
  onMenu: () => void;
};

export function Topbar({ role, title = "Dashboard", onMenu }: Props) {
  const [name,setName]=useState("");
 useEffect(()=>{api<{full_name:string}>("/auth/me").then(p=>setName(p.full_name)).catch(()=>setName("Akun"));},[]);
  return (
    <header className="sticky top-0 z-30 flex h-20 w-full items-center justify-between border-b border-[#0E55A1] bg-[#126AC8] px-4 text-white md:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          className="rounded-xl bg-white/15 text-white hover:bg-white/25 p-2 text-white lg:hidden"
          aria-label="Buka menu"
        >
          <Icon icon="solar:hamburger-menu-linear" width={22} height={22} />
        </button>
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-white/80">{roleLabels[role]}</p>
          <h2 className="font-display text-lg font-semibold text-white">{title}</h2>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <div className="hidden items-center gap-2 rounded-xl border border-white/25 bg-white/15 px-3 py-2 text-sm text-white/85 md:flex">
          <Icon icon="solar:magnifer-linear" width={18} height={18} />
          <span>Cari cepat...</span>
        </div>
        <button type="button" className="rounded-xl bg-white/15 text-white hover:bg-white/25 p-2.5 text-white" aria-label="Notifikasi">
          <Icon icon="solar:bell-bing-bold-duotone" width={20} height={20} />
        </button>
        <div className="flex items-center gap-2 rounded-xl bg-white/15 text-white hover:bg-white/25 px-2.5 py-1.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-[#126AC8]">
            AK
          </span>
          <div className="hidden sm:block">
            <p className="text-sm font-medium text-white">{name || "Memuat…"}</p>
            <p className="text-xs text-white/80">{roleLabels[role]}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
