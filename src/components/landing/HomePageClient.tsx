"use client";

import Image from "next/image";
import { LandingNav } from "@/components/landing/LandingNav";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { useLanguage } from "@/components/ui/LanguageProvider";

const featureIcons = [
  "solar:users-group-rounded-bold-duotone",
  "solar:document-text-bold-duotone",
  "solar:checklist-minimalistic-bold-duotone",
  "solar:wallet-money-bold-duotone",
];

const kegiatanMeta = [
  { src: "/images/kegiatan-kelas.jpg", span: "md:col-span-2 md:row-span-2" },
  { src: "/images/kegiatan-olahraga.jpg", span: "" },
  { src: "/images/kegiatan-budaya.jpg", span: "" },
];

const prestasiSrc = [
  "/images/prestasi-olimpiade.jpg",
  "/images/prestasi-debat.jpg",
  "/images/prestasi-robotik.jpg",
];

const roleMeta = [
  { href: "/login?role=admin", icon: "solar:shield-user-bold-duotone" },
  { href: "/login?role=guru", icon: "solar:user-speak-bold-duotone" },
  { href: "/login?role=siswa", icon: "solar:notebook-bookmark-bold-duotone" },
  { href: "/login?role=orang-tua", icon: "solar:heart-bold-duotone" },
];

const solusiIcons = [
  "solar:question-circle-bold-duotone",
  "solar:check-read-bold-duotone",
  "solar:qr-code-bold-duotone",
  "solar:card-bold-duotone",
  "solar:buildings-2-bold-duotone",
  "solar:hand-heart-bold-duotone",
];

export function HomePageClient() {
  const { dict } = useLanguage();
  const h = dict.home;

  return (
    <div className="bg-mist text-[#0F2942]">
      <section className="lms-hero relative overflow-hidden bg-gradient-to-br from-[#0A4F99] via-[#126AC8] to-[#2580E8] text-white lg:min-h-[88svh]">
        <div className="pointer-events-none mesh absolute inset-0 opacity-40" />
        <LandingNav />

        <div className="relative z-20 mx-auto grid max-w-7xl items-center gap-8 px-6 pb-14 pt-28 md:grid-cols-2 md:gap-12 md:pb-16 md:pt-32 lg:min-h-[88svh]">
          <div className="max-w-2xl">
            <p className="animate-rise text-base font-semibold uppercase tracking-[0.24em] text-white/90 md:text-sm">
              {h.heroEyebrow}
            </p>
            <h1 className="animate-rise delay-1 mt-3 font-display text-6xl font-bold leading-[1.05] tracking-tight md:text-7xl">
              ION EDU
            </h1>
            <p className="animate-rise delay-2 mt-5 text-xl leading-relaxed text-white/85 md:text-lg">
              {h.heroDesc}
            </p>
            <div className="animate-rise delay-3 mt-8 flex flex-wrap gap-3.5">
              <Button
                href="/login"
                variant="accent"
                className="lms-hero-cta h-12 px-6 text-base bg-white !text-[#126AC8] hover:!bg-[#EAF3FD] hover:!text-[#0A3D75] md:h-11 md:px-5 md:text-sm"
              >
                {h.heroCta}
                <Icon icon="solar:arrow-right-linear" width={20} height={20} />
              </Button>
              <Button
                href="#fitur"
                variant="ghost"
                className="h-12 border border-white/30 px-6 text-base !text-white hover:!bg-white/15 hover:!text-white md:h-11 md:px-5 md:text-sm"
              >
                {h.heroSecondary}
              </Button>
            </div>
          </div>

          <div className="animate-rise delay-2 w-full justify-self-center md:justify-self-end">
            <Image
              src="/images/hero-casual.jpg"
              alt={h.heroImgAlt}
              width={1024}
              height={682}
              priority
              className="aspect-[16/10] w-full rounded-[1.75rem] object-cover shadow-[0_28px_60px_rgba(0,0,0,0.35)] ring-1 ring-white/20 md:aspect-auto md:max-w-[580px] lg:max-w-[620px]"
            />
          </div>
        </div>
      </section>

      <section id="fitur" className="mx-auto max-w-6xl px-4 py-20 md:px-6">
        <div className="max-w-2xl">
          <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">
            {h.featuresEyebrow}
          </p>
          <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
            {h.featuresTitle}
          </h2>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          {h.features.map((item, idx) => (
            <article
              key={featureIcons[idx]}
              className="rounded-3xl border border-line bg-surface p-6 shadow-[var(--shadow)]"
            >
              <div className="mb-4 inline-flex rounded-2xl bg-foam p-3 text-[#126AC8]">
                <Icon icon={featureIcons[idx]} width={26} height={26} />
              </div>
              <h3 className="font-display text-xl font-semibold">{item.title}</h3>
              <p className="mt-2.5 text-base leading-relaxed text-muted md:text-sm">
                {item.desc}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        id="kegiatan"
        className="lms-section-alt border-t border-line bg-white text-[#0F2942] border border-[#126AC8]/15"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">
              {h.activitiesEyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
              {h.activitiesTitle}
            </h2>
            <p className="mt-3 text-base text-[#5A7188]">{h.activitiesDesc}</p>
          </div>

          <div className="mt-10 grid auto-rows-[240px] gap-4 md:grid-cols-3 md:auto-rows-[260px]">
            {h.activities.map((item, idx) => (
              <figure
                key={kegiatanMeta[idx].src}
                className={`group relative overflow-hidden rounded-[1.5rem] ${kegiatanMeta[idx].span}`}
              >
                <Image
                  src={kegiatanMeta[idx].src}
                  alt={item.title}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover transition duration-700 group-hover:scale-105"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-5 pt-16 text-white">
                  <p className="font-display text-lg font-semibold text-white">
                    {item.title}
                  </p>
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
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">
              {h.achievementsEyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
              {h.achievementsTitle}
            </h2>
            <p className="mt-3 text-sm text-muted md:text-base">
              {h.achievementsDesc}
            </p>
          </div>

          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {h.achievements.map((item, idx) => (
              <figure key={prestasiSrc[idx]} className="group">
                <div className="relative aspect-[4/3] overflow-hidden rounded-[1.5rem]">
                  <Image
                    src={prestasiSrc[idx]}
                    alt={item.title}
                    fill
                    sizes="(max-width: 768px) 100vw, 33vw"
                    className="object-cover object-top transition duration-700 group-hover:scale-105"
                  />
                </div>
                <figcaption className="mt-4">
                  <p className="font-display text-xl font-semibold text-[#0F2942]">
                    {item.title}
                  </p>
                  <p className="mt-1 text-sm text-muted">{item.desc}</p>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section
        id="peran"
        className="lms-section-alt border-y border-line bg-foam/60"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[#126AC8]">
              {h.rolesEyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
              {h.rolesTitle}
            </h2>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {h.rolesList.map((role, idx) => (
              <a
                key={roleMeta[idx].href}
                href={roleMeta[idx].href}
                className="group rounded-3xl border border-line bg-surface p-5 transition hover:-translate-y-1 hover:border-sea/30 hover:shadow-[var(--shadow)]"
              >
                <div className="mb-4 inline-flex rounded-2xl bg-[#126AC8] p-3 text-white transition group-hover:bg-[#126AC8] group-hover:text-white">
                  <Icon icon={roleMeta[idx].icon} width={24} height={24} />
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
            <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">
              {h.flowEyebrow}
            </p>
            <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
              {h.flowTitle}
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted md:text-base">
              {h.flowDesc}
            </p>
            <div className="mt-8">
              <Button href="/login" variant="primary" className="px-5 py-3">
                {h.flowCta}
              </Button>
            </div>
          </div>
          <div className="lms-alur-card rounded-[2rem] bg-[#126AC8] p-8 text-white">
            <ul className="space-y-5 text-sm text-white/80">
              {h.flowPoints.map((point) => (
                <li key={point} className="flex gap-3">
                  <Icon
                    icon="solar:check-circle-bold"
                    className="mt-0.5 text-[#126AC8]"
                    width={20}
                    height={20}
                  />
                  {point}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section
        id="solusi"
        className="lms-section-alt border-t border-line bg-white text-[#0F2942] border border-[#126AC8]/15"
      >
        <div className="mx-auto max-w-6xl px-4 py-20 md:px-6">
          <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="text-sm uppercase tracking-[0.2em] text-[#126AC8]">
                {h.solutionsEyebrow}
              </p>
              <h2 className="mt-3 font-display text-4xl font-semibold tracking-tight md:text-4xl">
                {h.solutionsTitle}
              </h2>
              <p className="mt-3 text-sm text-dark/65 md:text-base">
                {h.solutionsDesc}
              </p>
            </div>
            <Button
              href="/layanan"
              variant="accent"
              className="bg-[#126AC8] px-5 py-3 !text-white hover:bg-[#0E55A1]"
            >
              {h.solutionsCta}
              <Icon icon="solar:arrow-right-linear" width={18} height={18} />
            </Button>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {h.solutions.map((item, idx) => (
              <article
                key={solusiIcons[idx]}
                className="lms-solusi-card rounded-3xl border border-[#126AC8]/15 bg-[#F7FAFE] p-6 transition hover:border-[#126AC8]/35 hover:bg-white hover:shadow-[var(--shadow)]"
              >
                <div className="mb-4 inline-flex rounded-2xl bg-[#EAF3FC] p-3 text-[#126AC8]">
                  <Icon icon={solusiIcons[idx]} width={26} height={26} />
                </div>
                <h3 className="font-display text-lg font-semibold text-[#0F2942]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#5A7188]">
                  {item.desc}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="lms-pub-footer border-t border-line bg-white text-[#0F2942]">
        <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-10 md:flex-row md:items-center md:justify-between md:px-6">
          <BrandLogo subtitle={dict.footer.homeSubtitle} />
          <p className="text-sm text-[#5A7188]">{dict.footer.copyright}</p>
        </div>
      </footer>
    </div>
  );
}
