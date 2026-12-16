import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { Icon } from "@/components/ui/Icon";
import { API_URL } from "@/lib/api";

export const metadata: Metadata = {
  title: "Berita — ION EDU",
  description: "Kabar terbaru kegiatan, prestasi, dan liputan sekolah ION EDU.",
};

type NewsArticle = {
  slug: string;
  src: string;
  category: string;
  date: string;
  title: string;
  excerpt: string;
  content: string;
  isPinned?: boolean;
};

const fallbackArticles: NewsArticle[] = [
  {
    slug: "siswa-ion-edu-raih-medali-emas-olimpiade-sains",
    src: "/images/prestasi-olimpiade.jpg",
    category: "Prestasi",
    date: "12 November 2026",
    title: "Siswa ION EDU Raih Medali Emas Olimpiade Sains Tingkat Kota",
    excerpt:
      "Tim sains kelas XI berhasil menyisihkan puluhan sekolah dan melaju ke seleksi provinsi bulan depan.",
    content:
      "Tim sains kelas XI ION EDU berhasil meraih medali emas pada ajang Olimpiade Sains Tingkat Kota setelah menyisihkan puluhan sekolah peserta.\n\nPersiapan dilakukan secara intensif bersama guru pembimbing melalui latihan eksperimen laboratorium dan pembahasan soal tingkat nasional. Tim dijadwalkan melaju ke seleksi tingkat provinsi bulan depan.",
  },
  {
    slug: "hari-olahraga-sekolah-sportivitas-kebersamaan",
    src: "/images/kegiatan-olahraga.jpg",
    category: "Kegiatan",
    date: "5 November 2026",
    title: "Hari Olahraga Sekolah: Sportivitas dan Semangat Kebersamaan",
    excerpt: "Lomba antarkelas digelar sehari penuh dengan partisipasi siswa, guru, dan orang tua.",
    content:
      "Hari Olahraga Sekolah ION EDU digelar sehari penuh di lapangan utama dengan berbagai cabang pertandingan antarkelas mulai dari basket, futsal, hingga estafet.\n\nKegiatan ini mempererat kebersamaan antara siswa, guru, dan orang tua sekaligus menumbuhkan budaya hidup sehat dan sportivitas di lingkungan sekolah.",
  },
  {
    slug: "pentas-budaya-nusantara-tari-musik-tradisional",
    src: "/images/kegiatan-budaya.jpg",
    category: "Budaya",
    date: "28 Oktober 2026",
    title: "Pentas Budaya Nusantara Tampilkan Tari dan Musik Tradisional",
    excerpt: "Siswa menampilkan karya seni dari berbagai daerah dalam rangkaian peringatan Bulan Bahasa.",
    content:
      "Dalam rangka memperingati Bulan Bahasa dan Sastra, siswa-siswi ION EDU menggelar Pentas Budaya Nusantara yang menampilkan tarian daerah, ansambel musik tradisional, serta pembacaan puisi.\n\nSetiap kelas membawakan tema provinsi yang berbeda lengkap dengan busana adat dan pameran karya literasi siswa.",
  },
  {
    slug: "klub-robotik-tampil-pameran-stem-regional",
    src: "/images/prestasi-robotik.jpg",
    category: "Prestasi",
    date: "20 Oktober 2026",
    title: "Klub Robotik Tampil di Pameran STEM Regional",
    excerpt: "Proyek robot pemilah sampah otomatis karya siswa mendapat apresiasi dari juri dan pengunjung.",
    content:
      "Klub Robotik ION EDU memamerkan prototipe robot pemilah sampah berbasis sensor dan mikrokontroler pada Pameran STEM Regional.\n\nInovasi tersebut mendapat apresiasi tinggi dari dewan juri dan pengunjung karena mampu memisahkan sampah organik dan anorganik secara otomatis.",
  },
  {
    slug: "ion-edu-lms-ujian-dan-rekap-nilai",
    src: "/images/kegiatan-kelas.jpg",
    category: "Akademik",
    date: "10 Oktober 2026",
    title: "ION EDU LMS Mulai Digunakan untuk Ujian dan Rekap Nilai",
    excerpt: "Guru kini dapat membuat ujian, memantau nilai, dan membagikan laporan ke orang tua secara real-time.",
    content:
      "Sistem pembelajaran digital ION EDU LMS resmi digunakan secara menyeluruh untuk pelaksanaan ujian berbasis komputer, absensi digital, dan rekapitulasi nilai.\n\nOrang tua kini dapat memantau perkembangan akademik, kehadiran, dan jadwal kegiatan anak secara transparan kapan saja.",
  },
];

function formatIndoDate(raw?: string): string {
  if (!raw) return "Terbaru";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).slice(0, 10);
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function resolveCoverUrl(raw: string | undefined, fallbackSrc: string): string {
  const val = (raw || "").trim();
  if (!val) return fallbackSrc;
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  const backendOrigin = /^https?:\/\//i.test(API_URL)
    ? new URL(API_URL).origin
    : "http://localhost:8080";
  return `${backendOrigin}${val.startsWith("/") ? val : `/${val}`}`;
}

async function getPublicNews(): Promise<NewsArticle[]> {
  try {
    const res = await fetch(`${API_URL}/public/news`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (!res.ok) return fallbackArticles;
    const json = await res.json();
    const list = Array.isArray(json.news)
      ? json.news
      : Array.isArray(json.data)
      ? json.data
      : [];
    if (list.length === 0) return fallbackArticles;

    return list.map(
      (
        item: {
          id?: string;
          slug?: string;
          title?: string;
          content?: string;
          summary?: string;
          category?: string;
          created_at?: string;
          image_url?: string;
          is_pinned?: boolean;
        },
        idx: number
      ) => {
        const fb = fallbackArticles[idx % fallbackArticles.length];
        return {
          slug: item.slug || item.id || fb.slug,
          src: resolveCoverUrl(item.image_url, fb.src),
          category: item.category || "Berita",
          date: formatIndoDate(item.created_at),
          title: item.title || "Berita Sekolah",
          excerpt: item.summary || item.content || "",
          content: item.content || item.summary || "",
          isPinned: Boolean(item.is_pinned),
        };
      }
    );
  } catch {
    return fallbackArticles;
  }
}

async function BeritaContent() {
  const list = await getPublicNews();
  const [featured, ...rest] = list;
  const featuredHref = `/berita/${encodeURIComponent(featured.slug)}`;

  return (
    <div className="bg-mist text-ink">
      <SiteHeader />

      <section className="mx-auto max-w-6xl px-4 pb-6 pt-16 md:px-6">
        <p className="text-sm uppercase tracking-[0.2em] text-sea">Berita sekolah</p>
        <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-5xl">
          Kabar terbaru dari ION EDU
        </h1>
        <p className="mt-4 max-w-xl text-sm text-muted md:text-base">
          Liputan kegiatan, prestasi siswa, dan kabar terbaru dari sekolah ION EDU.
        </p>
      </section>

      <section className="mx-auto max-w-6xl px-4 pb-20 md:px-6">
        <article className="group grid overflow-hidden rounded-[2rem] border border-line bg-surface shadow-[var(--shadow)] md:grid-cols-2">
          <Link
            href={featuredHref}
            className="relative block aspect-[4/3] overflow-hidden md:aspect-auto md:min-h-[320px]"
          >
            <img
              src={featured.src}
              alt={featured.title}
              className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
            />
          </Link>
          <div className="flex flex-col justify-center p-7 md:p-10">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              {featured.isPinned ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-[#126AC8] px-3 py-1 font-semibold text-white">
                  <Icon icon="solar:pin-bold" width={13} height={13} />
                  Berita Utama
                </span>
              ) : null}
              <span className="rounded-full bg-foam px-3 py-1 font-semibold text-sea">
                {featured.category}
              </span>
              <span className="text-muted">{featured.date}</span>
            </div>
            <Link href={featuredHref}>
              <h2 className="mt-4 font-display text-2xl font-semibold leading-snug transition hover:text-sea md:text-3xl">
                {featured.title}
              </h2>
            </Link>
            <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-muted">
              {featured.excerpt}
            </p>
            <div className="mt-6">
              <Link
                href={featuredHref}
                className="inline-flex items-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E55A1]"
              >
                Baca selengkapnya
                <Icon icon="solar:arrow-right-linear" width={18} height={18} />
              </Link>
            </div>
          </div>
        </article>

        {rest.length > 0 ? (
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {rest.map((a) => {
              const href = `/berita/${encodeURIComponent(a.slug)}`;
              return (
                <Link
                  key={a.slug}
                  href={href}
                  className="group flex flex-col overflow-hidden rounded-3xl border border-line bg-surface transition hover:-translate-y-1 hover:shadow-[var(--shadow)]"
                >
                  <div className="relative aspect-[4/3] overflow-hidden">
                    <img
                      src={a.src}
                      alt={a.title}
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-105"
                    />
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="rounded-full bg-foam px-2.5 py-1 font-semibold text-sea">
                        {a.category}
                      </span>
                      <span className="text-muted">{a.date}</span>
                    </div>
                    <h3 className="mt-3 font-display text-lg font-semibold leading-snug group-hover:text-sea">
                      {a.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-muted">
                      {a.excerpt}
                    </p>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-sea">
                      Baca selengkapnya
                      <Icon icon="solar:arrow-right-linear" width={15} height={15} />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        ) : null}
      </section>

      <SiteFooter />
    </div>
  );
}

export default function BeritaPage() {
  return (
    <Suspense
      fallback={
        <div className="bg-mist text-ink">
          <SiteHeader />
          <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
            <div className="h-80 animate-pulse rounded-[2rem] bg-surface" />
          </div>
          <SiteFooter />
        </div>
      }
    >
      <BeritaContent />
    </Suspense>
  );
}
