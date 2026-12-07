# Catatan API berdasarkan UI Aksara (lengkap + gap)

Dokumen ini **hanya membahas API** yang harus disediakan agar cocok dengan UI.
Bukan catatan UI.

Repo API: `https://github.com/risanussy/lms-school-go-api`  
Base path: `/api/v1`

### Legenda status

| Status | Arti |
|--------|------|
| `[ADA]` | Endpoint sudah ada dan cukup cocok |
| `[SESUAIKAN]` | Endpoint sudah ada, tapi **belum sesuai** kebutuhan UI (ada alasan di bawah) |
| `[BELUM]` | Belum ada sama sekali — harus dibuat |

---

## A. Ringkasan gap besar

1. UI **belum memanggil API sama sekali** (masih mock).  
2. API baru cover master data dasar: auth, schools, students, classes, announcements, invoices, attendances.  
3. Modul besar UI **belum punya API**: guru, orang tua, materi, tugas, ujian, bank soal, nilai, rapor, jadwal, pesan, cuti, laporan, QR absensi, integrasi, dashboard stats, public (PPDB/berita/profil).  
4. Endpoint yang `[SESUAIKAN]` sering karena response hanya ID mentah, kurang join/label yang ditampilkan UI, atau flow UI belum ter-cover.

---

## B. Yang sudah ada tapi belum sesuai — alasan detail

### 1) Auth — `[SESUAIKAN]`

**Ada:** `POST /auth/login`, `/auth/register`, `/auth/register-demo`

**Kenapa belum sesuai UI**
- UI login pakai **pilih role** (admin/guru/siswa/orang-tua), bukan form email+password. Perlu kontrak login yang mengembalikan `role` + redirect home role (sudah ada di token/user, tapi UI belum siap / belum ada mapping role string: UI pakai `orang-tua`, API pakai `orang_tua`).
- Belum ada `POST /auth/logout`.
- Belum ada `GET/PUT /users/me` dan ganti password untuk halaman `/pengaturan` semua role.
- Middleware JWT (`AuthRequired`) **belum dipasang** ke route — semua endpoint masih terbuka.

---

### 2) Students — `[SESUAIKAN]`

**Ada:** CRUD `/students`

**UI butuh (contoh `/admin/siswa`):**  
`name`, `nis`, `className`, `parent` (nama ortu), `status` + filter search/kelas/status.

**Kenapa belum sesuai**
- Response hanya `class_id` (UUID), **tidak ada `class_name`**. UI menampilkan nama kelas.
- Response hanya `parent_user_id` (UUID), **tidak ada `parent_name` / phone**. UI menampilkan nama orang tua.
- Filter UI by **status** (`Aktif`/`Nonaktif`) belum ada di `ListStudentsRequest`.
- Filter kelas di UI berbasis nama kelas; API filter `class_id` saja — perlu dukungan keduanya atau lookup.
- Field JSON API: `full_name` vs UI: `name` — perlu DTO response yang match UI atau adapter.

---

### 3) Classes — `[SESUAIKAN]`

**Ada:** CRUD `/classes`

**UI butuh (`/admin/kelas`):**  
`name`, `homeroom` (nama wali kelas), `students` (jumlah), `schedule`.

**Kenapa belum sesuai**
- API punya `homeroom_teacher_id`, **tidak ada `homeroom_teacher_name`**.
- **Tidak ada `students_count`** di response list.
- **Tidak ada field `schedule`** (string jadwal) di schema/tabel classes.
- Tidak ada `GET /classes/:id/students` untuk detail anggota kelas.

---

### 4) Attendances — `[SESUAIKAN]`

**Ada:** `POST /attendances`, `GET /attendances` (method Manual/QR di field saja)

**UI butuh**
- Admin: ringkasan Hadir/Izin/Sakit/Alpa + tabel per kelas.
- Guru: absensi massal per siswa (toggle status).
- Siswa/Ortu: info kehadiran + summary %.
- Absensi QR: generate sesi QR + scan + log.

**Kenapa belum sesuai**
- Hanya create 1 record per request — UI guru butuh **`POST /attendances/bulk`**.
- Tidak ada **`GET /attendances/summary`** (agregasi Hadir/Izin/Sakit/Alpa).
- Method `QR` hanya enum di field; **belum ada flow QR session** (generate token/QR, scan, log).
- List response tidak include nama siswa/kelas (hanya UUID) — UI tabel butuh label.
- Tidak ada update/delete attendance untuk koreksi.

---

### 5) Invoices — `[SESUAIKAN]`

**Ada:** create/list/get + `POST /invoices/:id/pay`

**UI butuh (`/orang-tua/keuangan`, `/admin/keuangan`):**  
judul, amount format Rupiah, due, status, tombol Bayar (VA/QRIS/e-wallet), Download, auto-record, ringkasan tunggakan.

**Kenapa belum sesuai**
- `payment_method` bebas string; UI pakai enum tetap: `va` | `qris` | `ewallet` (Virtual Account / QRIS / E-Wallet). Perlu validasi & mapping.
- Pay hanya update status DB — **belum ada integrasi payment gateway** / instruksi bayar (VA number, QRIS payload).
- **Belum ada download receipt** (`GET /invoices/:id/receipt`).
- **Belum ada finance summary** (total belum bayar, lunas, jumlah tunggakan) yang dipakai StatCard UI.
- List tidak join nama siswa (admin keuangan biasanya butuh).
- Amount numeric OK, tapi UI menampilkan string `Rp ...` — formatting bisa di FE, tapi summary endpoint tetap perlu.

---

### 6) Announcements — `[SESUAIKAN]`

**Ada:** CRUD `/announcements` + filter audience

**UI butuh:** `title`, `date`, `audience` (Semua/Guru/Orang Tua). Body ada di API tapi UI list sering tanpa body panjang.

**Kenapa belum sesuai**
- Audience tidak di-enum ketat di API (`Semua|Guru|Orang Tua|Siswa`) — bisa isi bebas.
- UI orang tua hanya menampilkan audience Semua/Orang Tua — perlu filter default per role (belum ada logic role-aware).
- Field tanggal UI pakai `date` pendek; API `published_at` datetime — perlu DTO yang jelas.

---

### 7) Schools — `[SESUAIKAN]`

**Ada:** CRUD `/schools`

**UI butuh (`/admin/multi-sekolah`):** list sekolah, switch aktif, stats per sekolah.

**Kenapa belum sesuai**
- Ada `is_active` per school, tapi **belum ada endpoint switch konteks sekolah aktif user** (`POST /schools/:id/activate` / set current school di session/JWT).
- Belum ada stats per sekolah (jumlah siswa/guru/kelas) di list response.

---

## C. Daftar API yang harus disediakan (lengkap)

Format: endpoint + dipakai halaman UI mana + status.

### 1. Auth & Akun

| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| POST | `/auth/login` | `/login` | `[SESUAIKAN]` |
| POST | `/auth/register` | daftar | `[ADA]` |
| POST | `/auth/register-demo` | seed demo | `[ADA]` |
| POST | `/auth/logout` | Keluar | `[BELUM]` |
| GET | `/users/me` | semua `/pengaturan` | `[BELUM]` |
| PUT | `/users/me` | update profil | `[BELUM]` |
| PUT | `/users/me/password` | ganti password | `[BELUM]` |

---

### 2. Dashboard

| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| GET | `/dashboard/admin` | `/admin` | `[BELUM]` |
| GET | `/dashboard/guru` | `/guru` | `[BELUM]` |
| GET | `/dashboard/siswa` | `/siswa` | `[BELUM]` |
| GET | `/dashboard/orang-tua` | `/orang-tua` | `[BELUM]` |
| GET | `/activities/recent` | aktivitas + live ortu | `[BELUM]` |

**Payload yang diharapkan (contoh admin):**  
counts siswa/guru/ortu/kelas, attendance summary, income summary, recent activities, calendar items.

---

### 3. Master data

#### Schools
| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| GET/POST | `/schools` | multi-sekolah | `[SESUAIKAN]` |
| GET/PUT/DELETE | `/schools/:id` | detail/edit | `[SESUAIKAN]` |
| POST | `/schools/:id/activate` | switch sekolah aktif | `[BELUM]` |
| GET | `/schools/:id/stats` | kartu stats multi-sekolah | `[BELUM]` |

#### Students
| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| GET/POST | `/students` | admin/guru siswa | `[SESUAIKAN]` |
| GET/PUT/DELETE | `/students/:id` | detail/edit/hapus | `[SESUAIKAN]` |

**Perlu response join:** `class_name`, `parent_name`, filter `status`.

#### Teachers `[BELUM]` total
| Method | Endpoint | UI |
|--------|----------|----|
| GET/POST | `/teachers` | `/admin/guru` |
| GET/PUT/DELETE | `/teachers/:id` | detail/edit/hapus |

**Field UI:** `nip`, `full_name`, `subject`, `classes_count`, `status` (Aktif/Cuti).

#### Parents `[BELUM]` total
| Method | Endpoint | UI |
|--------|----------|----|
| GET/POST | `/parents` | `/admin/orang-tua` |
| GET/PUT/DELETE | `/parents/:id` | detail |
| GET | `/parents/:id/children` | anak terhubung |
| GET | `/parents/me/children` | dashboard ortu |

**Field UI:** `full_name`, `phone`, `child_name`, `class_name`.

#### Classes
| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| CRUD | `/classes` | `/admin/kelas` | `[SESUAIKAN]` |
| GET | `/classes/:id/students` | anggota kelas | `[BELUM]` |

**Perlu:** `homeroom_name`, `students_count`, `schedule`.

---

### 4. Absensi

| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| GET/POST | `/attendances` | absensi semua role | `[SESUAIKAN]` |
| PUT/DELETE | `/attendances/:id` | koreksi | `[BELUM]` |
| POST | `/attendances/bulk` | absensi guru massal | `[BELUM]` |
| GET | `/attendances/summary` | ringkasan % | `[BELUM]` |
| POST | `/attendances/qr/sessions` | admin absensi QR | `[BELUM]` |
| GET | `/attendances/qr/sessions/active` | QR aktif hari ini | `[BELUM]` |
| POST | `/attendances/qr/scan` | siswa scan QR | `[BELUM]` |
| GET | `/attendances/qr/logs` | log scan | `[BELUM]` |

---

### 5. Keuangan

| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| GET/POST | `/invoices` | admin/ortu keuangan | `[SESUAIKAN]` |
| GET | `/invoices/:id` | detail | `[ADA]` |
| POST | `/invoices/:id/pay` | Bayar | `[SESUAIKAN]` |
| GET | `/invoices/:id/receipt` | Download | `[BELUM]` |
| GET | `/finance/summary` | StatCard keuangan | `[BELUM]` |

---

### 6. Pengumuman

| Method | Endpoint | UI | Status |
|--------|----------|----|--------|
| CRUD | `/announcements` | admin/ortu | `[SESUAIKAN]` |

---

### 7. Cuti `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET/POST | `/leave-requests` | `/admin/cuti` |
| PUT | `/leave-requests/:id/approve` | setujui |
| PUT | `/leave-requests/:id/reject` | tolak |

**Field UI:** nama guru, jenis cuti, rentang tanggal, status Menunggu/Disetujui.

---

### 8. Materi `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| CRUD | `/materials` | `/guru/materi`, `/siswa/materi` |
| POST | `/materials/:id/upload` | unggah file (opsional multipart) |

**Field UI:** title, subject, teacher_name, updated_at.

---

### 9. Tugas `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| CRUD | `/assignments` | guru/siswa/ortu tugas |
| POST | `/assignments/:id/submit` | siswa kerjakan |
| GET | `/assignments/:id/submissions` | pantau terkumpul |

**Field UI:** title, subject, due, submitted/total, status Belum/Dikerjakan/Terlambat/Selesai.

---

### 10. Ujian `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| CRUD | `/exams` | admin/guru/siswa/ortu |
| POST | `/exams/:id/publish` | mulai ujian |
| GET | `/exams/:id/stats` | rata-rata/tinggi/rendah/lulus |
| POST | `/exams/:id/import-questions` | impor soal |
| POST | `/exams/:id/attempts` | siswa mulai |
| POST | `/exams/:id/attempts/:attemptId/submit` | kumpul |
| GET | `/exams/:id/results` | hasil |
| POST | `/exams/:id/auto-grade` | `/guru/auto-grade` |

**Field UI status:** Draft | Berlangsung | Selesai.

---

### 11. Bank Soal `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| CRUD | `/question-banks` | admin/guru bank soal |
| POST | `/question-banks/:id/questions` | tambah soal |
| POST | `/question-banks/import` | impor |

**Field UI:** mapel, jumlah soal, tingkat.

---

### 12. Nilai & Rapor `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET/POST | `/grades` | guru/siswa/ortu akademik |
| POST | `/grades/bulk` | input nilai massal |
| PUT | `/grades/:id` | edit |
| GET | `/report-cards` | siswa/ortu rapor |
| GET | `/report-cards/:id` | detail semester |
| GET | `/report-cards/:id/pdf` | download |

**Field UI:** subject, score, letter grade, ranking, catatan wali kelas.

---

### 13. Jadwal `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| CRUD | `/schedules` | siswa jadwal, dashboard |
| GET | `/schedules/today` | jadwal hari ini |

**Field UI:** day, time, subject, room, teacher.

---

### 14. Pesan `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET/POST | `/message-threads` | guru/ortu pesan |
| GET | `/message-threads/:id` | detail |
| GET/POST | `/message-threads/:id/messages` | chat |

**Field UI:** teacher, subject, preview, time, body.

---

### 15. Live monitoring ortu `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET | `/parents/me/live-feed` | `/orang-tua/live` |

Event contoh: absensi, tugas masuk, nilai baru, tagihan.

---

### 16. Laporan `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET | `/reports/attendance` | `/admin/laporan` |
| GET | `/reports/grades` | laporan nilai |
| GET | `/reports/finance` | laporan keuangan |
| GET | `/reports/export` | ekspor |

---

### 17. Integrasi `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET | `/integrations` | `/admin/integrasi` |
| POST | `/integrations/:provider/connect` | connect |
| DELETE | `/integrations/:provider` | putuskan |

Provider UI: Midtrans/Xendit, WhatsApp, Google Classroom.

---

### 18. Public website `[BELUM]` total

| Method | Endpoint | UI |
|--------|----------|----|
| GET | `/public/school-profile` | `/profil` |
| GET | `/public/news` | `/berita` |
| GET | `/public/news/:slug` | detail berita |
| POST | `/public/ppdb/applications` | `/ppdb` |
| GET | `/public/activities` | gallery kegiatan (opsional) |
| GET | `/public/achievements` | gallery prestasi (opsional) |

---

## D. Checklist prioritas pengerjaan API

### P0 — biar UI bisa login & master data
1. Samakan role string (`orang-tua` vs `orang_tua`) + pasang JWT guard  
2. `GET/PUT /users/me` (+ password)  
3. Sesuaikan response Students/Classes (join nama)  
4. CRUD Teachers  
5. CRUD Parents + children  

### P1 — operasional harian
6. Dashboard per role  
7. Absensi summary + bulk + QR flow  
8. Finance summary + receipt + metode bayar enum  
9. Announcements audience enum + filter role  

### P2 — akademik inti
10. Materials  
11. Assignments + submit  
12. Schedules  
13. Exams + attempts + stats  
14. Question banks  
15. Grades + report cards  

### P3 — kolaborasi & advanced
16. Messages  
17. Leave requests  
18. Reports export  
19. Integrations  
20. Public profil/berita/PPDB  

---

## E. Catatan kontrak response (penting)

Agar UI tidak ribet, API list/detail sebaiknya kembalikan **DTO siap tampil**, bukan hanya FK:

```json
{
  "id": "...",
  "nis": "20241001",
  "full_name": "Alya Putri",
  "class_id": "...",
  "class_name": "XI IPA 1",
  "parent_user_id": "...",
  "parent_name": "Budi Santoso",
  "status": "Aktif"
}
```

Pattern yang sama untuk: kelas (`homeroom_name`, `students_count`), absensi (`student_name`), invoice (`student_name`), materi (`teacher_name`), tugas, ujian, pesan.

---

*File ini adalah sumber kebenaran gap API vs UI. Update status `[BELUM]` → `[SESUAIKAN]`/`[ADA]` setiap endpoint selesai.*
