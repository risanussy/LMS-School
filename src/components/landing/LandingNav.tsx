"use client";

import Link from "next/link";
import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { Button } from "@/components/ui/Button";

export function LandingNav() {
  const [open, setOpen] = useState(false);

  return (
    <header className="lms-pub-header bg-white border-b border-[#126AC8]/12 text-[#0F2942] absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-5 md:px-6">
        <Link href="/" className="flex items-center gap-3 text-[#0F2942]">
          <img src="/ion%20edu.png" alt="ION EDU" className="h-10 w-10 shrink-0 object-contain" /><span className="font-display text-xl font-bold tracking-tight text-[#0F2942]">ION EDU</span></Link>

        <nav className="lms-pub-nav hidden items-center gap-6 text-sm text-[#0F2942]/80 lg:flex">
          <a href="#fitur" className="hover:text-[#0F2942]">
            Fitur
          </a>
          <a href="#kegiatan" className="hover:text-[#0F2942]">
            Kegiatan
          </a>
          <a href="#prestasi" className="hover:text-[#0F2942]">
            Prestasi
          </a>
          <a href="#peran" className="hover:text-[#0F2942]">
            Peran
          </a>
          <Link href="/profil" className="hover:text-[#0F2942]">
            Profil
          </Link>
          <Link href="/berita" className="hover:text-[#0F2942]">
            Berita
          </Link>
          <Link href="/ppdb" className="hover:text-[#0F2942]">
            PPDB
          </Link>
          <Link href="/layanan" className="hover:text-[#0F2942]">
            Layanan
          </Link>
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Button href="/login" variant="ghost" className="lms-pub-ghost-btn text-[#0F2942] hover:!bg-[#EAF3FD] hover:!text-[#0A3D75]">
            Masuk
          </Button>
          <Button href="/login" variant="accent">
            <span className="text-white">Coba Demo</span>
          </Button>
        </div>

        <button
          type="button"
          className="lms-pub-menu-btn rounded-xl bg-white/10 p-2 text-[#0F2942] lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label="Menu"
        >
          <Icon icon={open ? "solar:close-circle-linear" : "solar:hamburger-menu-linear"} width={22} height={22} />
        </button>
      </div>

      {open ? (
        <div className="lms-pub-drawer mx-4 rounded-2xl border border-white/10 bg-white/95 p-4 text-[#0F2942] backdrop-blur lg:hidden">
          <div className="flex flex-col gap-3.5 text-base font-medium">
            <a href="#fitur" onClick={() => setOpen(false)}>
              Fitur
            </a>
            <a href="#kegiatan" onClick={() => setOpen(false)}>
              Kegiatan
            </a>
            <a href="#prestasi" onClick={() => setOpen(false)}>
              Prestasi
            </a>
            <a href="#peran" onClick={() => setOpen(false)}>
              Peran
            </a>
            <Link href="/profil" onClick={() => setOpen(false)}>
              Profil
            </Link>
            <Link href="/berita" onClick={() => setOpen(false)}>
              Berita
            </Link>
            <Link href="/ppdb" onClick={() => setOpen(false)}>
              PPDB
            </Link>
            <Link href="/layanan" onClick={() => setOpen(false)}>
              Layanan
            </Link>
            <Button href="/login" variant="accent" className="mt-2 w-full">
              Masuk / Demo
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
