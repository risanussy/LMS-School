import { Suspense } from "react";
import Link from "next/link";
import { SiteHeader } from "@/components/landing/SiteHeader";
import { SiteFooter } from "@/components/landing/SiteFooter";
import { Icon } from "@/components/ui/Icon";
import { API_URL } from "@/lib/api";

type NewsDetail = {
  slug: string;
  src: string;
  category: string;
  date: string;
  title: string;
  summary: string;
  content: string;
};

const fallbackArticles: NewsDetail[] = [
  {
    slug: "siswa-ion-edu-raih-medali-emas-olimpiade-sains",
    src: "/images/prestasi-olimpiade.jpg",
    category: "Prestasi",
    date: "12 November 2026",
    title: "Siswa ION EDU Raih Medali Emas Olimpiade Sains Tingkat Kota",
    summary:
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
    summary: "Lomba antarkelas digelar sehari penuh dengan partisipasi siswa, guru, dan orang tua.",
    content:
      "Hari Olahraga Sekolah ION EDU digelar sehari penuh di lapangan utama dengan berbagai cabang pertandingan antarkelas mulai dari basket, futsal, hingga estafet.\n\nKegiatan ini mempererat kebersamaan antara siswa, guru, dan orang tua sekaligus menumbuhkan budaya hidup sehat dan sportivitas di lingkungan sekolah.",
  },
  {
    slug: "pentas-budaya-nusantara-tari-musik-tradisional",
    src: "/images/kegiatan-budaya.jpg",
    category: "Budaya",
    date: "28 Oktober 2026",
    title: "Pentas Budaya Nusantara Tampilkan Tari dan Musik Tradisional",
    summary: "Siswa menampilkan karya seni dari berbagai daerah dalam rangkaian peringatan Bulan Bahasa.",
    content:
      "Dalam rangka memperingati Bulan Bahasa dan Sastra, siswa-siswi ION EDU menggelar Pentas Budaya Nusantara yang menampilkan tarian daerah, ansambel musik tradisional, serta pembacaan puisi.\n\nSetiap kelas membawakan tema provinsi yang berbeda lengkap dengan busana adat dan pameran karya literasi siswa.",
  },
  {
    slug: "klub-robotik-tampil-pameran-stem-regional",
    src: "/images/prestasi-robotik.jpg",
    category: "Prestasi",
    date: "20 Oktober 2026",
    title: "Klub Robotik Tampil di Pameran STEM Regional",
    summary: "Proyek robot pemilah sampah otomatis karya siswa mendapat apresiasi dari juri dan pengunjung.",
    content:
      "Klub Robotik ION EDU memamerkan prototipe robot pemilah sampah berbasis sensor dan mikrokontroler pada Pameran STEM Regional.\n\nInovasi tersebut mendapat apresiasi tinggi dari dewan juri dan pengunjung karena mampu memisahkan sampah organik dan anorganik secara otomatis.",
  },
  {
    slug: "ion-edu-lms-ujian-dan-rekap-nilai",
    src: "/images/kegiatan-kelas.jpg",
    category: "Akademik",
    date: "10 Oktober 2026",
    title: "ION EDU LMS Mulai Digunakan untuk Ujian dan Rekap Nilai",
    summary: "Guru kini dapat membuat ujian, memantau nilai, dan membagikan laporan ke orang tua secara real-time.",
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

function resolveCoverUrl(raw?: string): string {
  const val = (raw || "").trim();
  if (!val) return "/images/kegiatan-kelas.jpg";
  if (/^(https?:|data:|blob:)/i.test(val)) return val;
  const backendOrigin = /^https?:\/\//i.test(API_URL)
    ? new URL(API_URL).origin
    : "http://localhost:8080";
  return `${backendOrigin}${val.startsWith("/") ? val : `/${val}`}`;
}

async function fetchNewsDetail(slug: string): Promise<NewsDetail | null> {
  const decoded = decodeURIComponent(slug);
  try {
    const res = await fetch(`${API_URL}/public/news/${encodeURIComponent(decoded)}`, {
      cache: "no-store",
      signal: AbortSignal.timeout(4000),
    });
    if (res.ok) {
      const item = await res.json();
      return {
        slug: item.slug || item.id || decoded,
        src: resolveCoverUrl(item.image_url),
        category: item.category || "Berita",
        date: formatIndoDate(item.created_at),
        title: item.title || "Berita Sekolah",
        summary: item.summary || "",
        content: item.content || item.summary || "",
      };
    }
  } catch {
    // fallback ke artikel contoh
  }
  return fallbackArticles.find((a) => a.slug === decoded) || null;
}

async function DetailBeritaPageContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await fetchNewsDetail(slug);

  return (
    <div className="bg-mist text-ink">
      <SiteHeader />

      <main className="mx-auto max-w-4xl px-4 pb-24 pt-12 md:px-6">
        <Link
          href="/berita"
          className="inline-flex items-center gap-2 rounded-xl bg-foam px-3.5 py-2 text-sm font-semibold text-sea transition hover:bg-[#126AC8] hover:text-white"
        >
          <Icon icon="solar:arrow-left-linear" width={18} height={18} />
          Kembali ke Kabar & Berita
        </Link>

        {!article ? (
          <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center shadow-[var(--shadow)]">
            <h1 className="font-display text-2xl font-semibold text-ink">
              Berita tidak ditemukan
            </h1>
            <p className="mt-2 text-sm text-muted">
              Artikel yang Anda cari mungkin sudah dihapus atau belum diterbitkan.
            </p>
            <div className="mt-6">
              <Link
                href="/berita"
                className="inline-flex items-center gap-2 rounded-xl bg-[#126AC8] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E55A1]"
              >
                Lihat Semua Berita
              </Link>
            </div>
          </div>
        ) : (
          <article className="mt-8 overflow-hidden rounded-[2rem] border border-line bg-surface shadow-[var(--shadow)]">
            <div className="aspect-[16/9] w-full overflow-hidden bg-foam">
              <img
                src={article.src}
                alt={article.title}
                className="h-full w-full object-cover"
              />
            </div>

            <div className="p-7 md:p-12">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="rounded-full bg-foam px-3 py-1 font-semibold text-sea">
                  {article.category}
                </span>
                <span className="text-muted">{article.date}</span>
              </div>

              <h1 className="mt-4 font-display text-3xl font-semibold leading-tight tracking-tight md:text-4xl">
                {article.title}
              </h1>

              {article.summary && article.summary.trim() !== article.content.trim() ? (
                <p className="mt-4 rounded-2xl border border-line bg-foam/60 p-4 text-sm font-medium leading-relaxed text-ink md:text-base">
                  {article.summary}
                </p>
              ) : null}

              <div className="mt-6 space-y-4 whitespace-pre-line text-base leading-relaxed text-muted">
                {article.content || "Belum ada isi artikel."}
              </div>

              <div className="mt-10 border-t border-line pt-6">
                <Link
                  href="/berita"
                  className="inline-flex items-center gap-2 rounded-xl bg-[#126AC8] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#0E55A1]"
                >
                  <Icon icon="solar:arrow-left-linear" width={18} height={18} />
                  Lihat Berita Lainnya
                </Link>
              </div>
            </div>
          </article>
        )}
      </main>

      <SiteFooter />
    </div>
  );
}

export default function DetailBeritaPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="bg-mist text-ink">
          <div className="mx-auto max-w-4xl px-4 py-24">
            <div className="h-96 animate-pulse rounded-[2rem] bg-surface" />
          </div>
        </div>
      }
    >
      <DetailBeritaPageContent params={params} />
    </Suspense>
  );
}
