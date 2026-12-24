import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { BrandLogo } from "@/components/ui/BrandLogo";

export function SiteFooter() {
  return (
    <footer className="lms-pub-footer border-t border-line bg-white text-[#0F2942]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
        <BrandLogo subtitle="LMS Sekolah · didukung ION EDU" />
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-[#0F2942]/65">
          <Link href="/profil" className="hover:text-[#0F2942]">Profil</Link>
          <Link href="/berita" className="hover:text-[#0F2942]">Berita</Link>
          <Link href="/ppdb" className="hover:text-[#0F2942]">PPDB</Link>
          <Link href="/layanan" className="hover:text-[#0F2942]">Layanan</Link>
          <Link href="/login" className="hover:text-[#0F2942]">Masuk</Link>
        </nav>
        <p className="text-sm text-[#0F2942]/55">© 2026 ION EDU.</p>
      </div>
    </footer>
  );
}
