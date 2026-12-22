# PRD — Taskflow

| | |
|---|---|
| Versi | 1.0 (baseline MVP) |
| Tanggal | 22 Desember 2026 |
| Status | Disetujui untuk Tahap 0 |
| Dokumen terkait | [permissions.md](./permissions.md) · [data-model.md](./data-model.md) · [architecture.md](./architecture.md) · [roadmap.md](./roadmap.md) |

## 1. Ringkasan

Taskflow adalah aplikasi manajemen task untuk tim kecil (target awal 2–10 orang per workspace). Fokus MVP adalah alur kerja yang jelas: **buat task → assign → kerjakan → selesai**, dengan aturan izin sederhana antara Owner, Member, dan assignee task.

Prinsip produk:

- Siapa pun di tim bisa melihat task, tetapi hanya orang tertentu yang bisa mengubah atau menghapusnya.
- Owner memiliki akses penuh; Member hanya bisa menghapus task yang dia buat.
- Assignee sebuah task bisa mengedit task tersebut, tetapi tidak bisa menghapusnya.
- Aplikasi responsif untuk **desktop, tablet, dan mobile**, serta dapat dipasang sebagai PWA.
- Antarmuka tersedia dalam **English (default)** dan **Indonesia**.

## 2. Masalah

Tim kecil sering memakai chat atau spreadsheet untuk membagi pekerjaan. Akibatnya:

- Status task tidak jelas dan mudah tertinggal.
- Tidak ada batas tegas antara siapa yang boleh mengubah atau menghapus task.
- Task yang dihapus tidak sengaja sulit dikembalikan.
- Tools manajemen proyek besar terasa berat dan terlalu banyak konfigurasi.

Taskflow menjawabnya dengan satu workspace ringan, izin yang mudah dipahami, board dan list yang cepat dipakai, serta riwayat perubahan yang transparan.

## 3. Tujuan dan Non-Goals

### Tujuan MVP

- **G1 — Kolaborasi dasar**: owner bisa mengundang member dan tim bisa membuat, meng-assign, mengerjakan, dan menyelesaikan task.
- **G2 — Izin yang dapat dipercaya**: aturan owner/creator/assignee ditegakkan di server dan database, bukan hanya di UI.
- **G3 — Kejelasan pekerjaan**: board, list, pencarian, filter, My Tasks, dan indikator due date membantu tim tahu apa yang harus dikerjakan.
- **G4 — Keamanan data**: task yang dihapus masuk Trash dan hanya owner yang bisa restore atau menghapus permanen.
- **G5 — Nyaman di semua perangkat**: pengalaman setara di desktop, tablet, dan mobile; PWA dapat di-install.
- **G6 — Bilingual**: seluruh UI tersedia dalam English dan Indonesia, default English.

### Non-Goals MVP

- Komentar, mention, dan notifikasi (in-app/email/push).
- Project/list terpisah, subtask/checklist, attachment, recurring task, template.
- Multi-assignee, multi-workspace per akun, transfer ownership.
- Reminder due date, calendar view, time tracking, custom fields, automation, Gantt.
- Sinkronisasi offline penuh atau edit saat offline.
- Billing, integrasi pihak ketiga, dan API publik.

Semua item di atas masuk backlog [Fase 2](#15-fase-2-backlog) dan hanya dikerjakan setelah MVP tervalidasi.

## 4. Pengguna dan Persona

| Persona | Deskripsi | Kebutuhan utama |
|---|---|---|
| Owner | Pemilik tim/workspace, biasanya founder atau team lead | Mengelola anggota, melihat semua task, mengatur apa pun, memulihkan task yang terhapus |
| Member | Anggota tim yang membuat dan mengerjakan task | Membuat task, mengedit task yang dia buat atau yang di-assign kepadanya, melihat pekerjaan tim |

**Creator** dan **Assignee** bukan role global. Keduanya adalah relasi orang terhadap sebuah task:

- **Creator**: user yang membuat task (`created_by`).
- **Assignee**: satu-satunya member yang ditugaskan pada task (`assignee_id`), opsional.

## 5. Istilah

| Istilah | Arti |
|---|---|
| Workspace | Ruang kerja satu tim; menampung member dan task |
| Owner | Role global dengan akses penuh terhadap workspace |
| Member | Role global untuk anggota tim |
| Task aktif | Task dengan `deleted_at = NULL` |
| Trash | Daftar task terhapus yang hanya bisa diakses owner |
| Activity log | Riwayat perubahan sebuah task |
| Quick filter | Filter pintas: Assigned to me, Created by me, Overdue, Due today |
| Overdue | Task aktif yang belum `done` dan `due_date`-nya sudah lewat dari tanggal hari ini (zona waktu pengguna) |

## 6. Peran dan Izin (ringkasan)

| Aksi | Owner | Member pembuat task | Member assignee | Member lain |
|---|---|---|---|---|
| Lihat task aktif | ✅ | ✅ | ✅ | ✅ |
| Buat task | ✅ | ✅ | ✅ | ✅ |
| Edit isi task dan status | ✅ | ✅ | ✅ | ❌ |
| Assign / ganti assignee | ✅ | ✅ | ❌ | ❌ |
| Hapus task ke Trash | ✅ | ✅ | ❌ | ❌ |
| Lihat Trash, restore, hapus permanen | ✅ | ❌ | ❌ | ❌ |
| Lihat activity log task aktif | ✅ | ✅ | ✅ | ✅ |
| Kelola undangan, member, nama workspace | ✅ | ❌ | ❌ | ❌ |

Aturan lengkap, predikat izin, dan test case ada di [permissions.md](./permissions.md). Dokumen tersebut adalah **source of truth** bila ada perbedaan penafsiran.

## 7. Kebutuhan Fungsional

Prioritas seluruh requirement di bawah adalah **Must** untuk MVP.

### 7.1 Akun dan autentikasi (AUTH)

- **AUTH-01** Pengguna dapat mendaftar dengan email dan password, memverifikasi email, login, logout, serta meminta reset password.
- **AUTH-02** Setelah email terverifikasi, pengguna yang belum punya workspace diarahkan ke onboarding untuk membuat workspace dan otomatis menjadi owner.
- **AUTH-03** Pengguna yang diundang dapat membuka tautan undangan, login atau mendaftar dengan email yang diundang, lalu bergabung sebagai member.
- **AUTH-04** Pada MVP, **satu akun hanya dapat tergabung dalam satu workspace**. Akun yang sudah memiliki workspace tidak dapat membuat workspace lain atau menerima undangan dari workspace lain.
- **AUTH-05** Semua halaman aplikasi dan RPC memerlukan sesi login yang valid, kecuali halaman auth dan halaman penerimaan undangan.
- **AUTH-06** Profil berisi nama tampilan (1–80 karakter) dan preferensi bahasa. Email tidak dapat diubah dari aplikasi pada MVP.

### 7.2 Workspace (WS)

- **WS-01** Workspace memiliki nama (1–80 karakter). Owner dapat mengubah nama workspace; menghapus workspace tidak tersedia di MVP.
- **WS-02** Setiap workspace memiliki tepat satu owner. Owner tidak dapat menurunkan dirinya, menghapus dirinya, atau keluar dari workspace. Transfer ownership masuk Fase 2.
- **WS-03** Semua member dapat melihat nama workspace, nama tampilan, dan role sesama member. Email member lain hanya dapat dilihat oleh owner (dan oleh pemilik email itu sendiri).

### 7.3 Undangan dan member (MEM)

- **MEM-01** Owner dapat mengundang seseorang melalui email sebagai member.
- **MEM-02** Undangan berupa tautan unik yang berlaku 7 hari, sekali pakai, dan terikat pada email yang diundang. Status undangan: `pending`, `accepted`, `revoked`, atau `expired` (undangan pending yang lewat masa berlaku dan ditandai saat diproses). Undangan `pending` dapat dibatalkan dan dikirim ulang (token dan masa berlaku baru). Maksimal satu undangan pending per email per workspace.
- **MEM-03** Email undangan dikirim lewat penyedia email. Di lingkungan development, tautan undangan boleh dicatat di log server; di production tidak boleh.
- **MEM-04** Undangan hanya dapat diterima bila email akun sama dengan email undangan (tidak peka huruf besar/kecil), token valid dan belum kedaluwarsa, undangan masih `pending`, dan akun belum tergabung di workspace lain. Jika berhasil, akun menjadi member dan undangan menjadi `accepted`.
- **MEM-05** Owner dapat menghapus member. Dampaknya:
  - keanggotaan hilang segera dan seluruh akses ke workspace dicabut;
  - semua task yang di-assign kepada member tersebut (aktif maupun yang sudah di Trash) menjadi **Unassigned** dan tercatat di activity log;
  - task yang pernah dia buat tetap ada;
  - jika akun yang sama diundang kembali dan menerima, hak creator atas task lamanya berlaku lagi.
- **MEM-06** Owner tidak dapat menghapus dirinya sendiri dari workspace.
- **MEM-07** Selain owner, tidak ada yang dapat mengundang, membatalkan undangan, mengirim ulang undangan, menghapus member, atau mengganti nama workspace.

### 7.4 Task (TASK)

- **TASK-01** Semua member (termasuk owner) dapat membuat task dengan field:
  - `title` wajib, 1–120 karakter setelah trim;
  - `description` opsional, maksimal 5.000 karakter, default kosong;
  - `status`: `todo`, `in_progress`, `done`; default `todo`;
  - `priority`: `low`, `medium`, `high`; default `medium`;
  - `assignee`: opsional, maksimal satu member aktif dari workspace yang sama;
  - `due_date`: opsional, berupa tanggal (tanpa jam).
- **TASK-02** Owner, creator, dan assignee dapat mengubah `title`, `description`, `status`, `priority`, dan `due_date` dari task aktif. Hanya owner dan creator yang dapat mengatur atau mengganti assignee. Assignee tidak dapat menghapus task.
- **TASK-03** Semua transisi status diizinkan (termasuk kembali dari `done` ke `in_progress`). Drag & drop di board hanya memindahkan status; tidak ada urutan manual task.
- **TASK-04** Assignee harus member aktif workspace yang sama; owner juga dapat menjadi assignee. Owner atau creator dapat mengosongkan assignee.
- **TASK-05** Menghapus task berarti **soft delete** ke Trash. Hanya owner dan creator yang dapat menghapus task aktif. Task di Trash tidak muncul di board, list, pencarian, maupun quick filter; task tersebut tidak dapat diedit dan hanya dapat dilihat, di-restore, atau dihapus permanen oleh owner. Tidak ada penghapusan otomatis di MVP.
- **TASK-06** Setiap perubahan menghasilkan activity log otomatis (lihat LOG-01).
- **TASK-07** Setiap perubahan task memperbarui `updated_by` dan `updated_at`.
- **TASK-08** Member yang bukan creator maupun assignee melihat detail task dalam mode **read-only** tanpa kontrol edit, assign, atau hapus.

### 7.5 Tampilan, pencarian, dan filter (VIEW)

- **VIEW-01 — Board**: kolom `Todo`, `In progress`, `Done`. Kartu task menampilkan judul, prioritas, assignee (nama/inisial), dan due date beserta indikator overdue/due today. Setiap kolom dimuat maksimal 50 task dengan tombol **Load more**.
- **VIEW-02 — List**: daftar task aktif dengan urutan default `due_date` terdekat (tanpa due date di akhir), lalu prioritas tinggi, lalu terbaru. Dapat diurutkan berdasarkan due date, prioritas, waktu update, atau waktu dibuat. Dimuat 50 task per halaman.
- **VIEW-03 — Pencarian dan filter**: pencarian teks pada judul dan deskripsi (tidak peka huruf besar/kecil), filter status, assignee (termasuk **Unassigned**), dan prioritas. Filter dan pencarian dapat dikombinasikan serta di-reset.
- **VIEW-04 — My Tasks dan quick filter**:
  - Scope: **All tasks** (default) atau **My tasks** (task aktif yang dibuat oleh saya atau di-assign kepada saya).
  - Quick filter: **Assigned to me**, **Created by me**, **Overdue**, **Due today**.
  - Overdue = `due_date < tanggal hari ini` dan status bukan `done`. Due today = `due_date = tanggal hari ini` dan status bukan `done`. Tanggal mengikuti zona waktu pengguna.
- **VIEW-05** Semua tampilan memiliki state loading, kosong, dan error yang jelas. Aksi yang tidak diizinkan tidak ditampilkan dan tetap ditolak server bila dipanggil langsung.
- **VIEW-06** Perubahan task dari pengguna lain muncul di board, list, dan detail tanpa refresh manual selama koneksi realtime aktif; saat koneksi kembali atau tab kembali fokus, data disinkronkan ulang.

### 7.6 Activity log (LOG)

- **LOG-01** Activity log mencatat: pembuatan task, perubahan isi task (judul, deskripsi, prioritas, due date), perubahan status, perubahan assignee, penghapusan ke Trash, dan restore. Setiap entri berisi aktor, waktu, aksi, serta nilai sebelum/sesudah bila relevan.
- **LOG-02** Activity log task aktif dapat dilihat semua member workspace, terbaru lebih dulu, 30 entri per halaman. Perubahan status/prioritas ditampilkan memakai label bahasa aktif; assignee ditampilkan dengan nama tampilan. Perubahan deskripsi ditampilkan sebagai "mengubah deskripsi" tanpa menampilkan isi lengkap.
- **LOG-03** Activity log bersifat immutable: tidak ada UI atau API untuk mengubah atau menghapus entri. Entri ikut terhapus permanen bersama task-nya.

### 7.7 Trash (TRASH)

- **TRASH-01** Halaman Trash hanya dapat diakses owner. Daftar berisi task terhapus, diurutkan dari yang terbaru dihapus, 50 per halaman, dengan judul, nama penghapus, dan waktu penghapusan.
- **TRASH-02** Owner dapat me-restore task; task kembali aktif dan dapat diakses semua member. Restore tercatat di activity log.
- **TRASH-03** Owner dapat menghapus permanen task di Trash setelah dialog konfirmasi. Tindakan ini tidak dapat dibatalkan dan menghapus activity log task tersebut.
- **TRASH-04** Tidak ada auto-purge; task tetap di Trash sampai di-restore atau dihapus permanen.

### 7.8 Real-time (RT)

- **RT-01** Perubahan task (create, update, delete, restore, hapus permanen) dari satu sesi muncul di sesi lain pada board, list, dan detail tanpa refresh manual.
- **RT-02** Setiap mutasi memeriksa ulang izin dan keadaan task saat itu di server. Jika task sudah dihapus, pengguna sudah kehilangan izin, atau assignee sudah berubah, mutasi ditolak dan UI menampilkan pesan serta memuat data terbaru.
- **RT-03** Realtime mematuhi RLS. Member yang sudah dihapus tidak lagi menerima data workspace setelah aksesnya dicabut.

### 7.9 Bahasa (I18N)

- **I18N-01** Bahasa yang didukung: English (`en`, default) dan Indonesia (`id`). Semua halaman memiliki prefiks locale (`/en/...`, `/id/...`); `/` mengarah ke bahasa tersimpan atau English.
- **I18N-02** Language switcher tersedia di halaman auth, undangan, dan aplikasi. Pilihan disimpan di cookie dan, bila login, di profil pengguna. Saat login, preferensi profil disinkronkan dengan cookie.
- **I18N-03** Semua teks UI, validasi, pesan error, empty state, dan label status diterjemahkan. Tanggal dan angka diformat dengan `Intl` sesuai locale. Tidak boleh ada teks hardcoded di komponen.
- **I18N-04** Email transaksional (verifikasi, reset password, undangan) berbahasa Inggris pada MVP; lokalisasi email masuk Fase 2. Isi task yang diketik pengguna tidak diterjemahkan otomatis.

Label status dan prioritas:

| Nilai database | English | Indonesia |
|---|---|---|
| `todo` | To do | Belum dikerjakan |
| `in_progress` | In progress | Sedang dikerjakan |
| `done` | Done | Selesai |
| `low` | Low | Rendah |
| `medium` | Medium | Sedang |
| `high` | High | Tinggi |

### 7.10 Responsif, PWA, dan pengalaman pengguna (UX)

- **UX-01** Aplikasi responsif untuk tiga kelas perangkat:

| Kelas | Lebar | Perilaku utama |
|---|---|---|
| Mobile | < 768 px | Single column, bottom navigation, FAB quick add, task detail full-screen/sheet, filter di bottom sheet |
| Tablet | 768–1023 px | Sidebar compact/rail yang dapat diperluas, board dengan beberapa kolom + scroll horizontal, task detail side drawer/modal lebar, filter di popover/drawer |
| Desktop | ≥ 1024 px | Sidebar penuh, board multi-kolom, task detail side drawer, filter inline di toolbar, dukungan hover dan keyboard |

- **UX-02 — Quick add**: membuat task hanya dengan judul wajib; field lain memakai default dan dapat diisi opsional. Tersedia di semua view.
- **UX-03 — Drag & drop**: di desktop hanya untuk pengguna yang boleh mengedit task; di tablet/mobile pemindahan status memakai status picker. Sediakan alternatif keyboard/selector untuk memindahkan status.
- **UX-04 — PWA**: aplikasi dapat di-install (manifest, ikon, theme color, mode standalone). Tidak ada sinkronisasi data offline dan tidak ada push notification di MVP.
- **UX-05 — Aksesibilitas**: kontras teks memenuhi WCAG 2.1 AA, fokus keyboard terlihat, kontrol memiliki label, target sentuh minimal 44px, dan animasi menghormati `prefers-reduced-motion`.
- **UX-06 — Bahasa visual**: mengikuti design system yang disetujui di Figma (Tahap 1). Tidak ada komponen atau warna di luar token tanpa persetujuan.

## 8. Alur Pengguna Utama

1. **Onboarding owner**: daftar → verifikasi email → membuat workspace → masuk ke board kosong → membuat task pertama.
2. **Mengundang member**: owner membuka Members → memasukkan email → sistem mengirim tautan → invitee daftar/login dengan email tersebut → menerima → masuk sebagai member.
3. **Membuat dan meng-assign task**: member membuat task dan memilih assignee (opsional) → task muncul di board/list → assignee mendapat izin edit.
4. **Assignee mengerjakan task orang lain**: assignee membuka detail task → mengubah judul, deskripsi, status, prioritas, atau due date → tidak ada tombol hapus dan server menolak penghapusan.
5. **Member read-only**: member yang bukan creator/assignee membuka detail task → hanya bisa membaca dan melihat activity log.
6. **Owner mengelola Trash**: creator/owner menghapus task → task hilang dari view biasa → owner membuka Trash → restore atau hapus permanen.
7. **Mengganti bahasa**: pengguna memilih English/Indonesia → URL, teks, format tanggal, dan preferensi tersimpan berubah.

## 9. Aturan Responsif per Layar

| Layar | Mobile (<768) | Tablet (768–1023) | Desktop (≥1024) |
|---|---|---|---|
| Navigasi utama | Bottom nav (item sesuai role) + FAB | Sidebar rail ikon, dapat diperluas | Sidebar penuh |
| Board | Kolom scroll-snap horizontal atau tab status; status picker untuk memindahkan | Beberapa kolom terlihat, scroll horizontal | Semua kolom terlihat |
| List | Kartu ringkas single column | Baris tabel ringkas | Baris tabel lengkap |
| Task detail | Full-screen sheet | Side drawer / modal lebar | Side drawer |
| Filter | Bottom sheet | Popover / drawer | Inline toolbar |
| Quick add | FAB → sheet | Tombol toolbar → modal | Tombol toolbar → modal |
| Members, Settings, Trash | Halaman penuh | Halaman / panel | Halaman / panel |

Keputusan visual detail (warna, tipografi, komponen) ditetapkan di Figma dan didokumentasikan di `docs/design/` pada Tahap 1.

## 10. Kebutuhan Non-Fungsional

| Kategori | Target MVP |
|---|---|
| Keamanan | Otorisasi ditegakkan di server/database; RLS aktif di semua tabel; tidak ada secret di client; 0 critical/high finding sebelum pilot |
| Skala | 2–10 member per workspace, hingga 2.000 task aktif per workspace, 100 task baru/hari |
| Performa | Query list/board yang sudah dipaginasi: target p95 < 500 ms di Supabase region terdekat; halaman utama terasa interaktif < 2,5 detik pada koneksi 4G wajar |
| Ketersediaan | Mengandalkan hosting terkelola (Vercel + Supabase Cloud); error ditampilkan dengan pesan yang dapat dipahami dan opsi coba lagi |
| Privasi | Data minimum: email (auth), nama tampilan, preferensi bahasa, data task. Tidak ada tracking pihak ketiga di MVP |
| Aksesibilitas | WCAG 2.1 AA untuk kontras, fokus, label, dan operabilitas keyboard |
| Kompatibilitas | 2 versi terakhir Chrome, Safari, Edge, Firefox; Safari iOS 16+; Android Chrome modern |

## 11. Metrik Keberhasilan (Pilot)

| Metrik | Target awal | Cara ukur |
|---|---|---|
| Aktivasi owner | ≥ 60% owner baru mengundang ≥ 1 member dan membuat ≥ 1 task dalam 24 jam | Event/query pilot |
| Penerimaan undangan | ≥ 70% undangan diterima dalam 7 hari | Data undangan |
| Kolaborasi | ≥ 50% task aktif memiliki assignee | Query task |
| Penyelesaian | ≥ 70% task yang dibuat dalam 2 minggu mencapai `done` | Query task |
| Keamanan izin | 100% test case izin di [permissions.md](./permissions.md) lulus; 0 bypass | Automated test + review |
| Kualitas rilis | Tidak ada bug critical/high yang terbuka saat pilot dimulai | Issue tracker |

Metrik akan diinstrumentasikan seperlunya; bukan blocker untuk memulai implementasi.

## 12. Acceptance Criteria MVP

| Epic | Kriteria lulus |
|---|---|
| AUTH | User bisa daftar, verifikasi, login, logout, reset password, dan membuat workspace pertama; user tanpa sesi tidak bisa mengakses halaman/RPC aplikasi |
| MEM | Owner bisa invite, resend, revoke, dan remove; invitee dengan email yang benar bisa bergabung; email salah/kedaluwarsa/token bekas ditolak; member yang dihapus kehilangan akses |
| TASK | Matriks izin di [permissions.md](./permissions.md) lulus seluruhnya, termasuk pemanggilan RPC langsung |
| VIEW | Board, list, search, filter, My Tasks, dan quick filter bekerja di tiga breakpoint; pagination/load more bekerja |
| LOG | Aktivitas create/update/status/assignee/delete/restore tercatat dan tampil terurut |
| TRASH | Hanya owner yang bisa melihat Trash, restore, dan hapus permanen; creator bisa menghapus task miliknya; assignee tidak bisa |
| RT | Perubahan dari sesi A muncul di sesi B; perubahan yang gagal karena izin/keadaan task ditolak dengan pesan jelas |
| I18N | Seluruh layar berfungsi dalam English dan Indonesia; pilihan bahasa bertahan setelah reload dan login ulang |
| UX | PWA dapat di-install; tidak ada overflow/aksi tak terjangkau di mobile, tablet, desktop; tidak ada teks hardcoded |

## 13. Asumsi, Batasan, dan Risiko Produk

- **Satu workspace per akun** adalah keputusan scope MVP untuk menghindari kebutuhan workspace switcher. Multi-workspace masuk Fase 2.
- **Satu owner** per workspace; owner tidak dapat keluar sampai fitur transfer ownership tersedia.
- **Assignee tidak dapat mengganti assignee**; hanya owner/creator yang mengatur penugasan. Bila kebijakan ini ingin diubah, update `permissions.md` lebih dulu.
- **Email default English** pada MVP; UI tetap bilingual penuh.
- Penghapusan permanen tidak dapat dibatalkan; andalkan konfirmasi eksplisit.
- Realtime bergantung pada koneksi; aplikasi tetap dapat dipakai dengan refresh manual saat realtime terputus.
- Kualitas PWA di iOS lebih terbatas dibanding Android/desktop, tetapi tampilan web tetap responsif.

## 14. Definisi Selesai (MVP)

MVP dianggap selesai bila seluruh acceptance criteria di atas lulus, dokumen diperbarui sesuai implementasi, aplikasi ter-deploy di production dengan Supabase production, dan checklist keamanan serta UAT owner/member selesai.

## 15. Fase 2 (Backlog)

Komentar & mention, notifikasi in-app, checklist/subtask, project/list, reminder due date, attachment, recurring task & template, multi-assignee, transfer ownership, multi-workspace + switcher, offline sync, lokalisasi email, dark mode, calendar view, export.
