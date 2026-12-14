import Link from "next/link";
import { Icon } from "@/components/ui/Icon";

export function SiteFooter() {
  return (
    <footer className="border-t border-line bg-white text-[#0F2942]">
      <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
        <div className="flex items-center gap-3">
          <img src="/ion%20edu.png" alt="ION EDU" className="h-9 w-9 shrink-0 object-contain" />
          <div>
            <p className="font-display font-semibold"><img src="/ion%20edu.png" alt="ION EDU" className="h-9 w-9 object-contain" /><span>ION EDU</span></p>
            <p className="text-xs text-[#0F2942]/55">LMS Sekolah · didukung ION EDU</p>
          </div>
        </div>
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
