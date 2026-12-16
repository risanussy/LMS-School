import Image from "next/image";
import { LandingNav } from "@/components/landing/LandingNav";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";

const features = [
  {
    icon: "solar:users-group-rounded-bold-duotone",
    title: "Empat peran terhubung",
    desc: "Admin, guru, siswa, dan orang tua punya ruang kerja masing-masing tanpa saling bercampur.",
  },
  {
    icon: "solar:document-text-bold-duotone",
    title: "Ujian & nilai",
    desc: "Buat ujian, impor soal, pantau rekap rata-rata, nilai tertinggi, dan kelulusan.",
  },
  {
    icon: "solar:checklist-minimalistic-bold-duotone",
    title: "Absensi & jadwal",
    desc: "Ringkasan kehadiran, jadwal harian, dan aktivitas belajar terlihat jelas setiap hari.",
  },
  {
    icon: "solar:wallet-money-bold-duotone",
    title: "Keuangan sekolah",
    desc: "SPP, tunggakan, riwayat bayar, dan unduhan bukti pembayaran untuk orang tua.",
  },
];

const kegiatan = [
  {
    src: "/images/kegiatan-kelas.jpg",
    title: "Belajar Kolaboratif",
    desc: "Praktik sains dan proyek kelas yang aktif.",
    span: "md:col-span-2 md:row-span-2",
  },
  {
    src: "/images/kegiatan-olahraga.jpg",
    title: "Hari Olahraga",
    desc: "Semangat kompetisi sehat di lapangan.",
    span: "",
  },
  {
    src: "/images/kegiatan-budaya.jpg",
    title: "Pentas Budaya",
    desc: "Tari dan seni tradisional di panggung sekolah.",
    span: "",
  },
];

const prestasi = [
  {
    src: "/images/prestasi-olimpiade.jpg",
    title: "Juara Olimpiade Sains",
    desc: "Medali emas tingkat kota.",
  },
  {
    src: "/images/prestasi-debat.jpg",
    title: "Tim Debat Bahasa",
    desc: "Finalis kompetisi antar sekolah.",
  },
  {
    src: "/images/prestasi-robotik.jpg",
    title: "Klub Robotik",
    desc: "Proyek unggulan pameran STEM.",
  },
];

const solusi = [
  { icon: "solar:question-circle-bold-duotone", title: "Bank Soal", desc: "Kumpulan soal terkurasi per mapel dan tingkat kesulitan." },
  { icon: "solar:check-read-bold-duotone", title: "Auto Grade", desc: "Penilaian otomatis pilihan ganda dengan rekap instan." },
  { icon: "solar:qr-code-bold-duotone", title: "QR Absensi", desc: "Presensi siswa cukup dengan memindai kode QR." },
  { icon: "solar:card-bold-duotone", title: "Payment Gateway", desc: "Bayar SPP lewat VA, e-wallet, dan QRIS dengan status real-time." },
  { icon: "solar:buildings-2-bold-duotone", title: "Multi Sekolah", desc: "Kelola banyak sekolah atau cabang dalam satu akun yayasan." },
  { icon: "solar:hand-heart-bold-duotone", title: "Managed Service", desc: "Pendampingan, training, dan support ber-SLA dari ION EDU." },
];

const roles = [
  {
    title: "Admin Sekolah",
    desc: "Kelola siswa, guru, kelas, ujian, cuti, pengumuman, dan pemasukan sekolah.",
    href: "/login?role=admin",
    icon: "solar:shield-user-bold-duotone",
  },
  {
    title: "Guru",
    desc: "Unggah materi, buat tugas, input nilai, absensi, dan pantau kelas diampu.",
    href: "/login?role=guru",
    icon: "solar:user-speak-bold-duotone",
  },
  {
    title: "Siswa",
    desc: "Lihat jadwal, materi, tugas, ujian, nilai, dan perkembangan belajar.",
    href: "/login?role=siswa",
    icon: "solar:notebook-bookmark-bold-duotone",
  },
  {
    title: "Orang Tua",
    desc: "Pantau akademik anak, absensi, tagihan, pengumuman, dan pesan ke guru.",
    href: "/login?role=orang-tua",
    icon: "solar:heart-bold-duotone",
  },  
];

export default function HomePage() {
  return (
    <div className="bg-mist text-[#0F2942]">
      <section className="relative min-h-[100svh] overflow-hidden bg-gradient-to-br from-[#0A4F99] via-[#126AC8] to-[#2580E8] text-white text-white">
        <div className="pointer-events-none mesh absolute inset-0 opacity-40" />
        <LandingNav />

        <div className="relative z-20 mx-auto grid min-h-[100svh] max-w-7xl items-center gap-10 px-4 pb-16 pt-28 md:grid-cols-2 md:gap-12 md:px-6 md:pb-10 md:pt-24">
          <div className="max-w-xl">
            <p className="animate-rise text-sm uppercase tracking-[0.28em] text-[#FFFFFF]">LMS Sekolah</p>
            <h1 className="animate-rise delay-1 mt-4 font-display text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
              ION EDU
            </h1>
            <p className="animate-rise delay-2 mt-5 text-base leading-relaxed text-white/75 md:text-lg">
              Satu platform untuk mengelola pembelajaran, kehadiran, ujian, dan keuangan sekolah — dari ruang admin hingga
              rumah orang tua.
            </p>
            <div className="animate-rise delay-3 mt-8 flex flex-wrap gap-3 !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3]">
              <Button href="/login" variant="accent" className="px-5 py-3 bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3]">
                Masuk ke Demo
                <Icon icon="solar:arrow-right-linear" width={18} height={18} />
              </Button>
              <Button href="#fitur" variant="ghost" className="border border-white/20 px-5 py-3 text-white hover:!bg-white/15 !text-white hover:!bg-white/15 hover:!text-white/10">
                Lihat fitur
              </Button>
            </div>
          </div>

          <div className="animate-rise delay-2 justify-self-center md:justify-self-end">
            <Image
              src="/images/hero-casual.jpg"
              alt="Tiga pelajar berpakaian santai di halaman sekolah"
              width={1024}
              height={682}
              priority
              className="h-auto w-full max-w-[520px] rounded-[2rem] object-cover shadow-[0_28px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/15 md:max-w-[560px] lg:max-w-[620px]"
            />
          </div>
        </div>
      </section>

      <section id="fitur" className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="max-w-2xl">
          <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">Fitur inti</p>
          <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
            Dirancang untuk operasional sekolah sehari-hari
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {features.map((item) => (
            <article key={item.title} className="rounded-3xl border border-line bg-surface !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] p-6 shadow-[var(--shadow)]">
              <div className="mb-4 inline-flex rounded-2xl bg-foam p-3 text-[#126AC8]">
                <Icon icon={item.icon} width={26} height={26} />
              </div>
              <h3 className="font-display text-xl font-semibold">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted">{item.desc}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="kegiatan" className="border-t border-line bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] text-[#0F2942] border border-[#126AC8]/15">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">Kegiatan sekolah</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Ruang belajar yang hidup di luar layar
            </h2>
            <p className="mt-3 text-sm text-white/65 md:text-base">
              Dokumentasi kegiatan harian siswa — dari kelas, olahraga, hingga pentas budaya.
            </p>
          </div>

          <div className="mt-10 grid auto-rows-[240px] gap-4 md:grid-cols-3 md:auto-rows-[260px]">
            {kegiatan.map((item) => (
              <figure
                key={item.title}
                className={`group relative overflow-hidden rounded-[1.5rem] ${item.span}`}
              >
                <Image
                  src={item.src}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 pt-16 text-white">
                  <p className="font-display text-lg font-semibold text-white">{item.title}</p>
                  <p className="mt-1 text-sm text-white/80">{item.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="prestasi" className="bg-mist">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">Prestasi siswa</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Apresiasi capaian yang membanggakan
            </h2>
            <p className="mt-3 text-sm text-muted md:text-base">
              Jejak prestasi akademik dan non-akademik yang menumbuhkan rasa percaya diri siswa.
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {prestasi.map((item) => (
              <figure key={item.title} className="group">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <Image
                    src={item.src}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover transition duration-700 group-hover:scale-105"
                  />
                </div>
                <figcaption className="mt-4">
                  <p className="font-display text-xl font-semibold text-[#0F2942]">{item.title}</p>
                  <p className="mt-1 text-sm text-muted">{item.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section id="peran" className="border-y border-line bg-foam/60">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-white">Peran pengguna</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Masuk sesuai peran, langsung ke dashboard yang relevan
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map((role) => (
              <a
                key={role.title}
                href={role.href}
                className="group rounded-3xl border border-line bg-surface !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] p-5 transition hover:-translate-y-1 hover:border-sea/30 hover:shadow-[var(--shadow)]"
              >
                <div className="mb-4 inline-flex rounded-2xl bg-[#126AC8] p-3 text-white transition group-hover:bg-[#126AC8] group-hover:text-white">
                  <Icon icon={role.icon} width={24} height={24} />
                </div>
                <h3 className="font-display text-lg font-semibold">{role.title}</h3>
                <p className="mt-2 text-sm text-muted">{role.desc}</p>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section id="alur" className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="grid items-center gap-10 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">Siap dikembangkan</p>
            <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
              Frontend Next.js sekarang. Backend Gin menyusul.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted md:text-base">
              UI ini memakai data mock agar seluruh alur peran bisa dieksplorasi. Nanti cukup ganti sumber data ke API
              Golang + Gin tanpa mengubah struktur halaman.
            </p>
            <div className="mt-8">
              <Button href="/login" variant="primary" className="px-5 py-3">
                Mulai eksplorasi
              </Button>
            </div>
          </div>
          <div className="rounded-[2rem] bg-[#126AC8] p-8 text-white">
            <ul className="space-y-5 text-sm text-white/80">
              <li className="flex gap-3">
                <Icon icon="solar:check-circle-bold" className="mt-0.5 text-[#126AC8]" width={20} height={20} />
                Dashboard ringkas per peran
              </li>
              <li className="flex gap-3">
                <Icon icon="solar:check-circle-bold" className="mt-0.5 text-[#126AC8]" width={20} height={20} />
                Manajemen siswa, materi, tugas, dan ujian
              </li>
              <li className="flex gap-3">
                <Icon icon="solar:check-circle-bold" className="mt-0.5 text-[#126AC8]" width={20} height={20} />
                Keuangan, pengumuman, dan pesan orang tua
              </li>
              <li className="flex gap-3">
                <Icon icon="solar:check-circle-bold" className="mt-0.5 text-[#126AC8]" width={20} height={20} />
                Tailwind + Iconify siap produksi
              </li>
            </ul>
          </div>
        </div>
      </section>

      <section id="solusi" className="border-t border-line bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] text-[#0F2942] border border-[#126AC8]/15">
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">Solusi ION EDU</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight md:text-4xl">
                Lebih lengkap dengan ekosistem ION EDU
              </h2>
              <p className="mt-3 text-sm text-dark/65 md:text-base">
                Fitur tambahan yang menyempurnakan ION EDU — dari bank soal hingga layanan terkelola.
              </p>
            </div>
          <Button
            href="/layanan"
            variant="accent"
            className="bg-[#126AC8] px-5 py-3 !text-white hover:bg-[#0E55A1]"
          >
            Lihat layanan
            <Icon icon="solar:arrow-right-linear" width={18} height={18} />
          </Button>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {solusi.map((item) => (
                <article
                  key={item.title}
                  className="rounded-3xl border border-[#126AC8]/15 bg-[#F7FAFE] p-6 transition hover:border-[#126AC8]/35 hover:bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] hover:shadow-[var(--shadow)] text-[#126AC8]"
                >
                  <div className="mb-4 inline-flex rounded-2xl bg-[#EAF3FC] p-3 text-[#126AC8]">
                    <Icon icon={item.icon} width={26} height={26} />
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#0F2942]">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#5A7188]">{item.desc}</p>
                </article>
              ))}
          </div>
        </div>
      </section>
      <footer className="border-t border-line bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0E56A3] text-[#0F2942]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
          <div className="flex items-center gap-3">
            <img
              src="/ion%20edu.png"
              alt="ION EDU"
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div>
              <p className="font-display font-semibold text-[#0F2942]">ION EDU</p>
              <p className="text-xs text-[#5A7188]">LMS Sekolah · Frontend Next.js</p>
            </div>
          </div>
          <p className="text-sm text-[#5A7188]">© 2026 ION EDU. Siap dihubungkan ke API Gin.</p>
        </div>
      </footer>
    </div>
  );
}
