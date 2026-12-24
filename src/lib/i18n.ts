import type { Role } from "./types";

export type Language = "id" | "en";

export const STORAGE_LANG = "lms_lang";
export const LANG_EVENT = "lms-lang-change";

export function readStoredLang(): Language {
  if (typeof window === "undefined") return "id";
  try {
    return localStorage.getItem(STORAGE_LANG) === "en" ? "en" : "id";
  } catch {
    return "id";
  }
}

export function applyLangToDom(lang: Language) {
  if (typeof document === "undefined") return;
  document.documentElement.lang = lang;
}

export function saveAndApplyLang(lang: Language) {
  applyLangToDom(lang);
  try {
    localStorage.setItem(STORAGE_LANG, lang);
    window.dispatchEvent(new CustomEvent<Language>(LANG_EVENT, { detail: lang }));
  } catch {
    // ignore storage errors
  }
}

export const navLabels: Record<string, Record<Language, string>> = {
  // Admin
  "/admin": { id: "Dashboard", en: "Dashboard" },
  "/admin/siswa": { id: "Siswa", en: "Students" },
  "/admin/guru": { id: "Guru", en: "Teachers" },
  "/admin/orang-tua": { id: "Orang Tua", en: "Parents" },
  "/admin/mapel": { id: "Mapel", en: "Subjects" },
  "/admin/kelas": { id: "Kelas", en: "Classes" },
  "/admin/absensi": { id: "Absensi", en: "Attendance" },
  "/admin/ujian": { id: "Ujian", en: "Exams" },
  "/admin/keuangan": { id: "Keuangan", en: "Finance" },
  "/admin/cuti": { id: "Cuti", en: "Leave" },
  "/admin/berita": { id: "Kabar / Berita", en: "News" },
  "/admin/pengumuman": { id: "Pengumuman", en: "Announcements" },
  "/admin/bank-soal": { id: "Bank Soal", en: "Question Bank" },
  "/admin/absensi-qr": { id: "Absensi QR", en: "QR Attendance" },
  "/admin/laporan": { id: "Laporan", en: "Reports" },
  "/admin/multi-sekolah": { id: "Multi Sekolah", en: "Multi-School" },
  "/admin/integrasi": { id: "Integrasi", en: "Integrations" },
  "/admin/pengaturan": { id: "Pengaturan", en: "Settings" },
  // Guru
  "/guru": { id: "Dashboard", en: "Dashboard" },
  "/guru/materi": { id: "Materi Saya", en: "My Materials" },
  "/guru/tugas": { id: "Tugas", en: "Assignments" },
  "/guru/ujian": { id: "Ujian", en: "Exams" },
  "/guru/siswa": { id: "Siswa", en: "Students" },
  "/guru/absensi": { id: "Absensi", en: "Attendance" },
  "/guru/absensi-qr": { id: "Scan QR", en: "Scan QR" },
  "/guru/cuti": { id: "Cuti", en: "Leave" },
  "/guru/nilai": { id: "Nilai", en: "Grades" },
  "/guru/rapor": { id: "Rapor", en: "Report Card" },
  "/guru/bank-soal": { id: "Bank Soal", en: "Question Bank" },
  "/guru/auto-grade": { id: "Auto Grade", en: "Auto Grade" },
  "/guru/pesan": { id: "Pesan", en: "Messages" },
  "/guru/pengaturan": { id: "Pengaturan", en: "Settings" },
  // Siswa
  "/siswa": { id: "Dashboard", en: "Dashboard" },
  "/siswa/absensi": { id: "Absensi", en: "Attendance" },
  "/siswa/jadwal": { id: "Jadwal", en: "Schedule" },
  "/siswa/materi": { id: "Materi", en: "Materials" },
  "/siswa/nilai": { id: "Nilai", en: "Grades" },
  "/siswa/tugas": { id: "Tugas", en: "Assignments" },
  "/siswa/ujian": { id: "Ujian", en: "Exams" },
  "/siswa/rapor": { id: "Rapor", en: "Report Card" },
  "/siswa/absensi-qr": { id: "Scan QR", en: "Scan QR" },
  "/siswa/pengaturan": { id: "Pengaturan", en: "Settings" },
  // Orang Tua
  "/orang-tua": { id: "Dashboard", en: "Dashboard" },
  "/orang-tua/akademik": { id: "Akademik", en: "Academics" },
  "/orang-tua/absensi": { id: "Absensi", en: "Attendance" },
  "/orang-tua/tugas": { id: "Tugas", en: "Assignments" },
  "/orang-tua/ujian": { id: "Ujian", en: "Exams" },
  "/orang-tua/keuangan": { id: "Keuangan", en: "Finance" },
  "/orang-tua/pesan": { id: "Pesan", en: "Messages" },
  "/orang-tua/rapor": { id: "Rapor", en: "Report Card" },
  "/orang-tua/live": { id: "Live", en: "Live" },
  "/orang-tua/pengaturan": { id: "Pengaturan", en: "Settings" },
};

const idDict = {
  roles: {
    admin: "Admin Sekolah",
    guru: "Guru",
    siswa: "Siswa",
    "orang-tua": "Orang Tua",
  } satisfies Record<Role, string>,
  theme: {
    light: "Terang",
    dark: "Gelap",
    title: "Tema Tampilan",
    desc: "Pilih mode Terang atau Gelap. Perubahan langsung diterapkan ke seluruh halaman.",
  },
  language: {
    title: "Bahasa Tampilan",
    desc: "Pilih Bahasa Indonesia atau English. Perubahan langsung diterapkan ke antarmuka utama.",
    idLabel: "Indonesia",
    enLabel: "English",
    ariaLabel: "Pilih bahasa",
  },
  sidebar: {
    logout: "Keluar",
  },
  topbar: {
    openMenu: "Buka menu",
    quickSearch: "Cari cepat...",
    quickSearchAria: "Cari cepat",
    openAnnouncements: "Buka halaman pengumuman",
    newAnnouncementsSuffix: "pengumuman baru — klik untuk membuka halaman pengumuman",
    viewProfile: "Lihat profil akun",
    loading: "Memuat…",
    account: "Akun",
    searchPlaceholder: "Ketik nama menu, siswa, guru, kelas, mapel, atau pengumuman...",
    clear: "Hapus",
    loadingIndex: "Memuat indeks data...",
    noResultsPrefix: "Tidak ada hasil untuk",
    noResultsHint: "Coba kata kunci lain seperti Absensi, Keuangan, Siswa, atau Guru.",
    schoolAnnouncement: "Pengumuman Sekolah",
    forLabel: "Untuk:",
    audienceAll: "Semua",
    ofLabel: "dari",
    closePopupAria: "Tutup pop-up pengumuman",
    openAnnouncementsPage: "Buka Halaman Pengumuman",
    closeAndMarkRead: "Tutup & Tandai Dibaca",
    pagePrefix: "Halaman",
    studentData: "Data Siswa",
    teacherData: "Data Guru",
    gradePrefix: "Tingkat",
    classGroup: "Rombongan Belajar",
    codePrefix: "Kode",
    subjectFallback: "Mata Pelajaran",
    categories: {
      Menu: "Menu",
      Siswa: "Siswa",
      Guru: "Guru",
      Kelas: "Kelas",
      Mapel: "Mapel",
      Pengumuman: "Pengumuman",
    },
  },
  nav: {
    features: "Fitur",
    activities: "Kegiatan",
    achievements: "Prestasi",
    roles: "Peran",
    profile: "Profil",
    news: "Berita",
    admissions: "PPDB",
    services: "Layanan",
    signIn: "Masuk",
    tryDemo: "Coba Demo",
    signInDemo: "Masuk / Demo",
    menuAria: "Menu",
  },
  footer: {
    homeSubtitle: "LMS Sekolah · Frontend Next.js",
    siteSubtitle: "LMS Sekolah · didukung ION EDU",
    copyright: "© 2026 ION EDU. Siap dihubungkan ke API Gin.",
  },
  home: {
    heroEyebrow: "LMS Sekolah",
    heroDesc:
      "Satu platform untuk mengelola pembelajaran, kehadiran, ujian, dan keuangan sekolah — dari ruang admin hingga rumah orang tua.",
    heroCta: "Masuk ke Demo",
    heroSecondary: "Lihat fitur",
    heroImgAlt: "Tiga pelajar berpakaian santai di halaman sekolah",
    featuresEyebrow: "Fitur inti",
    featuresTitle: "Dirancang untuk operasional sekolah sehari-hari",
    features: [
      {
        title: "Empat peran terhubung",
        desc: "Admin, guru, siswa, dan orang tua punya ruang kerja masing-masing tanpa saling bercampur.",
      },
      {
        title: "Ujian & nilai",
        desc: "Buat ujian, impor soal, pantau rekap rata-rata, nilai tertinggi, dan kelulusan.",
      },
      {
        title: "Absensi & jadwal",
        desc: "Ringkasan kehadiran, jadwal harian, dan aktivitas belajar terlihat jelas setiap hari.",
      },
      {
        title: "Keuangan sekolah",
        desc: "SPP, tunggakan, riwayat bayar, dan unduhan bukti pembayaran untuk orang tua.",
      },
    ],
    activitiesEyebrow: "Kegiatan sekolah",
    activitiesTitle: "Ruang belajar yang hidup di luar layar",
    activitiesDesc:
      "Dokumentasi kegiatan harian siswa — dari kelas, olahraga, hingga pentas budaya.",
    activities: [
      {
        title: "Belajar Kolaboratif",
        desc: "Praktik sains dan proyek kelas yang aktif.",
      },
      {
        title: "Hari Olahraga",
        desc: "Semangat kompetisi sehat di lapangan.",
      },
      {
        title: "Pentas Budaya",
        desc: "Tari dan seni tradisional di panggung sekolah.",
      },
    ],
    achievementsEyebrow: "Prestasi siswa",
    achievementsTitle: "Apresiasi capaian yang membanggakan",
    achievementsDesc:
      "Jejak prestasi akademik dan non-akademik yang menumbuhkan rasa percaya diri siswa.",
    achievements: [
      {
        title: "Juara Olimpiade Sains",
        desc: "Medali emas tingkat kota.",
      },
      {
        title: "Tim Debat Bahasa",
        desc: "Finalis kompetisi antar sekolah.",
      },
      {
        title: "Klub Robotik",
        desc: "Proyek unggulan pameran STEM.",
      },
    ],
    rolesEyebrow: "Peran pengguna",
    rolesTitle: "Masuk sesuai peran, langsung ke dashboard yang relevan",
    rolesList: [
      {
        title: "Admin Sekolah",
        desc: "Kelola siswa, guru, kelas, ujian, cuti, pengumuman, dan pemasukan sekolah.",
      },
      {
        title: "Guru",
        desc: "Unggah materi, buat tugas, input nilai, absensi, dan pantau kelas diampu.",
      },
      {
        title: "Siswa",
        desc: "Lihat jadwal, materi, tugas, ujian, nilai, dan perkembangan belajar.",
      },
      {
        title: "Orang Tua",
        desc: "Pantau akademik anak, absensi, tagihan, pengumuman, dan pesan ke guru.",
      },
    ],
    flowEyebrow: "Siap dikembangkan",
    flowTitle: "Frontend Next.js sekarang. Backend Gin menyusul.",
    flowDesc:
      "UI ini memakai data mock agar seluruh alur peran bisa dieksplorasi. Nanti cukup ganti sumber data ke API Golang + Gin tanpa mengubah struktur halaman.",
    flowCta: "Mulai eksplorasi",
    flowPoints: [
      "Dashboard ringkas per peran",
      "Manajemen siswa, materi, tugas, dan ujian",
      "Keuangan, pengumuman, dan pesan orang tua",
      "Tailwind + Iconify siap produksi",
    ],
    solutionsEyebrow: "Solusi ION EDU",
    solutionsTitle: "Lebih lengkap dengan ekosistem ION EDU",
    solutionsDesc:
      "Fitur tambahan yang menyempurnakan ION EDU — dari bank soal hingga layanan terkelola.",
    solutionsCta: "Lihat layanan",
    solutions: [
      {
        title: "Bank Soal",
        desc: "Kumpulan soal terkurasi per mapel dan tingkat kesulitan.",
      },
      {
        title: "Auto Grade",
        desc: "Penilaian otomatis pilihan ganda dengan rekap instan.",
      },
      {
        title: "QR Absensi",
        desc: "Presensi siswa cukup dengan memindai kode QR.",
      },
      {
        title: "Payment Gateway",
        desc: "Bayar SPP lewat VA, e-wallet, dan QRIS dengan status real-time.",
      },
      {
        title: "Multi Sekolah",
        desc: "Kelola banyak sekolah atau cabang dalam satu akun yayasan.",
      },
      {
        title: "Managed Service",
        desc: "Pendampingan, training, dan support ber-SLA dari ION EDU.",
      },
    ],
  },
};

export type TranslationDict = typeof idDict;

const enDict: TranslationDict = {
  roles: {
    admin: "School Admin",
    guru: "Teacher",
    siswa: "Student",
    "orang-tua": "Parent",
  },
  theme: {
    light: "Light",
    dark: "Dark",
    title: "Display Theme",
    desc: "Choose Light or Dark mode. Changes apply immediately across all pages.",
  },
  language: {
    title: "Display Language",
    desc: "Choose Bahasa Indonesia or English. Changes apply immediately across the main interface.",
    idLabel: "Indonesia",
    enLabel: "English",
    ariaLabel: "Select language",
  },
  sidebar: {
    logout: "Sign Out",
  },
  topbar: {
    openMenu: "Open menu",
    quickSearch: "Quick search...",
    quickSearchAria: "Quick search",
    openAnnouncements: "Open announcements page",
    newAnnouncementsSuffix: "new announcements — click to open the announcements page",
    viewProfile: "View account profile",
    loading: "Loading…",
    account: "Account",
    searchPlaceholder: "Type a menu, student, teacher, class, subject, or announcement...",
    clear: "Clear",
    loadingIndex: "Loading search index...",
    noResultsPrefix: "No results for",
    noResultsHint: "Try another keyword such as Attendance, Finance, Students, or Teachers.",
    schoolAnnouncement: "School Announcement",
    forLabel: "For:",
    audienceAll: "Everyone",
    ofLabel: "of",
    closePopupAria: "Close announcement popup",
    openAnnouncementsPage: "Open Announcements Page",
    closeAndMarkRead: "Close & Mark as Read",
    pagePrefix: "Page",
    studentData: "Student Record",
    teacherData: "Teacher Record",
    gradePrefix: "Grade",
    classGroup: "Class Group",
    codePrefix: "Code",
    subjectFallback: "Subject",
    categories: {
      Menu: "Menu",
      Siswa: "Student",
      Guru: "Teacher",
      Kelas: "Class",
      Mapel: "Subject",
      Pengumuman: "Announcement",
    },
  },
  nav: {
    features: "Features",
    activities: "Activities",
    achievements: "Achievements",
    roles: "Roles",
    profile: "Profile",
    news: "News",
    admissions: "Admissions",
    services: "Services",
    signIn: "Sign In",
    tryDemo: "Try Demo",
    signInDemo: "Sign In / Demo",
    menuAria: "Menu",
  },
  footer: {
    homeSubtitle: "School LMS · Next.js Frontend",
    siteSubtitle: "School LMS · powered by ION EDU",
    copyright: "© 2026 ION EDU. Ready to connect to Gin API.",
  },
  home: {
    heroEyebrow: "School LMS",
    heroDesc:
      "One platform to manage learning, attendance, exams, and school finance — from the admin office to parents at home.",
    heroCta: "Enter Demo",
    heroSecondary: "Explore features",
    heroImgAlt: "Three students in casual clothes in the school courtyard",
    featuresEyebrow: "Core features",
    featuresTitle: "Built for day-to-day school operations",
    features: [
      {
        title: "Four connected roles",
        desc: "Admins, teachers, students, and parents each get a dedicated workspace without overlap.",
      },
      {
        title: "Exams & grades",
        desc: "Create exams, import questions, and track averages, top scores, and passing rates.",
      },
      {
        title: "Attendance & schedules",
        desc: "Attendance summaries, daily schedules, and learning activity stay clear every day.",
      },
      {
        title: "School finance",
        desc: "Tuition bills, arrears, payment history, and downloadable receipts for parents.",
      },
    ],
    activitiesEyebrow: "School activities",
    activitiesTitle: "A vibrant learning community beyond the screen",
    activitiesDesc:
      "Highlights of daily student life — from the classroom and sports to cultural performances.",
    activities: [
      {
        title: "Collaborative Learning",
        desc: "Hands-on science labs and active class projects.",
      },
      {
        title: "Sports Day",
        desc: "Healthy competition spirit out on the field.",
      },
      {
        title: "Cultural Showcase",
        desc: "Traditional dance and performing arts on stage.",
      },
    ],
    achievementsEyebrow: "Student achievements",
    achievementsTitle: "Celebrating milestones to be proud of",
    achievementsDesc:
      "Academic and extracurricular wins that build confidence in every student.",
    achievements: [
      {
        title: "Science Olympiad Champion",
        desc: "City-level gold medalist.",
      },
      {
        title: "Language Debate Team",
        desc: "Inter-school debate finalists.",
      },
      {
        title: "Robotics Club",
        desc: "Featured project at the STEM expo.",
      },
    ],
    rolesEyebrow: "User roles",
    rolesTitle: "Sign in by role and land straight on the right dashboard",
    rolesList: [
      {
        title: "School Admin",
        desc: "Manage students, teachers, classes, exams, leave, announcements, and school revenue.",
      },
      {
        title: "Teacher",
        desc: "Upload materials, create assignments, enter grades, take attendance, and track classes.",
      },
      {
        title: "Student",
        desc: "View schedules, materials, assignments, exams, grades, and learning progress.",
      },
      {
        title: "Parent",
        desc: "Monitor academic progress, attendance, tuition bills, announcements, and teacher messages.",
      },
    ],
    flowEyebrow: "Ready to scale",
    flowTitle: "Next.js frontend today. Gin backend ready to plug in.",
    flowDesc:
      "This UI supports mock data exploration across every role flow and connects directly to a Golang + Gin API without changing page structure.",
    flowCta: "Start exploring",
    flowPoints: [
      "Focused dashboard for every role",
      "Student, material, assignment, and exam management",
      "Finance, announcements, and parent messaging",
      "Production-ready Tailwind + Iconify",
    ],
    solutionsEyebrow: "ION EDU Solutions",
    solutionsTitle: "Even more powerful with the ION EDU ecosystem",
    solutionsDesc:
      "Add-on capabilities that complete ION EDU — from question banks to managed services.",
    solutionsCta: "View services",
    solutions: [
      {
        title: "Question Bank",
        desc: "Curated question sets organized by subject and difficulty level.",
      },
      {
        title: "Auto Grade",
        desc: "Automatic multiple-choice grading with instant score summaries.",
      },
      {
        title: "QR Attendance",
        desc: "Check students in quickly by scanning a QR code.",
      },
      {
        title: "Payment Gateway",
        desc: "Pay tuition via VA, e-wallet, and QRIS with real-time status.",
      },
      {
        title: "Multi-School",
        desc: "Manage multiple schools or campuses under one foundation account.",
      },
      {
        title: "Managed Service",
        desc: "Onboarding, training, and SLA-backed support from ION EDU.",
      },
    ],
  },
};

export const translations: Record<Language, TranslationDict> = {
  id: idDict,
  en: enDict,
};
