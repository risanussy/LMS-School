"use client";

import Link from "next/link";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { useLanguage } from "@/components/ui/LanguageProvider";

export function SiteFooter() {
  const { dict } = useLanguage();

  return (
    <footer className="lms-pub-footer border-t border-line bg-white text-[#0F2942]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
        <BrandLogo subtitle={dict.footer.siteSubtitle} />
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#0F2942]/65">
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
          <Link href="/login" className="hover:text-[#0F2942]">
            {dict.nav.signIn}
          </Link>
        </nav>
        <p className="text-sm text-[#0F2942]/55">© 2026 ION EDU.</p>
      </div>
    </footer>
  );
}
