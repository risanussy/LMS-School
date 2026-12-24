"use client";

import Link from "next/link";
import { useState } from "react";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { LanguageToggle } from "@/components/ui/LanguageToggle";
import { useLanguage } from "@/components/ui/LanguageProvider";

export function LandingNav() {
  const [open, setOpen] = useState(false);
  const { dict } = useLanguage();

  return (
    <header className="lms-pub-header bg-white border-b border-[#126AC8]/12 text-[#0F2942] absolute inset-x-0 top-0 z-50">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-5 md:px-6">
        <BrandLogo href="/" />

        <nav className="lms-pub-nav hidden items-center gap-4 text-sm text-[#0F2942]/80 lg:flex xl:gap-6">
          <a href="#fitur" className="hover:text-[#0F2942]">
            {dict.nav.features}
          </a>
          <a href="#kegiatan" className="hover:text-[#0F2942]">
            {dict.nav.activities}
          </a>
          <a href="#prestasi" className="hover:text-[#0F2942]">
            {dict.nav.achievements}
          </a>
          <a href="#peran" className="hover:text-[#0F2942]">
            {dict.nav.roles}
          </a>
          <Link href="/profil" className="hover:text-[#0F2942]">
            {dict.nav.profile}
          </Link>
          <Link href="/berita" className="hover:text-[#0F2942]">
            {dict.nav.news}
          </Link>
          <Link href="/ppdb" className="hover:text-[#0F2942]">
            {dict.nav.admissions}
          </Link>
          <Link href="/layanan" className="hover:text-[#0F2942]">
            {dict.nav.services}
          </Link>
        </nav>

        <div className="hidden items-center gap-2.5 lg:flex">
          <LanguageToggle variant="nav" />
          <Button
            href="/login"
            variant="ghost"
            className="lms-pub-ghost-btn text-[#0F2942] hover:!bg-[#EAF3FD] hover:!text-[#0A3D75]"
          >
            {dict.nav.signIn}
          </Button>
          <Button href="/login" variant="accent">
            <span className="text-white">{dict.nav.tryDemo}</span>
          </Button>
        </div>

        <button
          type="button"
          className="lms-pub-menu-btn rounded-xl bg-white/10 p-2 text-[#0F2942] lg:hidden"
          onClick={() => setOpen((v) => !v)}
          aria-label={dict.nav.menuAria}
        >
          <Icon
            icon={open ? "solar:close-circle-linear" : "solar:hamburger-menu-linear"}
            width={22}
            height={22}
          />
        </button>
      </div>

      {open ? (
        <div className="lms-pub-drawer mx-4 rounded-2xl border border-white/10 bg-white/95 p-4 text-[#0F2942] backdrop-blur lg:hidden">
          <div className="flex flex-col gap-3.5 text-base font-medium">
            <a href="#fitur" onClick={() => setOpen(false)}>
              {dict.nav.features}
            </a>
            <a href="#kegiatan" onClick={() => setOpen(false)}>
              {dict.nav.activities}
            </a>
            <a href="#prestasi" onClick={() => setOpen(false)}>
              {dict.nav.achievements}
            </a>
            <a href="#peran" onClick={() => setOpen(false)}>
              {dict.nav.roles}
            </a>
            <Link href="/profil" onClick={() => setOpen(false)}>
              {dict.nav.profile}
            </Link>
            <Link href="/berita" onClick={() => setOpen(false)}>
              {dict.nav.news}
            </Link>
            <Link href="/ppdb" onClick={() => setOpen(false)}>
              {dict.nav.admissions}
            </Link>
            <Link href="/layanan" onClick={() => setOpen(false)}>
              {dict.nav.services}
            </Link>
            <div className="pt-1">
              <LanguageToggle variant="nav" />
            </div>
            <Button href="/login" variant="accent" className="mt-1 w-full">
              {dict.nav.signInDemo}
            </Button>
          </div>
        </div>
      ) : null}
    </header>
  );
}
