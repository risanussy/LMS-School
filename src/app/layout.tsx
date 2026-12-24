import type { Metadata, Viewport } from "next";
import { Fraunces, Manrope } from "next/font/google";
import { LanguageProvider } from "@/components/ui/LanguageProvider";
import { ThemeRouteSync } from "@/components/ui/ThemeRouteSync";
import "./globals.css";

const display = Fraunces({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const body = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "ION EDU — LMS Sekolah",
  description:
    "Platform pembelajaran sekolah untuk admin, guru, siswa, dan orang tua. Kelola kelas, ujian, absensi, dan keuangan dalam satu tempat.",
};

export const viewport: Viewport = {
  width: 700,
  initialScale: 0.56,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html suppressHydrationWarning lang="id" className={`${display.variable} ${body.variable} h-full`}>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){var w=window.screen.width||window.innerWidth;var m=document.querySelector('meta[name=\"viewport\"]');if(!m){m=document.createElement('meta');m.name='viewport';document.head.appendChild(m);}if(w>0&&w<768){var s=Math.max(0.45,Math.min(1,+(w/700).toFixed(3)));m.setAttribute('content','width=700, initial-scale='+s);}else{m.setAttribute('content','width=device-width, initial-scale=1');}})();",
          }}
        />
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var t=localStorage.getItem('lms_theme')||localStorage.getItem('lms_admin_theme');document.documentElement.dataset.theme=t==='dark'?'dark':'light';var l=localStorage.getItem('lms_lang');document.documentElement.lang=l==='en'?'en':'id';}catch(e){}})();",
          }}
        />
      </head>
      <body suppressHydrationWarning className="min-h-full antialiased">
        <LanguageProvider>
          <ThemeRouteSync />
          {children}
        </LanguageProvider>
      </body>
    </html>
  );
}
